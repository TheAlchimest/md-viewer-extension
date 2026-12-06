(async () => {
  const settings = await MDV.loadSettings();
  const dark = matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.setAttribute("data-mdv-theme",
    settings.theme === "auto" ? (dark ? "dark" : "light") : settings.theme);

  const viewer = (q) => chrome.tabs.create({ url: chrome.runtime.getURL("viewer.html" + q) });

  async function openText(text, name) {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    await chrome.storage.local.set({ ["mdvdoc:" + id]: { text, name } });
    viewer("?doc=" + id);
    window.close();
  }

  chrome.extension.isAllowedFileSchemeAccess((ok) => {
    document.getElementById("warn").hidden = ok;
  });
  document.getElementById("fix").onclick = () =>
    chrome.tabs.create({ url: "chrome://extensions/?id=" + chrome.runtime.id });

  // Web pages: render the current tab on demand (activeTab grants access after this click).
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab && /^https?:/i.test(tab.url || "")) {
    const row = document.getElementById("tabRow"), msg = document.getElementById("tabMsg");
    row.hidden = false;
    document.getElementById("renderTab").onclick = async () => {
      const r = await chrome.runtime.sendMessage({ type: "mdv-render-tab", tabId: tab.id });
      if (r === "ok" || r === "mounted") return window.close();
      msg.hidden = false;
      msg.textContent = r === "not-markdown"
        ? "This page isn't a plain-text Markdown file. Open the raw .md file and try again."
        : "Couldn't render this page.";
    };
  }

  const drop = document.getElementById("drop");
  // The file picker would close the popup, so opening is handled by the viewer page.
  drop.onclick = () => { viewer(""); window.close(); };
  drop.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") drop.onclick(); };
  drop.ondragover = (e) => { e.preventDefault(); drop.classList.add("over"); };
  drop.ondragleave = () => drop.classList.remove("over");
  drop.ondrop = async (e) => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f) openText(await f.text(), f.name);
  };

  document.getElementById("render").onclick = () => {
    const t = document.getElementById("paste").value;
    if (t.trim()) openText(t, "pasted.md");
    else document.getElementById("paste").focus();
  };
  document.getElementById("new").onclick = () => { viewer("?new=1"); window.close(); };
  document.getElementById("settings").onclick = () => { chrome.runtime.openOptionsPage(); window.close(); };
  document.getElementById("sample").onclick = () => { viewer("?welcome=1"); window.close(); };
})();
