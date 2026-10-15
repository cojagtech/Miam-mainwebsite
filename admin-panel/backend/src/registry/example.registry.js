// registry/ — source of truth for the admin sidebar tree and for which site files each page
// is built from. Only files listed here can be edited (allow-list).
// Real file: pages.registry.js (see implementation.md §5)

export const exampleRegistry = [
  {
    id: "home",
    label: "Home",
    icon: "home",
    page: "pages/index/index.html",
    sections: [
      { id: "hero", label: "Hero", file: "component/index/hero/hero.html" },
    ],
  },
];
