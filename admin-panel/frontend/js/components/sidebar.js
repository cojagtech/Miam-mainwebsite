// admin-panel/frontend/js/components/sidebar.js
import { pagesApi } from "../api/pages.api.js";
import { escapeHtml } from "../utils/dom.js";

const STORAGE_KEY_OPEN_GROUPS = "miam_admin_sidebar_open_groups";

export class Sidebar {
  constructor(containerEl, onSelectPage) {
    this.container = containerEl;
    this.onSelectPage = onSelectPage;
    this.tree = [];
    this.openGroups = new Set(this.loadOpenGroups());
    this.activePageId = null;
    this.searchTerm = "";

    // Popover portal and active state
    this.portal = null;
    this.activeLevel2Popover = null;
    this.activeLevel2Trigger = null;
    this.activeLevel3Popover = null;
    this.activeLevel3Trigger = null;
    this.level2Timer = null;
    this.level3Timer = null;
  }

  loadOpenGroups() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_OPEN_GROUPS);
      return saved ? JSON.parse(saved) : ["group-programs"];
    } catch {
      return ["group-programs"];
    }
  }

  saveOpenGroups() {
    try {
      localStorage.setItem(STORAGE_KEY_OPEN_GROUPS, JSON.stringify([...this.openGroups]));
    } catch {
      // ignore storage errors
    }
  }

  // Resolves true when the tree loaded; on failure shows an error with a retry button.
  async init() {
    try {
      this.tree = await pagesApi.getTree();
    } catch (err) {
      this.renderLoadError(err);
      return false;
    }
    this.ensurePortal();
    this.render();
    if (!this.globalEventsBound) {
      this.bindGlobalEvents();
      this.globalEventsBound = true;
    }
    if (this.activePageId) this.setActivePage(this.activePageId);
    return true;
  }

  renderLoadError(err) {
    this.container.innerHTML = `
      <div class="sidebar__error" role="alert">
        <span class="material-icons-outlined">cloud_off</span>
        <p>Can't load the pages.</p>
        <p class="sidebar__error-detail">${escapeHtml(err.message)}</p>
        <button type="button" class="btn btn--ghost btn--sm" data-action="retry-tree">Try again</button>
      </div>`;
    this.container.querySelector('[data-action="retry-tree"]').addEventListener("click", () => this.init());
  }

  ensurePortal() {
    let portal = document.getElementById("sidebar-popover-portal");
    if (!portal) {
      portal = document.createElement("div");
      portal.id = "sidebar-popover-portal";
      document.body.appendChild(portal);
    }
    this.portal = portal;
  }

  setActivePage(pageId) {
    this.activePageId = pageId;
    this.updateActiveStyles();
    this.ensureParentGroupOpen(pageId);
  }

  ensureParentGroupOpen(pageId) {
    if (!pageId || !this.tree) return; // tree not loaded (yet) — init() re-applies the active page

    for (const item of this.tree) {
      if (item.isGroup && item.children) {
        const hasChild = this.nodeContainsPage(item, pageId);
        if (hasChild) {
          this.openGroups.add(item.id);
          this.saveOpenGroups();
          const groupEl = this.container.querySelector(`[data-group-id="${item.id}"]`);
          if (groupEl) groupEl.classList.add("is-open");
        }
      }
    }
  }

  nodeContainsPage(node, pageId) {
    if (node.id === pageId) return true;
    if (node.children) {
      if (node.children.some((c) => this.nodeContainsPage(c, pageId))) return true;
    }
    if (node.subpages) {
      if (node.subpages.some((sp) => this.nodeContainsPage(sp, pageId))) return true;
    }
    return false;
  }

  updateActiveStyles() {
    this.container.querySelectorAll(".sidebar__link, .popover__link").forEach((el) => {
      el.classList.remove("is-active");
    });

    if (!this.activePageId) return;

    const matches = document.querySelectorAll(`[data-page-id="${this.activePageId}"]`);
    matches.forEach((el) => el.classList.add("is-active"));
  }

  render() {
    this.container.innerHTML = `
      <!-- Sidebar Search -->
      <div class="sidebar__search">
        <div class="sidebar__search-input-wrap">
          <span class="material-icons-outlined sidebar__search-icon">search</span>
          <input
            type="text"
            class="sidebar__search-input"
            id="sidebar-search-input"
            placeholder="Search pages..."
            value="${escapeHtml(this.searchTerm)}"
            aria-label="Search pages"
          />
          ${
            this.searchTerm
              ? `<button class="sidebar__search-clear" id="sidebar-search-clear" title="Clear search">
                   <span class="material-icons-outlined" style="font-size:16px;">close</span>
                 </button>`
              : ""
          }
        </div>
      </div>

      <!-- Navigation List -->
      <nav class="sidebar__nav" role="navigation" aria-label="Main navigation">
        <ul class="sidebar__list" id="sidebar-nav-list">
          ${this.renderNavItems()}
        </ul>
      </nav>

      <!-- Quick status footer -->
      <div class="sidebar__footer">
        <div style="display:flex; align-items:center;">
          <span class="sidebar__status-indicator"></span>
          <span>Site Connected</span>
        </div>
        <span class="sidebar__badge sidebar__badge--coral">v1.0</span>
      </div>
    `;

    this.bindEvents();
    this.updateActiveStyles();
  }

  renderNavItems() {
    return this.tree.map((item) => this.renderRootItem(item)).join("");
  }

  renderRootItem(item) {
    if (item.isGroup) {
      const isOpen = this.openGroups.has(item.id) || Boolean(this.searchTerm);
      const isVisible = this.groupMatchesSearch(item);
      if (!isVisible) return "";

      return `
        <li class="sidebar__item sidebar__group ${isOpen ? "is-open" : ""}" data-group-id="${item.id}">
          <button
            type="button"
            class="sidebar__group-btn"
            aria-expanded="${isOpen}"
            data-action="toggle-group"
            data-group-id="${item.id}"
          >
            <span class="material-icons-outlined sidebar__icon">${item.icon || "folder"}</span>
            <span class="sidebar__label">${escapeHtml(item.label)}</span>
            <span class="material-icons-outlined sidebar__chevron">expand_more</span>
          </button>
          <ul class="sidebar__dropdown-menu" role="menu">
            ${item.children.map((child) => this.renderFirstIndentItem(child)).join("")}
          </ul>
        </li>
      `;
    }

    if (this.searchTerm && !item.label.toLowerCase().includes(this.searchTerm.toLowerCase())) {
      return "";
    }

    return `
      <li class="sidebar__item">
        <a
          href="#/pages/${item.id}"
          class="sidebar__link ${this.activePageId === item.id ? "is-active" : ""}"
          data-page-id="${item.id}"
        >
          <span class="material-icons-outlined sidebar__icon">${item.icon || "article"}</span>
          <span class="sidebar__label">${escapeHtml(item.label)}</span>
        </a>
      </li>
    `;
  }

  // ── First Indent Rendering ────────────────────────────────────────────────
  renderFirstIndentItem(item) {
    const hasSubpages = Boolean(item.subpages && item.subpages.length > 0);

    if (item.disabled) {
      return `
        <li class="sidebar__item">
          <div class="sidebar__link" style="opacity: 0.55; cursor: not-allowed;">
            <span class="material-icons-outlined sidebar__icon">${item.icon || "lock"}</span>
            <span class="sidebar__label">${escapeHtml(item.label)}</span>
            <span class="sidebar__badge">${escapeHtml(item.note || "Soon")}</span>
          </div>
        </li>
      `;
    }

    if (hasSubpages) {
      // Split row: clicking title navigates to page, clicking chevron opens second-indent popover
      return `
        <li class="sidebar__item">
          <div class="sidebar__split-row" data-popover-trigger-id="${item.id}">
            <a
              href="#/pages/${item.id}"
              class="sidebar__link ${this.activePageId === item.id ? "is-active" : ""}"
              data-page-id="${item.id}"
            >
              <span class="material-icons-outlined sidebar__icon">${item.icon || "folder_open"}</span>
              <span class="sidebar__label">${escapeHtml(item.label)}</span>
            </a>
            <button
              type="button"
              class="sidebar__popover-btn"
              data-action="open-l2-popover"
              data-page-id="${item.id}"
              aria-label="View subpages of ${escapeHtml(item.label)}"
              title="View subpages"
            >
              <span class="material-icons-outlined">chevron_right</span>
            </button>
          </div>
        </li>
      `;
    }

    // Direct link
    return `
      <li class="sidebar__item">
        <a
          href="#/pages/${item.id}"
          class="sidebar__link ${this.activePageId === item.id ? "is-active" : ""}"
          data-page-id="${item.id}"
        >
          <span class="material-icons-outlined sidebar__icon">${item.icon || "description"}</span>
          <span class="sidebar__label">${escapeHtml(item.label)}</span>
          ${item.badge ? `<span class="sidebar__badge">${escapeHtml(item.badge)}</span>` : ""}
        </a>
      </li>
    `;
  }

  groupMatchesSearch(group) {
    if (!this.searchTerm) return true;
    const term = this.searchTerm.toLowerCase();
    if (group.label.toLowerCase().includes(term)) return true;
    return group.children.some((child) => this.itemMatchesSearch(child, term));
  }

  itemMatchesSearch(item, term) {
    if (item.label && item.label.toLowerCase().includes(term)) return true;
    if (item.subpages && item.subpages.some((sp) => this.itemMatchesSearch(sp, term))) {
      return true;
    }
    if (item.children && item.children.some((c) => this.itemMatchesSearch(c, term))) {
      return true;
    }
    return false;
  }

  bindEvents() {
    // 1. Group Toggle (First Indent Accordion Dropdown)
    this.container.querySelectorAll('[data-action="toggle-group"]').forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        const groupId = btn.getAttribute("data-group-id");
        const groupEl = btn.closest(".sidebar__group");
        if (!groupEl) return;

        const willOpen = !groupEl.classList.contains("is-open");
        groupEl.classList.toggle("is-open", willOpen);
        btn.setAttribute("aria-expanded", willOpen);

        if (willOpen) {
          this.openGroups.add(groupId);
        } else {
          this.openGroups.delete(groupId);
        }
        this.saveOpenGroups();
      });
    });

    // 2. Second-Indent Popover Triggers (Split row buttons & hover)
    this.container.querySelectorAll(".sidebar__split-row").forEach((row) => {
      const pageId = row.getAttribute("data-popover-trigger-id");
      const btn = row.querySelector('[data-action="open-l2-popover"]');
      const itemData = this.findItemInTree(pageId);
      if (!itemData || !btn) return;

      // Click arrow to toggle level 2 popover
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (this.activeLevel2Trigger === row) {
          this.closeAllPopovers();
        } else {
          this.openLevel2Popover(itemData, row);
        }
      });

      // Hover on split row to open level 2 popover
      row.addEventListener("mouseenter", () => {
        clearTimeout(this.level2Timer);
        this.openLevel2Popover(itemData, row);
      });

      row.addEventListener("mouseleave", () => {
        this.level2Timer = setTimeout(() => {
          if (!this.activeLevel2Popover?.matches(":hover") && !this.activeLevel3Popover?.matches(":hover")) {
            this.closeAllPopovers();
          }
        }, 220);
      });
    });

    // 3. Direct Link Clicks in Sidebar
    this.container.querySelectorAll(".sidebar__link").forEach((link) => {
      link.addEventListener("click", () => {
        const pageId = link.getAttribute("data-page-id");
        if (pageId) {
          this.setActivePage(pageId);
          this.closeAllPopovers();
          this.closeMobileDrawer();
          if (this.onSelectPage) this.onSelectPage(pageId);
        }
      });
    });

    // 4. Search Filter
    const searchInput = this.container.querySelector("#sidebar-search-input");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        this.searchTerm = e.target.value.trim();
        this.render();
        const reInput = this.container.querySelector("#sidebar-search-input");
        if (reInput) {
          reInput.focus();
          reInput.setSelectionRange(reInput.value.length, reInput.value.length);
        }
      });
    }

    const clearBtn = this.container.querySelector("#sidebar-search-clear");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        this.searchTerm = "";
        this.render();
      });
    }
  }

  // ── Open Level 2 Popover (Second Indent) ───────────────────────────────────
  openLevel2Popover(itemData, triggerRow) {
    if (this.activeLevel2Trigger === triggerRow && this.activeLevel2Popover) return;

    this.closeAllPopovers();

    const popover = document.createElement("div");
    popover.className = "admin-popover is-open";
    popover.id = `popover-l2-${itemData.id}`;

    popover.innerHTML = `
      <div class="admin-popover__header">
        <h4 class="admin-popover__title">${escapeHtml(itemData.label)}</h4>
      </div>
      <div class="admin-popover__body">
        <ul class="admin-popover__list">
          ${itemData.subpages
            .map((sub) => {
              const subChildren = (sub.subpages && sub.subpages.length > 0) ? sub.subpages : (sub.children && sub.children.length > 0) ? sub.children : [];
              const hasSub = subChildren.length > 0;
              if (hasSub) {
                // Item with Level 3 popover!
                return `
                  <li class="admin-popover__item">
                    <div class="popover__split-row" data-popover-l3-trigger-id="${sub.id}">
                      <a href="#/pages/${sub.id}" class="popover__link ${this.activePageId === sub.id ? "is-active" : ""}" data-page-id="${sub.id}">
                        <span class="material-icons-outlined popover__icon">${sub.icon || "folder_open"}</span>
                        <span class="popover__label">${escapeHtml(sub.label)}</span>
                      </a>
                      <button type="button" class="popover__sub-btn" data-action="open-l3-popover" data-page-id="${sub.id}" aria-label="View subpages of ${escapeHtml(sub.label)}" title="View subpages">
                        <span class="material-icons-outlined">chevron_right</span>
                      </button>
                    </div>
                  </li>
                `;
              }
              // Normal subpage link
              return `
                <li class="admin-popover__item">
                  <a href="#/pages/${sub.id}" class="popover__link ${this.activePageId === sub.id ? "is-active" : ""}" data-page-id="${sub.id}">
                    <span class="material-icons-outlined popover__icon">${sub.icon || "description"}</span>
                    <span class="popover__label">${escapeHtml(sub.label)}</span>
                  </a>
                </li>
              `;
            })
            .join("")}
        </ul>
      </div>
    `;

    this.portal.appendChild(popover);

    // Position level 2 popover right beside sidebar item
    const rect = triggerRow.getBoundingClientRect();
    const left = rect.right + 6;
    const top = Math.max(12, Math.min(rect.top - 6, window.innerHeight - 380));

    popover.style.left = `${left}px`;
    popover.style.top = `${top}px`;

    triggerRow.classList.add("is-popover-open");
    this.activeLevel2Popover = popover;
    this.activeLevel2Trigger = triggerRow;

    // Hover lifecycle for level 2 popover
    popover.addEventListener("mouseenter", () => {
      clearTimeout(this.level2Timer);
    });

    popover.addEventListener("mouseleave", () => {
      this.level2Timer = setTimeout(() => {
        if (!this.activeLevel3Popover?.matches(":hover")) {
          this.closeAllPopovers();
        }
      }, 220);
    });

    // Wire clicks on level 2 popover links
    popover.querySelectorAll(".popover__link, .admin-popover__badge").forEach((link) => {
      link.addEventListener("click", () => {
        const pageId = link.getAttribute("data-page-id");
        if (pageId) {
          this.setActivePage(pageId);
          this.closeAllPopovers();
          this.closeMobileDrawer();
          if (this.onSelectPage) this.onSelectPage(pageId);
        }
      });
    });

    // Wire Level 3 Popover Triggers (e.g. Zilla Parishad & Career Academy)
    popover.querySelectorAll(".popover__split-row").forEach((subRow) => {
      const subPageId = subRow.getAttribute("data-popover-l3-trigger-id");
      const subData = itemData.subpages?.find((s) => s.id === subPageId) || this.findItemInTree(subPageId);
      const l3Btn = subRow.querySelector('[data-action="open-l3-popover"]');
      if (!subData) return;

      if (l3Btn) {
        l3Btn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          this.openLevel3Popover(subData, subRow, popover);
        });
      }

      subRow.addEventListener("mouseenter", () => {
        clearTimeout(this.level3Timer);
        this.openLevel3Popover(subData, subRow, popover);
      });

      subRow.addEventListener("mouseleave", () => {
        this.level3Timer = setTimeout(() => {
          if (!this.activeLevel3Popover?.matches(":hover")) {
            this.closeLevel3Popover();
          }
        }, 220);
      });
    });
  }

  // ── Open Level 3 Popover (Third Indent) ───────────────────────────────────
  openLevel3Popover(subData, triggerSubRow, parentPopover) {
    this.closeLevel3Popover();

    const popover = document.createElement("div");
    popover.className = "admin-popover admin-popover--level3 is-open";
    popover.id = `popover-l3-${subData.id}`;

    const leafList =
      subData.subpages && subData.subpages.length > 0
        ? subData.subpages
        : subData.children && subData.children.length > 0
          ? subData.children
          : [];
    popover.innerHTML = `
      <div class="admin-popover__header">
        <h4 class="admin-popover__title">${escapeHtml(subData.label)}</h4>
      </div>
      <div class="admin-popover__body">
        <ul class="admin-popover__list">
          ${leafList
            .map(
              (leaf) => `
            <li class="admin-popover__item">
              <a href="#/pages/${leaf.id}" class="popover__link ${this.activePageId === leaf.id ? "is-active" : ""}" data-page-id="${leaf.id}">
                <span class="material-icons-outlined popover__icon">${leaf.icon || "description"}</span>
                <span class="popover__label">${escapeHtml(leaf.label)}</span>
              </a>
            </li>
          `,
            )
            .join("")}
        </ul>
      </div>
    `;

    this.portal.appendChild(popover);

    // Position level 3 popover right beside level 2 popover item
    const parentRect = parentPopover.getBoundingClientRect();
    const triggerRect = triggerSubRow.getBoundingClientRect();
    const left = parentRect.right + 6;
    const top = Math.max(12, Math.min(triggerRect.top - 6, window.innerHeight - 280));

    popover.style.left = `${left}px`;
    popover.style.top = `${top}px`;

    triggerSubRow.classList.add("is-popover-open");
    this.activeLevel3Popover = popover;
    this.activeLevel3Trigger = triggerSubRow;

    // Hover lifecycle for level 3 popover
    popover.addEventListener("mouseenter", () => {
      clearTimeout(this.level2Timer);
      clearTimeout(this.level3Timer);
    });

    popover.addEventListener("mouseleave", () => {
      this.level3Timer = setTimeout(() => {
        this.closeLevel3Popover();
      }, 220);
    });

    // Wire clicks on level 3 popover links
    popover.querySelectorAll(".popover__link, .admin-popover__badge").forEach((link) => {
      link.addEventListener("click", () => {
        const pageId = link.getAttribute("data-page-id");
        if (pageId) {
          this.setActivePage(pageId);
          this.closeAllPopovers();
          this.closeMobileDrawer();
          if (this.onSelectPage) this.onSelectPage(pageId);
        }
      });
    });
  }

  closeLevel3Popover() {
    if (this.activeLevel3Popover) {
      this.activeLevel3Popover.remove();
      this.activeLevel3Popover = null;
      this.activeLevel3Trigger?.classList.remove("is-popover-open");
      this.activeLevel3Trigger = null;
    }
  }

  closeAllPopovers() {
    this.closeLevel3Popover();
    if (this.activeLevel2Popover) {
      this.activeLevel2Popover.remove();
      this.activeLevel2Popover = null;
      this.activeLevel2Trigger?.classList.remove("is-popover-open");
      this.activeLevel2Trigger = null;
    }
  }

  closeMobileDrawer() {
    document.querySelector(".sidebar")?.classList.remove("is-open");
    document.getElementById("sidebar-backdrop")?.classList.remove("is-active");
  }

  findItemInTree(id, nodes = this.tree) {
    for (const n of nodes) {
      if (n.id === id) return n;
      if (n.children) {
        const f = this.findItemInTree(id, n.children);
        if (f) return f;
      }
      if (n.subpages) {
        const f = this.findItemInTree(id, n.subpages);
        if (f) return f;
      }
    }
    return null;
  }

  bindGlobalEvents() {
    // Click outside closes popovers
    document.addEventListener("click", (e) => {
      if (
        !e.target.closest(".admin-popover") &&
        !e.target.closest(".sidebar__split-row") &&
        !e.target.closest(".popover__split-row")
      ) {
        this.closeAllPopovers();
      }
    });

    // Escape closes popovers
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        this.closeAllPopovers();
      }
    });
  }
}
