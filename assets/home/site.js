(() => {
  const root = document.documentElement;
  const system = window.matchMedia("(prefers-color-scheme: dark)");
  const color = document.querySelector('meta[name="theme-color"]');
  const read = (key) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  };
  const save = (key, value) => {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* Session-only preferences. */
    }
  };

  let theme = read("theme");
  function applyTheme() {
    const dark = theme === "dark" || (theme !== "light" && system.matches);
    root.dataset.theme = dark ? "dark" : "light";
    color.content = dark ? "#19211f" : "#fcfbf7";
    document.getElementById("theme-toggle")?.setAttribute("aria-pressed", String(dark));
  }
  applyTheme();
  system.addEventListener("change", applyTheme);

  document.addEventListener("DOMContentLoaded", () => {
    const language = document.getElementById("language-toggle");
    function translate(chinese) {
      root.lang = chinese ? "zh-Hans" : "en";
      language.lang = chinese ? "en" : "zh-Hans";
      language.setAttribute("aria-label", chinese ? "EN · Switch to English" : "中文 · 切换至简体中文");
      for (const node of document.querySelectorAll("[data-zh]")) {
        if (!node.hasAttribute("data-en")) node.dataset.en = node.textContent.trim();
        node.textContent = chinese ? node.dataset.zh : node.dataset.en;
      }
    }
    document.querySelector(".preferences").hidden = false;
    applyTheme();
    translate(read("language") === "zh-Hans");
    document.getElementById("theme-toggle").addEventListener("click", () => {
      theme = root.dataset.theme === "dark" ? "light" : "dark";
      save("theme", theme);
      applyTheme();
    });
    language.addEventListener("click", () => {
      translate(root.lang !== "zh-Hans");
      save("language", root.lang);
    });
  });
})();
