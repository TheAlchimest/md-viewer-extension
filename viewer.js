// Extension viewer page: opens local files (with save-back + auto-reload), pasted text, new docs.
(async () => {
  const params = new URLSearchParams(location.search);
  let app = null;
  let handle = null;
  let lastModified = 0;

  // Apply theme to the start screen before mounting.
  const settings = await MDV.loadSettings();
  const dark = matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.setAttribute("data-mdv-theme",
    settings.theme === "auto" ? (dark ? "dark" : "light") : settings.theme);

  async function show(text, name, { edit = false, key } = {}) {
    const docKey = key || "viewer:" + name;
    if (!app) {
      app = await MDV.mount({ source: text, fileName: name, docKey, startEditing: edit });
    } else {
      await app.load(text, name, docKey, { edit });
    }
    app.setSaveHandler(handle ? saveToHandle : null);
  }

  async function saveToHandle(text) {
    if (handle.requestPermission && (await handle.requestPermission({ mode: "readwrite" })) !== "granted") {
      throw new Error("Permission denied");
    }
    const w = await handle.createWritable();
    await w.write(text);
    await w.close();
    lastModified = (await handle.getFile()).lastModified;
  }

  async function openHandle(h) {
    handle = h;
    const f = await h.getFile();
    lastModified = f.lastModified;
    await show(await f.text(), f.name, { key: "file:" + f.name + ":" + f.size });
  }

  async function openFile(file) {
    handle = null;
    await show(await file.text(), file.name);
  }

  async function pickFile() {
    if (window.showOpenFilePicker) {
      try {
        const [h] = await window.showOpenFilePicker({
          types: [{ description: "Markdown", accept: { "text/markdown": [".md", ".markdown", ".mdown", ".mkd", ".txt"] } }]
        });
        await openHandle(h);
      } catch (e) {
        if (e.name !== "AbortError") console.error(e);
      }
    } else {
      document.getElementById("file").click();
    }
  }

  // Auto-reload for files opened with a handle.
  setInterval(async () => {
    if (!handle || !app || !app.settings.autoReload || app.isDirty() || document.hidden) return;
    try {
      const f = await handle.getFile();
      if (f.lastModified !== lastModified) {
        lastModified = f.lastModified;
        app.update(await f.text());
      }
    } catch (_) {}
  }, 1500);

  // Drag & drop anywhere.
  document.addEventListener("dragover", (e) => { e.preventDefault(); document.body.classList.add("dragging"); });
  document.addEventListener("dragleave", (e) => { if (!e.relatedTarget) document.body.classList.remove("dragging"); });
  document.addEventListener("drop", async (e) => {
    e.preventDefault();
    document.body.classList.remove("dragging");
    const item = e.dataTransfer.items && e.dataTransfer.items[0];
    if (item && item.getAsFileSystemHandle) {
      const h = await item.getAsFileSystemHandle();
      if (h && h.kind === "file") return openHandle(h);
    }
    const file = e.dataTransfer.files[0];
    if (file) openFile(file);
  });

  const startEl = document.getElementById("mdv-start");
  if (startEl) {
    document.getElementById("open").onclick = pickFile;
    document.getElementById("new").onclick = () => show("", "untitled.md", { edit: true, key: "new:" + Date.now() });
    document.getElementById("sample").onclick = loadSample;
    document.getElementById("file").onchange = (e) => e.target.files[0] && openFile(e.target.files[0]);
  }

  async function loadSample() {
    const text = await (await fetch(chrome.runtime.getURL("sample.md"))).text();
    await show(text, "sample.md");
  }

  // Routing from popup / install.
  if (params.has("doc")) {
    const key = "mdvdoc:" + params.get("doc");
    const v = await chrome.storage.local.get(key);
    const doc = v[key];
    if (doc) {
      await show(doc.text, doc.name || "pasted.md", { key: "paste:" + params.get("doc") });
      chrome.storage.local.remove(key);
    }
  } else if (params.has("new")) {
    await show("", "untitled.md", { edit: true, key: "new:" + Date.now() });
  } else if (params.has("welcome")) {
    await loadSample();
  }
})();
