// The island: shows which project you are looking at, and opens into a launcher.
(() => {
  const $ = (id) => document.getElementById(id);
  const root = document.documentElement;
  const island = $("island"), pill = $("pill"), label = $("pill-label"), tile = $("pill-tile");
  const panel = $("panel"), input = $("q"), list = $("results"), nothing = $("nothing"), scrim = $("scrim");
  const outside = [$("main"), $("foot")];
  const touch = matchMedia("(hover: none)");
  const darkQuery = matchMedia("(prefers-color-scheme: dark)");

  const isDark = () => root.dataset.theme ? root.dataset.theme === "dark" : darkQuery.matches;

  const items = [
    { name: "Dynamite Island", note: "Dynamic Island for the mangoWM desktop", id: "dynamite-island", icon: "dynamite-island", words: "rust linux wayland launcher" },
    { name: "Rill", note: "Quiet web browser for Linux", id: "rill", letter: "R", words: "rust gtk webkitgtk" },
    { name: "ColorOS 17 for Gboard", note: "Keyboard patch with offline voice typing", id: "coloros17-gboard", icon: "gboard", words: "java android morphe rambler theme" },
    { name: "Hörraum", note: "Podcast player for Android, in German", id: "hoerraum", icon: "hoerraum", words: "horraum hoerraum kotlin rss" },
    { name: "Prism", note: "Ask ChatGPT, Claude and Gemini at once", id: "prism", icon: "prism", words: "kotlin android ai compare" },
    { name: "VoxForge", note: "Push-to-talk dictation on your own machine", id: "voxforge", icon: "voxforge", words: "rust tauri whisper voice macos windows" },
    { name: "beurre", note: "Coding agent for the terminal", id: "beurre", letter: "b", words: "typescript bun ai cli" },
    { name: "ForgeRoom", note: "Workspace for AI-assisted development", id: "forgeroom", letter: "F", words: "tauri sveltekit desktop" },
    { name: "qwen-bridge", note: "OpenAI-compatible API for Qwen models", id: "qwen-bridge", letter: "q", words: "ai server" },
    { get name() { return isDark() ? "Use light colours" : "Use dark colours"; }, note: "Changes this page and remembers it here", get letter() { return isDark() ? "☼" : "☾"; }, words: "theme mode appearance light dark colors", run: toggleTheme },
    { name: "INDAR-Beurre on GitHub", note: "All my code, and where to reach me", avatar: true, words: "contact profile source", run: () => { location.href = "https://github.com/INDAR-Beurre"; } },
  ];

  let shown = [], active = 0, open = false, opener = pill;

  // Tiles use crops of each app's own screenshot, or its first letter.
  function fillTile(el, { icon, letter, avatar }) {
    el.textContent = "";
    if (icon || avatar) {
      const img = new Image(36, 36);
      img.alt = "";
      img.src = avatar ? "assets/avatar.jpg" : `assets/icons/${icon}.webp`;
      el.append(img);
    } else el.textContent = letter;
  }

  // Size
  function fit() {
    if (open) {
      const w = Math.min(520, innerWidth - 20);
      const room = (window.visualViewport ? visualViewport.height : innerHeight) - 24;
      island.style.setProperty("--pw", w + "px");
      island.style.setProperty("--ph", Math.min(560, room) + "px");
      island.style.setProperty("--w", w + "px");
      island.style.setProperty("--h", panel.offsetHeight + "px");
    } else {
      island.style.setProperty("--w", pill.offsetWidth + "px");
      island.style.setProperty("--h", "46px");
    }
  }

  // Launcher
  const plain = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  function render() {
    const terms = plain(input.value).split(/\s+/).filter(Boolean);
    shown = items.filter((it) => {
      const hay = plain(`${it.name} ${it.note} ${it.words}`);
      return terms.every((t) => hay.includes(t));
    });
    // Names that start with the query come first.
    if (terms.length) shown.sort((a, b) => plain(b.name).startsWith(terms[0]) - plain(a.name).startsWith(terms[0]));
    list.textContent = "";
    shown.forEach((it, i) => {
      const li = document.createElement("li");
      li.id = "r" + i;
      li.role = "option";
      const t = document.createElement("span");
      t.className = "tile";
      t.ariaHidden = "true";
      fillTile(t, it);
      const b = document.createElement("b");
      b.textContent = it.name;
      const s = document.createElement("small");
      s.textContent = it.note;
      li.append(t, b, s);
      li.addEventListener("pointermove", () => select(i, false));
      li.addEventListener("click", () => choose(it));
      list.append(li);
    });
    list.hidden = !shown.length;
    nothing.textContent = shown.length ? "" : `No project matches “${input.value.trim()}”. Try a name, or a word like Rust or Android.`;
    select(0, true);
    fit();
  }

  function select(i, scroll) {
    active = i;
    [...list.children].forEach((li, n) => li.setAttribute("aria-selected", n === i));
    const li = list.children[i];
    if (!li) return input.removeAttribute("aria-activedescendant");
    input.setAttribute("aria-activedescendant", li.id);
    if (scroll) {
      if (i === 0) list.scrollTop = 0;
      else li.scrollIntoView({ block: "nearest", behavior: "instant" });
    }
  }

  function choose(it) {
    if (!it) return;
    if (it.run) { it.run(); return; }
    hide(false);
    const target = $(it.id);
    history.replaceState(null, "", "#" + it.id);
    target.scrollIntoView();
    const heading = target.querySelector("h2, h3");
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }

  function toggleTheme() {
    const next = isDark() ? "light" : "dark";
    root.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch (e) {}
    const keep = active;
    render();
    select(keep, true);
  }

  function show() {
    if (open) return;
    open = true;
    opener = document.activeElement?.closest("a, button, [role=button]") || pill;
    pill.hidden = true;
    panel.hidden = false;
    scrim.hidden = false;
    island.classList.add("open");
    pill.setAttribute("aria-expanded", "true");
    outside.forEach((el) => { el.inert = true; });
    input.value = "";
    render();
    // On touch screens the keyboard would cover the list, so wait for a tap on the field.
    (touch.matches ? $("close") : input).focus({ preventScroll: true });
  }

  function hide(refocus = true) {
    if (!open) return;
    open = false;
    panel.hidden = true;
    pill.hidden = false;
    scrim.hidden = true;
    island.classList.remove("open");
    pill.setAttribute("aria-expanded", "false");
    outside.forEach((el) => { el.inert = false; });
    fit();
    if (refocus) opener.focus({ preventScroll: true });
  }

  // Turn the plain link into a button
  pill.removeAttribute("href");
  pill.setAttribute("role", "button");
  pill.setAttribute("aria-haspopup", "dialog");
  pill.setAttribute("aria-expanded", "false");
  pill.tabIndex = 0;
  pill.addEventListener("click", show);
  pill.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); show(); }
  });
  $("try").addEventListener("click", show);
  $("close").addEventListener("click", () => hide());
  scrim.addEventListener("click", () => hide());
  input.addEventListener("input", render);

  panel.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { e.preventDefault(); hide(); return; }
    if (e.target !== input || !shown.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); select((active + 1) % shown.length, true); }
    else if (e.key === "ArrowUp") { e.preventDefault(); select((active - 1 + shown.length) % shown.length, true); }
    else if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); choose(shown[active]); }
  });

  addEventListener("keydown", (e) => {
    const combo = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k";
    const slash = e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey;
    if (!open && (combo || slash)) { e.preventDefault(); show(); }
  });

  // Follow the page: the pill takes the name and tile of the project in view
  let current = $("top");
  const watch = new IntersectionObserver((entries) => {
    const hit = entries.find((e) => e.isIntersecting);
    if (!hit || hit.target === current) return;
    current = hit.target;
    label.textContent = current.dataset.label;
    tile.hidden = current.id === "top";
    if (!tile.hidden) fillTile(tile, current.dataset);
    for (const el of [label, tile]) {
      el.classList.remove("swap");
      void el.offsetWidth;
      el.classList.add("swap");
    }
    if (!open) fit();
  }, { rootMargin: "-40% 0px -59% 0px" });
  document.querySelectorAll("[data-label]").forEach((el) => watch.observe(el));

  addEventListener("resize", fit);
  if (window.visualViewport) visualViewport.addEventListener("resize", fit);
  darkQuery.addEventListener("change", () => { if (open) render(); });

  document.fonts.ready.then(() => {
    fit();
    requestAnimationFrame(() => requestAnimationFrame(() => island.classList.add("ready")));
  });
})();
