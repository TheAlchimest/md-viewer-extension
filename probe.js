// Runs inside the hidden auto-reload iframe: send the file's current text to the parent viewer.
(() => {
  if (window.top === window) return;
  const m = location.search.match(/[?&]mdv-probe=([\w-]+)/);
  if (!m) return;
  const pre = document.querySelector("body > pre");
  window.parent.postMessage({ mdvProbe: m[1], text: pre ? pre.textContent : null }, "*");
})();
