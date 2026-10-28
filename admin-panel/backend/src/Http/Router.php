<?php
// Small router with Express-like matching: ":param" segments, case-insensitive paths, an
// optional trailing slash, HEAD served by GET routes, and per-group / per-route middleware.
//
// Middleware: fn (Request $req, callable $next): Response
// Handler:    fn (Request $req): Response, or [ControllerClass::class, 'method']

declare(strict_types=1);

namespace Miam\Http;

final class Router
{
    /** @var list<array{method: string, regex: string, names: list<string>, handler: mixed, middleware: list<callable>}> */
    private array $routes = [];

    /** @param list<callable> $middleware applied to every route added through this router */
    public function __construct(private readonly string $prefix = '', private readonly array $middleware = [], ?self $root = null)
    {
        $this->root = $root ?? $this;
    }

    private self $root;

    /** @param list<callable> $middleware */
    public function group(string $prefix, array $middleware, callable $define): void
    {
        $define(new self($this->prefix . $prefix, [...$this->middleware, ...$middleware], $this->root));
    }

    public function get(string $path, mixed $handler, array $middleware = []): void { $this->add('GET', $path, $handler, $middleware); }
    public function post(string $path, mixed $handler, array $middleware = []): void { $this->add('POST', $path, $handler, $middleware); }
    public function patch(string $path, mixed $handler, array $middleware = []): void { $this->add('PATCH', $path, $handler, $middleware); }
    public function delete(string $path, mixed $handler, array $middleware = []): void { $this->add('DELETE', $path, $handler, $middleware); }

    private function add(string $method, string $path, mixed $handler, array $middleware): void
    {
        $full = rtrim($this->prefix . $path, '/');
        $names = [];
        $regex = preg_replace_callback(
            '#:(\w+)|([^:]+)#',
            static function (array $m) use (&$names): string {
                if (($m[1] ?? '') !== '') {
                    $names[] = $m[1];
                    return '([^/]+)';
                }
                return preg_quote($m[2], '#');
            },
            $full,
        );
        $this->root->routes[] = [
            'method' => $method,
            'regex' => '#^' . $regex . '/?$#i',
            'names' => $names,
            'handler' => $handler,
            'middleware' => [...$this->middleware, ...$middleware],
        ];
    }

    // Runs the first matching route; null when nothing matches (the kernel answers 404).
    public function dispatch(Request $req): ?Response
    {
        $method = $req->method === 'HEAD' ? 'GET' : $req->method;
        foreach ($this->routes as $route) {
            if ($route['method'] !== $method || !preg_match($route['regex'], $req->path, $m)) continue;

            $req->params = [];
            foreach ($route['names'] as $i => $name) $req->params[$name] = rawurldecode($m[$i + 1]);

            $handler = $route['handler'];
            $core = is_array($handler) && is_string($handler[0])
                ? static fn (Request $r): Response => (new $handler[0]())->{$handler[1]}($r)
                : $handler;
            return self::pipeline($route['middleware'], $core)($req);
        }
        return null;
    }

    /** @param list<callable> $middleware */
    public static function pipeline(array $middleware, callable $core): callable
    {
        return array_reduce(
            array_reverse($middleware),
            static fn (callable $next, callable $mw): callable => static fn (Request $r): Response => $mw($r, $next),
            $core,
        );
    }
}
