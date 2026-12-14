(() => {
  const article = document.getElementById("markdown-content");
  const contents = document.getElementById("contents");
  const details = contents.querySelector("details");
  const headings = Array.from(article.querySelectorAll("h2[id]"));
  const progress = document.querySelector(".reading-progress");

  const links = headings.map((heading) => {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = "#" + encodeURIComponent(heading.id);
    link.textContent = heading.textContent;
    item.append(link);
    contents.querySelector("ol").append(item);
    return link;
  });
  const compact = matchMedia("(max-width:60rem)");
  details.open = !compact.matches;
  contents.hidden = !links.length;
  compact.addEventListener("change", () => {
    details.open = !compact.matches;
  });
  contents.addEventListener("click", (event) => {
    if (compact.matches && event.target.closest("a")) details.open = false;
  });

  let active;
  function track() {
    const length = document.documentElement.scrollHeight - innerHeight;
    const fraction = length > 0 ? Math.min(1, Math.max(0, scrollY / length)) : 0;
    progress.style.transform = "scaleX(" + fraction + ")";
    const index = headings.findLastIndex((heading) => heading.getBoundingClientRect().top <= innerHeight * 0.25);
    const current = fraction > 0.998 ? links[links.length - 1] : links[index];
    if (current === active) return;
    active?.removeAttribute("aria-current");
    current?.setAttribute("aria-current", "location");
    active = current;
  }
  let queued = false;
  function scheduleTrack() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      track();
    });
  }
  addEventListener("scroll", scheduleTrack, { passive: true });
  new ResizeObserver(scheduleTrack).observe(article);

  // Fit display equations to the reading column without shrinking short ones.
  // At very narrow widths the scrollable container keeps the text legible.
  addEventListener("DOMContentLoaded", async () => {
    await window.MathJax?.startup?.promise;
    await document.fonts.ready;
    const equations = Array.from(article.querySelectorAll('mjx-container[display="true"] > mjx-math'));
    if (!equations.length) return;
    let lastWidth;
    const fit = new ResizeObserver(([entry]) => {
      const { width } = entry.contentRect;
      if (!width || lastWidth === width) return;
      lastWidth = width;
      requestAnimationFrame(() => {
        for (const math of equations) math.style.removeProperty("font-size");
        const scales = equations.map((math) => {
          const room = math.parentElement.clientWidth - 6;
          return Math.max(0.69, Math.min(1, room / math.getBoundingClientRect().width));
        });
        equations.forEach((math, index) => {
          if (scales[index] < 1) math.style.fontSize = scales[index].toFixed(3) + "em";
        });
      });
    });
    fit.observe(article);
  });

  for (const block of article.querySelectorAll(".highlighter-rouge")) {
    const code = block.querySelector("pre code");
    if (!code) continue;
    const bar = document.createElement("div");
    bar.className = "code-bar";
    const lang = block.className.match(/language-([\w+-]+)/)?.[1] || "code";
    const label = document.createElement("span");
    label.textContent = lang === "bibtex" ? "BibTeX" : lang[0].toUpperCase() + lang.slice(1);
    const copy = document.createElement("button");
    copy.type = "button";
    copy.setAttribute("aria-live", "polite");
    function prompt() {
      copy.textContent = document.documentElement.lang === "en" ? "Copy" : "复制";
    }
    let timeout;
    copy.addEventListener("click", async () => {
      const zh = document.documentElement.lang !== "en";
      clearTimeout(timeout);
      try {
        await navigator.clipboard.writeText(code.textContent);
        copy.textContent = zh ? "已复制" : "Copied";
      } catch {
        const range = document.createRange();
        range.selectNodeContents(code);
        const selection = getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        copy.textContent = zh ? "已选中，请手动复制" : "Selected for manual copy";
      }
      timeout = setTimeout(prompt, 2400);
    });
    prompt();
    new MutationObserver(prompt).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    const wrap = document.createElement("button");
    wrap.type = "button";
    const pre = code.closest("pre");
    const switchWrap = (enabled) => {
      pre.classList.toggle("wrap-lines", enabled);
      wrap.setAttribute("aria-pressed", String(enabled));
    };
    wrap.dataset.zh = "自动换行";
    wrap.textContent = "Wrap lines";
    wrap.className = "wrap-control";
    switchWrap(lang === "bibtex");
    wrap.addEventListener("click", () => switchWrap(!pre.classList.contains("wrap-lines")));
    bar.append(label, wrap, copy);
    block.prepend(bar);
  }

  // Preserve the original plots. Let the reader inspect them at full size.
  const viewer = document.createElement("dialog");
  if (viewer.showModal) {
    viewer.className = "plot-viewer";
    viewer.innerHTML = '<form method="dialog"><button aria-label="Close" type="submit">×</button></form><img alt="">';
    document.body.append(viewer);
    viewer.addEventListener("click", (event) => {
      if (event.target === viewer) viewer.close();
    });
    for (const image of article.querySelectorAll("figure img")) {
      if (image.closest("a,button")) continue;
      const zoom = document.createElement("button");
      zoom.type = "button";
      zoom.className = "zoom";
      zoom.setAttribute("aria-label", "Enlarge " + image.alt);
      image.before(zoom);
      zoom.append(image);
      zoom.addEventListener("click", () => {
        const enlarged = viewer.querySelector("img");
        enlarged.src = image.currentSrc || image.src;
        enlarged.alt = image.alt;
        viewer.showModal();
      });
    }
  }
  for (const frame of article.querySelectorAll('iframe[src*="/foss-slices/"]')) {
    frame.addEventListener("load", () => {
      const body = frame.contentDocument?.body;
      if (body) {
        new ResizeObserver(() => {
          requestAnimationFrame(() => {
            const height = String(Math.ceil(body.getBoundingClientRect().height) + 2);
            if (frame.height !== height) frame.height = height;
          });
        }).observe(body);
      }
    });
  }
})();
