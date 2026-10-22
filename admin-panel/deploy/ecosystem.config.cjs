// PM2 process file for the admin backend.
// From admin-panel/backend on the server:  pm2 start ../deploy/ecosystem.config.cjs
// Settings come from backend/.env (loaded by the app itself).
module.exports = {
  apps: [
    {
      name: "miam-admin",
      cwd: __dirname + "/../backend",
      script: "server.js",
      instances: 1, // one process: the per-file save lock lives in memory
      exec_mode: "fork",
      env: { NODE_ENV: "production" },
      max_memory_restart: "300M",
      kill_timeout: 10000,
      out_file: "/var/log/miam-admin/out.log",
      error_file: "/var/log/miam-admin/error.log",
      time: true,
    },
  ],
};
