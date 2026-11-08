// Shared settings for content script, viewer page, popup and options page.
var MDV = window.MDV || (window.MDV = {});

MDV.DEFAULTS = {
  theme: "auto",          // auto | light | dark | sepia | nord | solarized
  fontFamily: "system",   // system | cairo | tajawal | plex | serif | mono
  fontSize: 16,
  lineHeight: 1.7,
  contentWidth: 860,
  showToc: true,
  showReadingTime: true,
  showProgress: true,
  collapsible: true,
  mermaid: true,
  math: true,
  emoji: true,
  alerts: true,
  persistTasks: true,
  autoReload: true,
  reloadInterval: 1500
};

MDV.THEMES = ["auto", "light", "dark", "sepia", "nord", "solarized"];
MDV.DARK_THEMES = ["dark", "nord"];
MDV.THEME_LABELS = { auto: "Auto (system)", light: "Light", dark: "Dark", sepia: "Sepia", nord: "Nord", solarized: "Solarized" };

MDV.FONTS = {
  system: '-apple-system, "Segoe UI", "Noto Sans", "Noto Sans Arabic", Tahoma, Helvetica, Arial, sans-serif',
  cairo: '"Cairo", "Segoe UI", Tahoma, sans-serif',
  tajawal: '"Tajawal", "Segoe UI", Tahoma, sans-serif',
  plex: '"IBM Plex Sans Arabic", "Segoe UI", Tahoma, sans-serif',
  serif: 'Georgia, "Times New Roman", "Noto Naskh Arabic", "Traditional Arabic", serif',
  mono: 'ui-monospace, "Cascadia Code", Consolas, Menlo, monospace'
};
MDV.FONT_LABELS = { system: "System default", cairo: "Cairo", tajawal: "Tajawal", plex: "IBM Plex Sans Arabic", serif: "Serif", mono: "Monospace" };
MDV.GOOGLE_FONTS = { cairo: "Cairo", tajawal: "Tajawal", plex: "IBM+Plex+Sans+Arabic" };

MDV.loadSettings = function () {
  return new Promise((resolve) => {
    try {
      chrome.storage.sync.get(MDV.DEFAULTS, (v) => resolve(Object.assign({}, MDV.DEFAULTS, v || {})));
    } catch (_) {
      resolve(Object.assign({}, MDV.DEFAULTS));
    }
  });
};

MDV.saveSettings = function (patch) {
  try { chrome.storage.sync.set(patch); } catch (_) {}
};
