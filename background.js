// Files injected to render a Markdown page (same list as the file:// content script in manifest.json).
const VIEWER_JS = [
  "lib/marked.min.js", "lib/purify.min.js", "lib/highlight.min.js",
  "lib/katex/katex.min.js", "lib/mermaid.min.js",
  "src/settings.js", "src/emoji.js", "src/core.js", "src/app.js", "content.js"
];
const VIEWER_CSS = ["fonts/fonts.css", "lib/katex/katex.min.css", "viewer.css"];

// Optional: auto-render .md pages on websites. Only active after the user grants
// the optional http(s) host permission from the settings page.
const WEB_ORIGINS = ["http://*/*", "https://*/*"];
const WEB_SCRIPT_ID = "mdv-web";
const WEB_MATCHES = ["md", "markdown", "mdown", "mkd"].flatMap((e) => [`http://*/*.${e}`, `https://*/*.${e}`]);

async function syncWebScript() {
  const granted = await chrome.permissions.contains({ origins: WEB_ORIGINS });
  const existing = await chrome.scripting.getRegisteredContentScripts({ ids: [WEB_SCRIPT_ID] });
  if (granted && !existing.length) {
    await chrome.scripting.registerContentScripts([{
      id: WEB_SCRIPT_ID, matches: WEB_MATCHES, js: VIEWER_JS, css: VIEWER_CSS,
      runAt: "document_end", persistAcrossSessions: true
    }]);
  } else if (!granted && existing.length) {
    await chrome.scripting.unregisterContentScripts({ ids: [WEB_SCRIPT_ID] });
  }
}

// Render the given tab on demand (popup button). Works through activeTab, no host permission needed.
async function renderTab(tabId) {
  const target = { tabId };
  const [{ result: state }] = await chrome.scripting.executeScript({
    target,
    func: () => {
      if (window.__mdvMounted) return "mounted";
      const ct = (document.contentType || "").toLowerCase();
      const plain = ct.startsWith("text/plain") || ct.includes("markdown");
      return plain && document.querySelector("body > pre") ? "ok" : "not-markdown";
    }
  });
  if (state !== "ok") return state;
  await chrome.scripting.insertCSS({ target, files: VIEWER_CSS });
  await chrome.scripting.executeScript({ target, files: VIEWER_JS });
  return "ok";
}

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (!msg) return;
  if (msg.type === "mdv-open-options") chrome.runtime.openOptionsPage();
  if (msg.type === "mdv-render-tab") {
    renderTab(msg.tabId).then(reply, (e) => reply("error:" + e.message));
    return true;
  }
});

chrome.permissions.onAdded.addListener(syncWebScript);
chrome.permissions.onRemoved.addListener(syncWebScript);
chrome.runtime.onStartup.addListener(syncWebScript);

chrome.runtime.onInstalled.addListener((details) => {
  syncWebScript();
  if (details.reason === "install") {
    chrome.tabs.create({ url: chrome.runtime.getURL("viewer.html?welcome=1") });
  }
});
