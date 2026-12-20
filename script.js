(() => {
  const root = document.documentElement;
  const header = document.getElementById("siteHeader");
  const themeToggle = document.getElementById("themeToggle");
  const menuToggle = document.getElementById("menuToggle");
  const mobileNav = document.getElementById("mobileNav");
  const showcase = document.querySelector(".hero-showcase");
  const showcasePanels = Array.from(document.querySelectorAll("[data-showcase-panel]"));
  const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
  const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const THEME_KEY = "ohmynote-site-theme";

  /* ---------- Theme ---------- */

  function effectiveTheme() {
    return root.dataset.theme || (darkQuery.matches ? "dark" : "light");
  }

  // 只给当前激活的主题/视图加载一张截图,避免隐藏图片拖慢首屏。
  function syncShowcaseImages() {
    const useDark = effectiveTheme() === "dark";
    showcasePanels.forEach((panel) => {
      if (!panel.classList.contains("is-active")) return;
      const img = panel.querySelector("img.shot");
      if (!img) return;
      const nextSrc = useDark ? img.dataset.dark : img.dataset.light;
      if (nextSrc && img.getAttribute("src") !== nextSrc) img.setAttribute("src", nextSrc);
    });
  }

  function syncThemeLabel() {
    if (!themeToggle) return;
    const isDark = effectiveTheme() === "dark";
    themeToggle.setAttribute("aria-label", isDark ? "切换到浅色主题" : "切换到深色主题");
    themeToggle.setAttribute("title", isDark ? "切换到浅色主题" : "切换到深色主题");
  }

  syncThemeLabel();
  syncShowcaseImages();

  themeToggle?.addEventListener("click", () => {
    const next = effectiveTheme() === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (_) {
      // 隐私模式下无法持久化时，本次访问内仍然生效。
    }
    syncThemeLabel();
    syncShowcaseImages();
  });

  darkQuery.addEventListener?.("change", () => {
    if (!root.dataset.theme) {
      syncThemeLabel();
      syncShowcaseImages();
    }
  });

  /* ---------- Header scroll state ---------- */

  function updateHeader() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 8);
  }

  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });

  /* ---------- Mobile menu ---------- */

  function setMenu(open) {
    if (!menuToggle || !mobileNav) return;
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "关闭导航菜单" : "打开导航菜单");
    mobileNav.hidden = !open;
  }

  menuToggle?.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    setMenu(!isOpen);
  });

  mobileNav?.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setMenu(false));
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setMenu(false);
  });

  document.addEventListener("click", (event) => {
    if (!menuToggle || !mobileNav || mobileNav.hidden) return;
    const target = event.target;
    if (target instanceof Node && !header?.contains(target)) setMenu(false);
  });

  /* ---------- Hero showcase tabs ---------- */

  function initTabs({ tabSelector, panelSelector, tabAttr, panelAttr, activeClass = "is-active", onChange }) {
    const tabs = Array.from(document.querySelectorAll(tabSelector));
    const panels = Array.from(document.querySelectorAll(panelSelector));
    if (!tabs.length || !panels.length) return;

    function activate(tab, focus = false) {
      const key = tab.dataset[tabAttr];
      tabs.forEach((item) => {
        const active = item === tab;
        item.classList.toggle(activeClass, active);
        item.setAttribute("aria-selected", String(active));
        item.tabIndex = active ? 0 : -1;
      });
      panels.forEach((panel) => {
        const active = panel.dataset[panelAttr] === key;
        panel.classList.toggle(activeClass, active);
        panel.setAttribute("aria-hidden", String(!active));
      });
      if (focus) tab.focus();
      onChange?.(key, tab);
    }

    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => activate(tab));
      tab.addEventListener("keydown", (event) => {
        const keys = ["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp", "Home", "End"];
        if (!keys.includes(event.key)) return;
        event.preventDefault();
        let next = index;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % tabs.length;
        if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + tabs.length) % tabs.length;
        if (event.key === "Home") next = 0;
        if (event.key === "End") next = tabs.length - 1;
        activate(tabs[next], true);
      });
    });
  }

  initTabs({
    tabSelector: "[data-showcase-tab]",
    panelSelector: "[data-showcase-panel]",
    tabAttr: "showcaseTab",
    panelAttr: "showcasePanel",
    onChange() {
      syncShowcaseImages();
    },
  });

  /* ---------- Markdown style preview tabs ---------- */

  const preview = document.getElementById("stylePreview");
  const previewKicker = document.querySelector("[data-preview-kicker]");
  const styleLabels = {
    manuscript: "手稿 · MANUSCRIPT",
    magazine: "杂志 · EDITORIAL",
    blueprint: "蓝图 · BLUEPRINT",
    soft: "柔光 · SOFT GRADIENT",
  };
  let swapTimer;

  initTabs({
    tabSelector: "[data-style-tab]",
    panelSelector: "[data-style-preview]",
    tabAttr: "styleTab",
    panelAttr: "stylePreview",
    onChange(key) {
      if (!preview) return;
      preview.dataset.stylePreview = key;
      if (previewKicker) previewKicker.textContent = styleLabels[key] || "";
      const tab = document.querySelector(`[data-style-tab="${key}"]`);
      if (tab) preview.setAttribute("aria-labelledby", tab.id);

      if (!reduceQuery.matches) {
        preview.classList.remove("is-switching");
        // 强制重排以重启动画
        void preview.offsetWidth;
        preview.classList.add("is-switching");
        window.clearTimeout(swapTimer);
        swapTimer = window.setTimeout(() => preview.classList.remove("is-switching"), 320);
      }
    },
  });

  /* ---------- Hero showcase subtle parallax ---------- */

  if (showcase && !reduceQuery.matches && window.matchMedia("(pointer: fine)").matches) {
    showcase.addEventListener("pointermove", (event) => {
      const rect = showcase.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      showcase.style.setProperty("--mx", x.toFixed(3));
      showcase.style.setProperty("--my", (y * 2).toFixed(3));
    });

    showcase.addEventListener("pointerleave", () => {
      showcase.style.setProperty("--mx", "0");
      showcase.style.setProperty("--my", "0");
    });
  }

  /* ---------- Scroll reveal ---------- */

  const revealItems = Array.from(document.querySelectorAll("[data-reveal]"));

  if (!reduceQuery.matches && "IntersectionObserver" in window) {
    revealItems.forEach((item) => item.classList.add("reveal-init"));

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -48px 0px" },
    );

    revealItems.forEach((item) => observer.observe(item));
  }
})();