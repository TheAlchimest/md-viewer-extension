(async () => {
  let settings = await MDV.loadSettings();
  const $ = (id) => document.getElementById(id);

  const fill = (sel, labels) => {
    for (const [v, l] of Object.entries(labels)) sel.add(new Option(l, v));
  };
  fill($("theme"), MDV.THEME_LABELS);
  fill($("fontFamily"), MDV.FONT_LABELS);

  const mq = matchMedia("(prefers-color-scheme: dark)");
  function applyPreview() {
    const r = document.documentElement;
    r.setAttribute("data-mdv-theme", settings.theme === "auto" ? (mq.matches ? "dark" : "light") : settings.theme);
    r.style.setProperty("--mdv-font", MDV.FONTS[settings.fontFamily]);
    r.style.setProperty("--mdv-size", settings.fontSize + "px");
    r.style.setProperty("--mdv-lh", settings.lineHeight);
    document.querySelectorAll("output[data-for]").forEach((o) => {
      o.textContent = settings[o.dataset.for] + (o.dataset.unit || "");
    });
  }

  function load() {
    for (const k of Object.keys(MDV.DEFAULTS)) {
      const el = $(k);
      if (!el) continue;
      if (el.type === "checkbox") el.checked = !!settings[k];
      else el.value = settings[k];
    }
    applyPreview();
  }

  const savedEl = $("saved");
  function flash() {
    savedEl.classList.add("show");
    clearTimeout(flash.t);
    flash.t = setTimeout(() => savedEl.classList.remove("show"), 1200);
  }

  for (const k of Object.keys(MDV.DEFAULTS)) {
    const el = $(k);
    if (!el) continue;
    const evt = el.type === "range" ? "input" : "change";
    el.addEventListener(evt, () => {
      let v;
      if (el.type === "checkbox") v = el.checked;
      else if (el.type === "range" || el.type === "number") v = Number(el.value);
      else v = el.value;
      if (k === "reloadInterval") v = Math.min(60000, Math.max(500, v || 1500));
      settings[k] = v;
      applyPreview();
      MDV.saveSettings({ [k]: v });
      flash();
    });
  }

  $("reset").onclick = () => {
    settings = Object.assign({}, MDV.DEFAULTS);
    MDV.saveSettings(settings);
    load();
    flash();
  };

  // Optional website access: a Chrome permission, not a stored setting.
  const WEB = { origins: ["http://*/*", "https://*/*"] };
  const webAuto = $("webAuto");
  webAuto.checked = await chrome.permissions.contains(WEB);
  webAuto.addEventListener("change", async () => {
    const ok = webAuto.checked ? await chrome.permissions.request(WEB) : await chrome.permissions.remove(WEB);
    if (!ok) webAuto.checked = !webAuto.checked;
    else flash();
  });

  mq.addEventListener("change", applyPreview);
  load();
})();
