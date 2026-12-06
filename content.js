// Entry point for .md files opened directly in Chrome (file:// or http[s]://).
(async () => {
  if (window.top !== window || window.__mdvMounted) return;
  const ct = (document.contentType || "").toLowerCase();
  if (!ct.startsWith("text/plain") && !ct.includes("markdown")) return;
  const pre = document.querySelector("body > pre");
  if (!pre) return;
  window.__mdvMounted = true;

  const base = location.href.split("#")[0];
  const fileName = decodeURIComponent(location.pathname.split("/").pop() || "document.md");

  const app = await MDV.mount({ source: pre.textContent, fileName, docKey: base });

  // ---------------- Auto-reload ----------------
  // file:// pages cannot fetch themselves, so we load the file in a hidden iframe;
  // probe.js (injected into that frame) posts its text back to us.
  const isFile = location.protocol === "file:";

  function probeFile() {
    return new Promise((resolve) => {
      const id = Math.random().toString(36).slice(2);
      const frame = document.createElement("iframe");
      frame.style.display = "none";
      frame.setAttribute("aria-hidden", "true");
      frame.tabIndex = -1;
      const done = (v) => {
        window.removeEventListener("message", onMsg);
        clearTimeout(timer);
        frame.remove();
        resolve(v);
      };
      const onMsg = (e) => {
        if (e.source === frame.contentWindow && e.data && e.data.mdvProbe === id) done(e.data.text);
      };
      const timer = setTimeout(() => done(null), 4000);
      window.addEventListener("message", onMsg);
      frame.src = base + "?mdv-probe=" + id;
      document.body.appendChild(frame);
    });
  }

  async function fetchRemote() {
    const r = await fetch(base, { cache: "no-store" });
    return r.ok ? r.text() : null;
  }

  let busy = false;
  async function tick() {
    setTimeout(tick, Math.max(500, +app.settings.reloadInterval || 1500));
    if (!app.settings.autoReload || document.hidden || busy || app.isDirty()) return;
    busy = true;
    try {
      const text = isFile ? await probeFile() : await fetchRemote();
      if (typeof text === "string") app.update(text);
    } catch (_) {}
    busy = false;
  }
  setTimeout(tick, 2000);
})();
