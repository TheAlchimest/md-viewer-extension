// Viewer UI: toolbar, TOC, search, editor, focus mode, export, lightbox, tasks...
var MDV = window.MDV || (window.MDV = {});

(function () {
  const P = {
    menu: '<line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    edit: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
    code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
    focus: '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
    theme: '<circle cx="12" cy="12" r="10"/><path d="M12 2a10 10 0 0 0 0 20z" fill="currentColor"/>',
    more: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
    up: '<path d="m18 15-6-6-6 6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>'
  };
  const icon = (n) => `<svg class="mdv-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;

  const ARABIC_NORM = { "أ": "ا", "إ": "ا", "آ": "ا", "ٱ": "ا", "ة": "ه", "ى": "ي" };
  function norm(s) {
    let o = "";
    for (let i = 0; i < s.length; i++) {
      let c = s[i];
      const l = c.toLowerCase();
      if (l.length === 1) c = l;
      o += ARABIC_NORM[c] || c;
    }
    return o;
  }

  const debounce = (fn, ms) => {
    let t;
    return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
  };

  const SHORTCUTS = [
    ["/", "Search"], ["Enter / Shift+Enter", "Next / previous match"], ["T", "Toggle contents"],
    ["E", "Toggle editor"], ["Ctrl+S", "Save (in editor)"], ["R", "Raw markdown"], ["F", "Focus mode"],
    ["D", "Cycle theme"], ["[  /  ]", "Collapse / expand all sections"], ["?", "This help"], ["Esc", "Close / exit"]
  ];

  MDV.mount = async function (opts) {
    const settings = await MDV.loadSettings();
    const isExtensionPage = location.protocol === "chrome-extension:";
    const state = {
      source: opts.source || "",
      fileName: opts.fileName || "document.md",
      docKey: opts.docKey || location.href.split("#")[0],
      article: null,
      collapsed: new Set(),
      hits: [], hitIndex: -1, query: "",
      editing: false, dirty: false, raw: false,
      taskState: {},
      mermaidTheme: null,
      saveHandler: opts.onSave || null,
      fileHandle: null
    };

    // ---------------- DOM ----------------
    const root = document.createElement("div");
    root.id = "mdv-root";
    root.innerHTML = `
      <div id="mdv-hotzone"></div>
      <header id="mdv-toolbar">
        <div id="mdv-progress"><span></span></div>
        <button class="mdv-btn" data-act="toc" title="Contents (T)">${icon("menu")}</button>
        <div class="mdv-titlebox">
          <span id="mdv-title"></span>
          <span id="mdv-meta"></span>
        </div>
        <div class="mdv-spacer"></div>
        <div id="mdv-search">
          ${icon("search")}
          <input type="text" placeholder="Search…" aria-label="Search document" spellcheck="false" dir="auto">
          <span id="mdv-search-count"></span>
          <button class="mdv-btn sm" data-act="prevHit" title="Previous (Shift+Enter)">${icon("up")}</button>
          <button class="mdv-btn sm" data-act="nextHit" title="Next (Enter)">${icon("down")}</button>
        </div>
        <button class="mdv-btn" data-act="edit" title="Edit (E)">${icon("edit")}</button>
        <button class="mdv-btn" data-act="raw" title="Raw markdown (R)">${icon("code")}</button>
        <button class="mdv-btn hide-sm" data-act="focus" title="Focus mode (F)">${icon("focus")}</button>
        <button class="mdv-btn" data-act="theme" title="Theme (D)">${icon("theme")}</button>
        <div class="mdv-menu-wrap">
          <button class="mdv-btn" data-act="menu" title="More" aria-haspopup="true">${icon("more")}</button>
          <div id="mdv-menu" role="menu" hidden>
            <button data-act="exportHtml">Export as HTML</button>
            <button data-act="copyRich">Copy as rich text</button>
            <button data-act="print">Print / Save as PDF</button>
            <hr>
            <button data-act="collapseAll">Collapse all sections</button>
            <button data-act="expandAll">Expand all sections</button>
            <button data-act="resetTasks">Reset checkboxes</button>
            <hr>
            <button data-act="settings">Settings</button>
            <button data-act="help">Keyboard shortcuts</button>
          </div>
        </div>
      </header>
      <div id="mdv-body">
        <nav id="mdv-toc" aria-label="Table of contents"><div class="mdv-toc-head">Contents</div><ul></ul></nav>
        <section id="mdv-editor" hidden>
          <div class="mdv-editor-bar">
            <span id="mdv-editor-status">Editing</span>
            <div class="mdv-spacer"></div>
            <button class="mdv-tbtn primary" data-act="save">Save</button>
            <button class="mdv-tbtn" data-act="download">Download .md</button>
            <button class="mdv-tbtn" data-act="edit">Close</button>
          </div>
          <textarea spellcheck="false" dir="auto" aria-label="Markdown source"></textarea>
        </section>
        <main id="mdv-main">
          <div id="mdv-fm"></div>
          <div id="mdv-article-host"></div>
          <pre id="mdv-raw" hidden></pre>
        </main>
      </div>
      <div id="mdv-lightbox" hidden><img alt=""><div class="mdv-lb-cap"></div></div>
      <div id="mdv-help" hidden><div class="mdv-help-card"><h3>Keyboard shortcuts</h3><table></table></div></div>
      <div id="mdv-toast" role="status" aria-live="polite"></div>
      <button id="mdv-focus-exit" title="Exit focus (Esc)">${icon("x")}</button>`;

    const $ = (s) => root.querySelector(s);
    const els = {
      title: $("#mdv-title"), meta: $("#mdv-meta"), progress: $("#mdv-progress span"),
      toc: $("#mdv-toc ul"), main: $("#mdv-main"), fm: $("#mdv-fm"), host: $("#mdv-article-host"),
      raw: $("#mdv-raw"), editor: $("#mdv-editor"), textarea: $("#mdv-editor textarea"),
      editorStatus: $("#mdv-editor-status"), search: $("#mdv-search input"), searchCount: $("#mdv-search-count"),
      menu: $("#mdv-menu"), lightbox: $("#mdv-lightbox"), help: $("#mdv-help"), toast: $("#mdv-toast")
    };
    $("#mdv-help table").innerHTML = SHORTCUTS.map(([k, d]) => `<tr><td><kbd>${MDV.esc(k)}</kbd></td><td>${MDV.esc(d)}</td></tr>`).join("");

    document.head.insertAdjacentHTML("beforeend", '<meta name="viewport" content="width=device-width, initial-scale=1">');
    document.body.classList.add("mdv");
    document.body.replaceChildren(root);

    // ---------------- Settings / theme ----------------
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const resolvedTheme = () => (settings.theme === "auto" ? (mq.matches ? "dark" : "light") : settings.theme);
    const isDark = () => MDV.DARK_THEMES.includes(resolvedTheme());

    function applySettings() {
      const r = document.documentElement;
      r.setAttribute("data-mdv-theme", resolvedTheme());
      r.style.setProperty("--mdv-font", MDV.FONTS[settings.fontFamily] || MDV.FONTS.system);
      r.style.setProperty("--mdv-size", settings.fontSize + "px");
      r.style.setProperty("--mdv-lh", String(settings.lineHeight));
      r.style.setProperty("--mdv-width", settings.contentWidth + "px");
      root.classList.toggle("toc-hidden", !settings.showToc);
      root.classList.toggle("hide-meta", !settings.showReadingTime);
      root.classList.toggle("hide-progress", !settings.showProgress);
    }
    mq.addEventListener("change", () => { if (settings.theme === "auto") { applySettings(); refreshMermaidTheme(); } });

    const toast = (msg) => {
      els.toast.textContent = msg;
      els.toast.classList.add("show");
      clearTimeout(toast.t);
      toast.t = setTimeout(() => els.toast.classList.remove("show"), 2000);
    };

    // ---------------- Task persistence ----------------
    const taskKey = () => "tasks:" + state.docKey;
    async function loadTasks() {
      state.taskState = {};
      if (!settings.persistTasks) return;
      try {
        state.taskState = await new Promise((res) => chrome.storage.local.get(taskKey(), (v) => res((v && v[taskKey()]) || {})));
      } catch (_) {}
    }
    await loadTasks();
    const saveTasks = () => {
      if (!settings.persistTasks) return;
      try { chrome.storage.local.set({ [taskKey()]: state.taskState }); } catch (_) {}
    };

    // ---------------- Rendering ----------------
    const scroller = () => (state.editing ? els.main : document.scrollingElement);
    let tocObserver = null;

    function render({ keepScroll = false } = {}) {
      const sc = scroller();
      const y = sc.scrollTop;
      const { article, frontMatter } = MDV.render(state.source, settings);
      state.article = article;
      els.host.replaceChildren(article);
      // Arabic documents: whole layout right-to-left (contents sidebar on the right).
      $("#mdv-body").dir = article.getAttribute("dir") || "ltr";
      $("#mdv-progress").dir = $("#mdv-body").dir; // progress fills from the right in Arabic docs
      renderFrontMatter(frontMatter);
      els.raw.textContent = state.source;

      const h1 = article.querySelector("h1");
      const title = (frontMatter && typeof frontMatter.title === "string" && frontMatter.title) ||
        (h1 && h1.dataset.text) || state.fileName;
      document.title = (state.dirty ? "● " : "") + title;
      els.title.textContent = state.fileName;
      els.title.title = state.fileName;

      decorateHeadings();
      buildToc();
      applyCollapse();
      setupTasks();
      setupImages();
      updateMeta();
      if (state.query) runSearch(state.query, false);
      renderMermaid();
      if (keepScroll) sc.scrollTop = y;
    }

    function renderFrontMatter(fm) {
      els.fm.replaceChildren();
      if (!fm || !Object.keys(fm).length) return;
      const det = document.createElement("details");
      det.className = "mdv-fm";
      det.open = true;
      det.innerHTML = "<summary>Document info</summary>";
      const dl = document.createElement("dl");
      for (const [k, v] of Object.entries(fm)) {
        const dt = document.createElement("dt");
        dt.textContent = k;
        const dd = document.createElement("dd");
        dd.dir = "auto";
        if (Array.isArray(v)) {
          v.forEach((item) => {
            const chip = document.createElement("span");
            chip.className = "mdv-chip";
            chip.textContent = typeof item === "object" ? JSON.stringify(item) : item;
            dd.appendChild(chip);
          });
        } else if (v && typeof v === "object") {
          dd.textContent = Object.entries(v).map(([a, b]) => `${a}: ${b}`).join(" · ");
        } else {
          dd.textContent = v == null ? "" : String(v);
        }
        dl.append(dt, dd);
      }
      det.appendChild(dl);
      els.fm.appendChild(det);
    }

    // ---------------- Headings / collapse / TOC ----------------
    const level = (el) => +el.tagName[1];
    const isHeading = (el) => /^H[1-6]$/.test(el.tagName);

    function decorateHeadings() {
      state.article.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach((h) => {
        const a = document.createElement("a");
        a.className = "mdv-anchor";
        a.href = "#" + h.id;
        a.textContent = "#";
        a.setAttribute("aria-label", "Link to section");
        h.appendChild(a);
      });
      if (!settings.collapsible) return;
      [...state.article.children].filter(isHeading).forEach((h) => {
        const b = document.createElement("button");
        b.className = "mdv-fold";
        b.type = "button";
        b.title = "Collapse / expand section";
        b.innerHTML = icon("chevron");
        b.addEventListener("click", (e) => {
          e.preventDefault();
          if (state.collapsed.has(h.id)) state.collapsed.delete(h.id);
          else state.collapsed.add(h.id);
          applyCollapse();
        });
        h.prepend(b);
      });
    }

    function applyCollapse() {
      let hideLevel = Infinity;
      for (const el of state.article.children) {
        if (isHeading(el)) {
          const l = level(el);
          if (l <= hideLevel) hideLevel = Infinity;
          el.hidden = hideLevel !== Infinity;
          const c = state.collapsed.has(el.id);
          el.classList.toggle("collapsed", c);
          if (!el.hidden && c) hideLevel = l;
        } else {
          el.hidden = hideLevel !== Infinity;
        }
      }
    }

    function reveal(el) {
      if (!el || !state.article.contains(el)) return;
      let top = el;
      while (top.parentElement && top.parentElement !== state.article) top = top.parentElement;
      let lvl = isHeading(top) ? level(top) : 7;
      if (isHeading(top)) state.collapsed.delete(top.id);
      for (let p = top.previousElementSibling; p; p = p.previousElementSibling) {
        if (isHeading(p) && level(p) < lvl) { state.collapsed.delete(p.id); lvl = level(p); }
      }
      applyCollapse();
    }

    function setAllCollapsed(collapse) {
      state.collapsed.clear();
      if (collapse) [...state.article.children].filter(isHeading).forEach((h) => state.collapsed.add(h.id));
      applyCollapse();
      toast(collapse ? "All sections collapsed" : "All sections expanded");
    }

    function buildToc() {
      els.toc.replaceChildren();
      const heads = [...state.article.querySelectorAll("h1, h2, h3, h4")];
      root.classList.toggle("no-toc", heads.length < 2);
      const min = Math.min(...heads.map(level), 6);
      heads.forEach((h) => {
        const li = document.createElement("li");
        li.className = "lvl-" + (level(h) - min + 1);
        li.dir = h.getAttribute("dir") || state.article.getAttribute("dir") || "auto";
        const a = document.createElement("a");
        a.href = "#" + h.id;
        a.dataset.id = h.id;
        a.textContent = h.dataset.text;
        a.addEventListener("click", () => reveal(h));
        li.appendChild(a);
        els.toc.appendChild(li);
      });
      if (tocObserver) tocObserver.disconnect();
      const links = [...els.toc.querySelectorAll("a")];
      tocObserver = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          links.forEach((l) => {
            const on = l.dataset.id === e.target.id;
            l.classList.toggle("active", on);
            if (on && !root.classList.contains("toc-hidden")) l.scrollIntoView({ block: "nearest" });
          });
        });
      }, { rootMargin: "0px 0px -75% 0px" });
      heads.forEach((h) => tocObserver.observe(h));
    }

    // ---------------- Tasks ----------------
    const TASK_RE = /^(\s*(?:[-*+]|\d+[.)])\s+)\[( |x|X)\]/gm;
    function setupTasks() {
      const boxes = [...state.article.querySelectorAll("input.mdv-task")];
      boxes.forEach((box, i) => {
        const label = (box.closest("li").textContent || "").trim().slice(0, 60);
        const key = i + "|" + label;
        if (!state.editing && settings.persistTasks && key in state.taskState) box.checked = state.taskState[key];
        box.closest("li").classList.toggle("done", box.checked);
        box.addEventListener("change", () => {
          box.closest("li").classList.toggle("done", box.checked);
          if (state.editing) {
            let n = -1;
            state.source = state.source.replace(TASK_RE, (m, pre) => (++n === i ? pre + (box.checked ? "[x]" : "[ ]") : m));
            els.textarea.value = state.source;
            markDirty();
          } else {
            state.taskState[key] = box.checked;
            saveTasks();
          }
          updateMeta();
        });
      });
    }

    function updateMeta() {
      const text = state.article.textContent || "";
      const words = (text.match(/[\p{L}\p{N}][\p{L}\p{N}'’_-]*/gu) || []).length;
      const mins = Math.max(1, Math.round(words / 200));
      const boxes = state.article.querySelectorAll("input.mdv-task");
      const done = [...boxes].filter((b) => b.checked).length;
      let s = `${words.toLocaleString()} words · ${mins} min read`;
      if (boxes.length) s += ` · ✓ ${done}/${boxes.length}`;
      els.meta.textContent = s;
    }

    // ---------------- Images / lightbox ----------------
    function setupImages() {
      state.article.querySelectorAll("img").forEach((img) => {
        if (img.closest("a")) return;
        img.classList.add("mdv-zoomable");
        img.addEventListener("click", () => {
          const lbImg = els.lightbox.querySelector("img");
          lbImg.src = img.currentSrc || img.src;
          lbImg.alt = img.alt;
          els.lightbox.querySelector(".mdv-lb-cap").textContent = img.alt || img.title || "";
          els.lightbox.hidden = false;
        });
      });
    }
    els.lightbox.addEventListener("click", () => (els.lightbox.hidden = true));

    // ---------------- Mermaid ----------------
    let mermaidSeq = 0;
    async function renderMermaid() {
      if (!window.mermaid) return;
      const nodes = [...state.article.querySelectorAll(".mdv-mermaid")];
      const theme = isDark() ? "dark" : "default";
      state.mermaidTheme = theme;
      if (!nodes.length) return;
      try {
        mermaid.initialize({ startOnLoad: false, securityLevel: "strict", theme, fontFamily: getComputedStyle(document.body).fontFamily });
      } catch (_) {}
      for (const el of nodes) {
        const id = "mdv-mermaid-" + ++mermaidSeq;
        try {
          const { svg } = await mermaid.render(id, el.dataset.src);
          el.innerHTML = svg;
          el.classList.remove("mdv-mermaid-error");
        } catch (e) {
          el.classList.add("mdv-mermaid-error");
          const msg = document.createElement("div");
          msg.className = "mdv-mermaid-msg";
          msg.textContent = "Diagram error: " + String((e && e.message) || e).split("\n")[0];
          const pre = document.createElement("pre");
          pre.textContent = el.dataset.src;
          el.replaceChildren(msg, pre);
          document.getElementById("d" + id)?.remove();
          document.getElementById(id)?.remove();
        }
      }
    }
    function refreshMermaidTheme() {
      if ((isDark() ? "dark" : "default") !== state.mermaidTheme) renderMermaid();
    }

    // ---------------- Search ----------------
    function clearSearch() {
      const parents = new Set();
      state.article.querySelectorAll("mark.mdv-hit").forEach((m) => {
        parents.add(m.parentNode);
        m.replaceWith(document.createTextNode(m.textContent));
      });
      parents.forEach((p) => p.normalize());
      state.hits = [];
      state.hitIndex = -1;
      els.toc.querySelectorAll("a[data-count]").forEach((a) => a.removeAttribute("data-count"));
    }

    function runSearch(q, jump = true) {
      clearSearch();
      state.query = q;
      root.classList.toggle("searching", !!q.trim());
      if (!q.trim()) { els.searchCount.textContent = ""; return; }
      const nq = norm(q);
      const walker = document.createTreeWalker(state.article, NodeFilter.SHOW_TEXT, {
        acceptNode(n) {
          const p = n.parentElement;
          if (!p || p.closest(".katex, .mdv-mermaid, button, .mdv-anchor, .mdv-code-lang, svg, style")) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      for (const node of nodes) {
        const val = node.nodeValue;
        const t = norm(val);
        let idx = t.indexOf(nq);
        if (idx < 0) continue;
        const frag = document.createDocumentFragment();
        let last = 0;
        while (idx >= 0 && state.hits.length < 5000) {
          frag.append(val.slice(last, idx));
          const m = document.createElement("mark");
          m.className = "mdv-hit";
          m.textContent = val.slice(idx, idx + nq.length);
          frag.append(m);
          state.hits.push(m);
          last = idx + nq.length;
          idx = t.indexOf(nq, last);
        }
        frag.append(val.slice(last));
        node.replaceWith(frag);
      }
      // per-section counts in TOC
      const counts = {};
      let cur = null;
      const tw = document.createTreeWalker(state.article, NodeFilter.SHOW_ELEMENT);
      while (tw.nextNode()) {
        const el = tw.currentNode;
        if (/^H[1-4]$/.test(el.tagName)) cur = el.id;
        else if (cur && el.classList.contains("mdv-hit")) counts[cur] = (counts[cur] || 0) + 1;
      }
      els.toc.querySelectorAll("a").forEach((a) => { if (counts[a.dataset.id]) a.dataset.count = counts[a.dataset.id]; });

      if (!state.hits.length) { els.searchCount.textContent = "0"; return; }
      if (jump) goToHit(0);
      else els.searchCount.textContent = `${state.hits.length}`;
    }

    function goToHit(i) {
      if (!state.hits.length) return;
      if (state.hitIndex >= 0) state.hits[state.hitIndex]?.classList.remove("current");
      state.hitIndex = (i + state.hits.length) % state.hits.length;
      const m = state.hits[state.hitIndex];
      m.classList.add("current");
      reveal(m);
      m.scrollIntoView({ block: "center", behavior: "smooth" });
      els.searchCount.textContent = `${state.hitIndex + 1}/${state.hits.length}`;
    }

    const debouncedSearch = debounce(() => runSearch(els.search.value), 180);
    els.search.addEventListener("input", debouncedSearch);
    els.search.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        if (state.query !== els.search.value) runSearch(els.search.value);
        else goToHit(state.hitIndex + (e.shiftKey ? -1 : 1));
      } else if (e.key === "Escape") {
        els.search.value = "";
        runSearch("");
        els.search.blur();
      }
    });

    // ---------------- Editor ----------------
    function markDirty() {
      if (!state.dirty) {
        state.dirty = true;
        document.title = "● " + document.title;
      }
      els.editorStatus.textContent = "Unsaved changes";
      els.editorStatus.classList.add("dirty");
    }
    function markSaved(msg) {
      state.dirty = false;
      document.title = document.title.replace(/^● /, "");
      els.editorStatus.textContent = msg || "Saved";
      els.editorStatus.classList.remove("dirty");
    }

    function toggleEditor(force) {
      const on = force ?? !state.editing;
      if (on === state.editing) return;
      state.editing = on;
      root.classList.toggle("editing", on);
      els.editor.hidden = !on;
      if (on) {
        if (state.raw) toggleRaw(false);
        els.textarea.value = state.source;
        els.textarea.setSelectionRange(0, 0);
        els.textarea.focus({ preventScroll: true });
        els.textarea.scrollTop = 0;
        render({ keepScroll: false });
        els.main.scrollTop = 0;
      } else {
        render({ keepScroll: false });
      }
    }

    const debouncedRender = debounce(() => render({ keepScroll: true }), 250);
    els.textarea.addEventListener("input", () => {
      state.source = els.textarea.value;
      markDirty();
      debouncedRender();
    });
    els.textarea.addEventListener("keydown", (e) => {
      if (e.key === "Tab" && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        document.execCommand("insertText", false, "  ");
      }
    });
    els.textarea.addEventListener("scroll", () => {
      const ta = els.textarea;
      const ratio = ta.scrollTop / Math.max(1, ta.scrollHeight - ta.clientHeight);
      els.main.scrollTop = ratio * (els.main.scrollHeight - els.main.clientHeight);
    });

    function downloadBlob(content, name, type) {
      const url = URL.createObjectURL(new Blob([content], { type }));
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    }

    async function save() {
      try {
        if (state.saveHandler) {
          await state.saveHandler(state.source);
        } else if (window.showSaveFilePicker) {
          if (!state.fileHandle) {
            state.fileHandle = await window.showSaveFilePicker({
              suggestedName: state.fileName,
              types: [{ description: "Markdown", accept: { "text/markdown": [".md", ".markdown"] } }]
            });
          }
          const w = await state.fileHandle.createWritable();
          await w.write(state.source);
          await w.close();
        } else {
          downloadBlob(state.source, state.fileName, "text/markdown");
        }
        markSaved("Saved ✓");
        toast("Saved");
      } catch (e) {
        if (e && e.name === "AbortError") return;
        toast("Save failed: " + (e.message || e));
      }
    }

    // ---------------- Raw / focus / theme ----------------
    function toggleRaw(force) {
      state.raw = force ?? !state.raw;
      els.raw.hidden = !state.raw;
      els.host.hidden = state.raw;
      els.fm.hidden = state.raw;
      root.querySelector('[data-act="raw"]').classList.toggle("on", state.raw);
    }
    function toggleFocus(force) {
      const on = root.classList.toggle("focus", force);
      if (on) toast("Focus mode — press Esc to exit");
    }
    function cycleTheme() {
      const i = MDV.THEMES.indexOf(settings.theme);
      settings.theme = MDV.THEMES[(i + 1) % MDV.THEMES.length];
      applySettings();
      refreshMermaidTheme();
      MDV.saveSettings({ theme: settings.theme });
      toast("Theme: " + MDV.THEME_LABELS[settings.theme]);
    }
    function toggleToc() {
      settings.showToc = !settings.showToc;
      applySettings();
      MDV.saveSettings({ showToc: settings.showToc });
    }

    // ---------------- Export / copy ----------------
    function cleanClone() {
      const c = state.article.cloneNode(true);
      c.querySelectorAll(".mdv-copy, .mdv-fold, .mdv-anchor").forEach((e) => e.remove());
      c.querySelectorAll("mark.mdv-hit").forEach((m) => m.replaceWith(m.textContent));
      c.querySelectorAll("[hidden]").forEach((e) => e.removeAttribute("hidden"));
      c.querySelectorAll(".collapsed").forEach((e) => e.classList.remove("collapsed"));
      const orig = state.article.querySelectorAll("input.mdv-task");
      c.querySelectorAll("input.mdv-task").forEach((inp, i) => {
        if (orig[i] && orig[i].checked) inp.setAttribute("checked", "");
        else inp.removeAttribute("checked");
        inp.setAttribute("disabled", "");
      });
      return c;
    }

    async function exportHtml() {
      let css = "";
      try { css = await (await fetch(chrome.runtime.getURL("viewer.css"))).text(); } catch (_) {}
      const clone = cleanClone();
      const hasMath = !!clone.querySelector(".katex");
      const gf = MDV.GOOGLE_FONTS[settings.fontFamily];
      const title = document.title.replace(/^● /, "");
      const vars = `:root{--mdv-font:${MDV.FONTS[settings.fontFamily] || MDV.FONTS.system};--mdv-size:${settings.fontSize}px;--mdv-lh:${settings.lineHeight};--mdv-width:${settings.contentWidth}px}`;
      const html = `<!doctype html>
<html data-mdv-theme="${resolvedTheme()}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${MDV.esc(title)}</title>
${gf ? `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${gf}:wght@400;700&display=swap">` : ""}
${hasMath ? '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css">' : ""}
<style>${css}
${vars}</style>
</head>
<body class="mdv mdv-export">
<main id="mdv-main">
${els.fm.innerHTML}
${clone.outerHTML}
</main>
</body>
</html>`;
      downloadBlob(html, state.fileName.replace(/\.(md|markdown|mdown|mkd)$/i, "") + ".html", "text/html");
      toast("Exported HTML");
    }

    async function copyRich() {
      const c = cleanClone();
      c.querySelectorAll(".katex").forEach((k) => {
        const tex = k.querySelector("annotation")?.textContent || k.textContent;
        const code = document.createElement("code");
        code.textContent = tex;
        k.replaceWith(code);
      });
      c.querySelectorAll(".mdv-code-lang").forEach((e) => e.remove());
      c.querySelectorAll("pre").forEach((p) => p.setAttribute("style", "background:#f6f8fa;padding:12px;border-radius:6px;font-family:Consolas,monospace;font-size:13px;white-space:pre-wrap"));
      c.querySelectorAll("table").forEach((t) => {
        t.setAttribute("style", "border-collapse:collapse");
        t.querySelectorAll("td,th").forEach((td) => td.setAttribute("style", "border:1px solid #ccc;padding:4px 8px"));
      });
      c.querySelectorAll(".mdv-alert").forEach((a) => a.setAttribute("style", "border-left:4px solid #888;padding:4px 12px;margin:8px 0"));
      try {
        await navigator.clipboard.write([new ClipboardItem({
          "text/html": new Blob([c.innerHTML], { type: "text/html" }),
          "text/plain": new Blob([state.article.innerText], { type: "text/plain" })
        })]);
        toast("Copied as rich text — paste into Word, Gmail, Docs…");
      } catch (e) {
        toast("Copy failed: " + (e.message || e));
      }
    }

    function openSettings() {
      if (chrome.runtime.openOptionsPage) chrome.runtime.openOptionsPage();
      else chrome.runtime.sendMessage({ type: "mdv-open-options" });
    }

    // ---------------- Actions ----------------
    const actions = {
      toc: toggleToc,
      edit: () => toggleEditor(),
      raw: () => toggleRaw(),
      focus: () => toggleFocus(),
      theme: cycleTheme,
      menu: () => (els.menu.hidden = !els.menu.hidden),
      prevHit: () => goToHit(state.hitIndex - 1),
      nextHit: () => goToHit(state.hitIndex + 1),
      exportHtml, copyRich,
      print: () => { setAllCollapsed(false); setTimeout(() => window.print(), 50); },
      collapseAll: () => setAllCollapsed(true),
      expandAll: () => setAllCollapsed(false),
      resetTasks: () => {
        state.taskState = {};
        try { chrome.storage.local.remove(taskKey()); } catch (_) {}
        render({ keepScroll: true });
        toast("Checkboxes reset");
      },
      settings: openSettings,
      help: () => (els.help.hidden = false),
      save,
      download: () => downloadBlob(state.source, state.fileName, "text/markdown")
    };

    root.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-act]");
      if (btn && actions[btn.dataset.act]) {
        if (btn.closest("#mdv-menu")) els.menu.hidden = true;
        actions[btn.dataset.act]();
      }
      if (!e.target.closest(".mdv-menu-wrap")) els.menu.hidden = true;
    });
    $("#mdv-focus-exit").addEventListener("click", () => toggleFocus(false));
    els.help.addEventListener("click", (e) => { if (e.target === els.help) els.help.hidden = true; });

    document.addEventListener("keydown", (e) => {
      const t = e.target;
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s" && (state.editing || state.dirty)) {
        e.preventDefault();
        save();
        return;
      }
      if (e.key === "Escape") {
        if (!els.lightbox.hidden) els.lightbox.hidden = true;
        else if (!els.help.hidden) els.help.hidden = true;
        else if (!els.menu.hidden) els.menu.hidden = true;
        else if (root.classList.contains("focus")) toggleFocus(false);
        return;
      }
      if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
      const map = {
        "/": () => { els.search.focus(); els.search.select(); },
        t: toggleToc, e: () => toggleEditor(), r: () => toggleRaw(), f: () => toggleFocus(), d: cycleTheme,
        "[": () => setAllCollapsed(true), "]": () => setAllCollapsed(false), "?": actions.help,
        n: actions.nextHit, N: actions.prevHit
      };
      const fn = map[e.key];
      if (fn) { e.preventDefault(); fn(); }
    });

    // Progress bar
    const updateProgress = () => {
      const sc = scroller();
      const max = sc.scrollHeight - sc.clientHeight;
      els.progress.style.width = (max > 0 ? Math.min(100, (sc.scrollTop / max) * 100) : 0) + "%";
    };
    window.addEventListener("scroll", updateProgress, { passive: true });
    els.main.addEventListener("scroll", updateProgress, { passive: true });

    window.addEventListener("beforeunload", (e) => {
      if (state.dirty) { e.preventDefault(); e.returnValue = ""; }
    });

    // Live settings updates from the options page / other tabs
    const RERENDER_KEYS = ["mermaid", "math", "emoji", "alerts", "collapsible", "persistTasks"];
    try {
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area !== "sync") return;
        let rerender = false;
        for (const [k, { newValue }] of Object.entries(changes)) {
          if (!(k in MDV.DEFAULTS) || settings[k] === newValue) continue;
          settings[k] = newValue;
          if (RERENDER_KEYS.includes(k)) rerender = true;
        }
        applySettings();
        if (rerender) render({ keepScroll: true });
        else refreshMermaidTheme();
      });
    } catch (_) {}

    // ---------------- Init ----------------
    applySettings();
    render();
    updateProgress();

    const goToHash = () => {
      if (!location.hash) return;
      const el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (el) { reveal(el); el.scrollIntoView(); }
    };
    window.addEventListener("hashchange", goToHash);
    goToHash();
    if (opts.startEditing) toggleEditor(true);

    // ---------------- Public API ----------------
    return {
      settings,
      isDirty: () => state.dirty,
      getSource: () => state.source,
      setSaveHandler: (fn) => (state.saveHandler = fn),
      // External change (auto-reload). Ignored while there are unsaved edits.
      update(text) {
        if (state.dirty || text === state.source) return;
        state.source = text;
        if (state.editing) els.textarea.value = text;
        render({ keepScroll: true });
        toast("File updated");
      },
      // Load a different document.
      async load(text, fileName, docKey, { edit = false } = {}) {
        state.source = text;
        state.fileName = fileName || state.fileName;
        state.docKey = docKey || state.docKey;
        state.collapsed.clear();
        state.fileHandle = null;
        await loadTasks();
        markSaved("Editing");
        if (state.editing) els.textarea.value = text;
        render();
        window.scrollTo(0, 0);
        if (edit) toggleEditor(true);
      }
    };
  };
})();
