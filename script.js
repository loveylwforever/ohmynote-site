const root = document.documentElement;
const themeToggle = document.getElementById("themeToggle");
const menuToggle = document.getElementById("menuToggle");
const mobileNav = document.getElementById("mobileNav");
const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

function effectiveTheme() {
  return root.dataset.theme || (darkQuery.matches ? "dark" : "light");
}

function syncThemeLabel() {
  if (!themeToggle) return;
  themeToggle.textContent = effectiveTheme() === "dark" ? "浅色" : "深色";
  themeToggle.setAttribute(
    "aria-label",
    effectiveTheme() === "dark" ? "切换到浅色主题" : "切换到深色主题",
  );
}

try {
  const saved = localStorage.getItem("ohmynote-site-theme");
  if (saved === "light" || saved === "dark") root.dataset.theme = saved;
} catch (_) {
  // 隐私模式下 localStorage 可能不可用，保持跟随系统。
}

syncThemeLabel();

themeToggle?.addEventListener("click", () => {
  const next = effectiveTheme() === "dark" ? "light" : "dark";
  root.dataset.theme = next;
  try {
    localStorage.setItem("ohmynote-site-theme", next);
  } catch (_) {
    // 无法持久化时，本次访问内仍然生效。
  }
  syncThemeLabel();
});

darkQuery.addEventListener?.("change", () => {
  if (!root.dataset.theme) syncThemeLabel();
});

menuToggle?.addEventListener("click", () => {
  const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isOpen));
  if (mobileNav) mobileNav.hidden = isOpen;
});

mobileNav?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    if (menuToggle) menuToggle.setAttribute("aria-expanded", "false");
    if (mobileNav) mobileNav.hidden = true;
  });
});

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
    { threshold: 0.15, rootMargin: "0px 0px -40px 0px" },
  );

  revealItems.forEach((item) => observer.observe(item));
}
