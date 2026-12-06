// Markdown -> sanitized, post-processed <article> element.
var MDV = window.MDV || (window.MDV = {});

(function () {
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  MDV.esc = esc;

  // ---------------- Front matter (simple YAML) ----------------
  const unquote = (v) => {
    v = v.trim();
    return /^(['"]).*\1$/.test(v) ? v.slice(1, -1) : v;
  };
  const parseValue = (v) => {
    v = v.trim();
    if (/^\[.*\]$/.test(v)) return v.slice(1, -1).split(",").map(unquote).filter(Boolean);
    return unquote(v);
  };
  function parseYaml(text) {
    const out = {};
    let key = null;
    for (const line of text.split(/\r?\n/)) {
      if (!line.trim() || /^\s*#/.test(line)) continue;
      let m;
      if ((m = line.match(/^([^\s:#-][^:]*):(?:\s+(.*))?$/))) {
        key = m[1].trim();
        const v = (m[2] || "").trim();
        out[key] = v === "" || v === "|" || v === ">" ? null : parseValue(v);
      } else if (key && (m = line.match(/^\s*-\s+(.*)$/))) {
        if (!Array.isArray(out[key])) out[key] = [];
        out[key].push(parseValue(m[1]));
      } else if (key && (out[key] === null || typeof out[key] === "string") && /^\s+\S/.test(line) && !/^\s+[^:]+:\s/.test(line)) {
        out[key] = ((out[key] || "") + " " + line.trim()).trim();
      } else if (key && (m = line.match(/^\s+([^:]+):\s*(.*)$/))) {
        if (out[key] === null || typeof out[key] !== "object" || Array.isArray(out[key])) out[key] = {};
        out[key][m[1].trim()] = parseValue(m[2]);
      }
    }
    return out;
  }
  MDV.splitFrontMatter = function (src) {
    const m = src.match(/^﻿?---[ \t]*\r?\n([\s\S]*?)\r?\n(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/);
    if (!m) return { data: null, body: src };
    return { data: parseYaml(m[1]), body: src.slice(m[0].length) };
  };

  // ---------------- marked extensions ----------------
  function buildMarked(settings) {
    const extensions = [];
    if (settings.math) {
      extensions.push({
        name: "mathBlock", level: "block",
        start(src) { const i = src.indexOf("$$"); return i < 0 ? undefined : i; },
        tokenizer(src) {
          const m = /^\$\$([\s\S]+?)\$\$[ \t]*(?:\n+|$)/.exec(src);
          if (m) return { type: "mathBlock", raw: m[0], text: m[1].trim() };
        },
        renderer(t) { return `<div class="mdv-math" data-display="1" data-tex="${esc(t.text)}"></div>\n`; }
      });
      extensions.push({
        name: "mathInline", level: "inline",
        start(src) { const i = src.indexOf("$"); return i < 0 ? undefined : i; },
        tokenizer(src) {
          let m = /^\$\$([^$]+?)\$\$/.exec(src);
          if (m) return { type: "mathInline", raw: m[0], text: m[1].trim(), display: true };
          m = /^\$(?![\s$])((?:\\.|[^\\$\n])+?)(?<![\s\\])\$(?!\d)/.exec(src);
          if (m) return { type: "mathInline", raw: m[0], text: m[1], display: false };
        },
        renderer(t) {
          return `<span class="mdv-math"${t.display ? ' data-display="1"' : ""} data-tex="${esc(t.text)}"></span>`;
        }
      });
    }
    if (settings.emoji && MDV.EMOJI) {
      extensions.push({
        name: "emoji", level: "inline",
        start(src) { const m = src.match(/:[a-z0-9_+-]+:/i); return m ? m.index : undefined; },
        tokenizer(src) {
          const m = /^:([a-z0-9_+-]+):/i.exec(src);
          if (m && MDV.EMOJI[m[1].toLowerCase()]) return { type: "emoji", raw: m[0], name: m[1].toLowerCase() };
        },
        renderer(t) { return `<span class="mdv-emoji" title=":${esc(t.name)}:">${MDV.EMOJI[t.name]}</span>`; }
      });
    }
    const md = new marked.Marked({ gfm: true, breaks: false });
    if (extensions.length) md.use({ extensions });
    return md;
  }

  // ---------------- Alerts ----------------
  const ALERT_ICONS = {
    note: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    tip: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
    important: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M12 7v4"/><path d="M12 15h.01"/>',
    warning: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    caution: '<polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2"/><path d="M12 8v4"/><path d="M12 16h.01"/>'
  };
  const ALERT_LABELS = { note: "Note", tip: "Tip", important: "Important", warning: "Warning", caution: "Caution" };
  const ALERT_LABELS_AR = { note: "ملاحظة", tip: "نصيحة", important: "مهم", warning: "تحذير", caution: "تنبيه" };

  // Direction by majority: count RTL letters (Arabic, Hebrew, ...) vs other letters.
  const RTL_RE = /[֐-ࣿיִ-﷿ﹰ-﻿]/g;
  const LETTER_RE = /\p{L}/gu;
  // threshold = minimum share of RTL letters for the text to count as RTL (0.5 = majority).
  MDV.detectDir = function (text, threshold = 0.5) {
    if (!text) return null;
    const rtl = (text.match(RTL_RE) || []).length;
    const all = (text.match(LETTER_RE) || []).length;
    if (!all) return null;
    return rtl > 0 && rtl / all >= threshold ? "rtl" : "ltr";
  };

  function processAlerts(article) {
    article.querySelectorAll("blockquote").forEach((bq) => {
      const p = bq.firstElementChild;
      if (!p || p.tagName !== "P") return;
      const m = p.innerHTML.match(/^\s*\[!(note|tip|important|warning|caution)\]\s*(?:<br>)?\s*/i);
      if (!m) return;
      const type = m[1].toLowerCase();
      p.innerHTML = p.innerHTML.slice(m[0].length);
      if (!p.textContent.trim() && !p.querySelector("img,code")) p.remove();
      const div = document.createElement("div");
      div.className = "mdv-alert mdv-alert-" + type;
      div.innerHTML = `<p class="mdv-alert-title"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ALERT_ICONS[type]}</svg>${ALERT_LABELS[type]}</p>`;
      while (bq.firstChild) div.appendChild(bq.firstChild);
      bq.replaceWith(div);
    });
  }

  // ---------------- Helpers ----------------
  MDV.slugify = function (text, used) {
    let base = text.toLowerCase().trim()
      .replace(/[^\p{L}\p{N}\s_-]/gu, "")
      .replace(/\s+/g, "-") || "section";
    let s = base, n = 0;
    while (used[s]) s = `${base}-${++n}`;
    used[s] = true;
    return s;
  };

  const COPY_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>';

  function processCode(article) {
    article.querySelectorAll("pre > code").forEach((code) => {
      const pre = code.parentElement;
      const lang = (code.className.match(/language-([\w+#.-]+)/) || [])[1];
      if (lang && window.hljs && hljs.getLanguage(lang)) {
        try { hljs.highlightElement(code); } catch (_) {}
      }
      pre.classList.add("mdv-code");
      if (lang) {
        const label = document.createElement("span");
        label.className = "mdv-code-lang";
        label.textContent = lang;
        pre.appendChild(label);
      }
      const btn = document.createElement("button");
      btn.className = "mdv-copy";
      btn.type = "button";
      btn.title = "Copy code";
      btn.innerHTML = COPY_SVG + "<span>Copy</span>";
      btn.addEventListener("click", () => {
        navigator.clipboard.writeText(code.textContent).then(() => {
          btn.lastChild.textContent = "Copied";
          btn.classList.add("ok");
          setTimeout(() => { btn.lastChild.textContent = "Copy"; btn.classList.remove("ok"); }, 1500);
        });
      });
      pre.appendChild(btn);
    });
  }

  // ---------------- Main render ----------------
  MDV.render = function (source, settings) {
    const { data, body } = MDV.splitFrontMatter(source);
    const md = buildMarked(settings);
    const html = DOMPurify.sanitize(md.parse(body), { ADD_ATTR: ["target"] });

    const article = document.createElement("article");
    article.className = "markdown-body";
    article.innerHTML = html;

    if (settings.alerts) processAlerts(article);

    // Math
    article.querySelectorAll(".mdv-math").forEach((el) => {
      const tex = el.dataset.tex;
      const display = el.dataset.display === "1";
      if (!window.katex) { el.textContent = display ? `$$${tex}$$` : `$${tex}$`; return; }
      try {
        katex.render(tex, el, { displayMode: display, throwOnError: false, output: "htmlAndMathml" });
      } catch (e) {
        el.textContent = tex;
        el.classList.add("mdv-math-error");
      }
    });

    // Mermaid placeholders (rendered asynchronously by the app)
    if (settings.mermaid) {
      article.querySelectorAll("pre > code.language-mermaid").forEach((code) => {
        const div = document.createElement("div");
        div.className = "mdv-mermaid";
        div.dataset.src = code.textContent;
        div.textContent = "Rendering diagram…";
        code.parentElement.replaceWith(div);
      });
    }

    processCode(article);

    // Heading ids
    const used = {};
    article.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach((h) => {
      h.dataset.text = h.textContent.trim();
      if (!h.id) h.id = MDV.slugify(h.textContent, used);
      else used[h.id] = true;
    });

    // Text direction for mixed Arabic / English content (majority of letters, not first letter).
    // An Arabic document often contains many English terms, so 30% Arabic letters is enough.
    const docDir = MDV.detectDir(article.textContent, 0.3) || "ltr";
    article.setAttribute("dir", docDir);
    // In an Arabic document any block with Arabic in it is RTL; only pure-English blocks go LTR.
    // In an English document a block needs an Arabic majority to become RTL.
    const blockDir = (text) => MDV.detectDir(text, docDir === "rtl" ? 0.0001 : 0.5);
    // Lists and tables get ONE direction for the whole block so columns / bullets stay consistent.
    article.querySelectorAll("ul, ol, table, dl").forEach((el) => {
      el.setAttribute("dir", blockDir(el.textContent) || docDir);
    });
    // Standalone text blocks decide for themselves; content inside list items / cells inherits.
    article.querySelectorAll("p, h1, h2, h3, h4, h5, h6, blockquote, .mdv-alert, figcaption").forEach((el) => {
      if (el.classList.contains("mdv-alert-title") || el.parentElement.closest("li, td, th, dd")) return;
      // Headings are structural: in an Arabic document they stay RTL even when written in English
      // (e.g. "3.1 Product Owner"), so section titles line up with the rest of the page.
      const isHeading = /^H[1-6]$/.test(el.tagName);
      const d = isHeading && docDir === "rtl" ? "rtl" : blockDir(el.textContent);
      if (d) el.setAttribute("dir", d);
    });
    // Arabic alert titles
    article.querySelectorAll(".mdv-alert[dir='rtl'] .mdv-alert-title").forEach((t) => {
      const type = [...t.parentElement.classList].find((c) => c.startsWith("mdv-alert-") && c !== "mdv-alert-title");
      const label = ALERT_LABELS_AR[type && type.slice(10)];
      if (label) t.lastChild.textContent = label;
    });

    // Links
    article.querySelectorAll("a[href]").forEach((a) => {
      const href = a.getAttribute("href");
      if (/^https?:\/\//i.test(href)) {
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      } else {
        a.removeAttribute("target");
      }
    });

    // Images
    article.querySelectorAll("img").forEach((img) => { img.loading = "lazy"; img.decoding = "async"; });

    // Task lists
    article.querySelectorAll('li input[type="checkbox"]').forEach((box) => {
      box.removeAttribute("disabled");
      box.classList.add("mdv-task");
      const li = box.closest("li");
      li.classList.add("mdv-task-item");
      li.parentElement.classList.add("mdv-task-list");
    });

    return { article, frontMatter: data };
  };
})();
