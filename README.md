# Markdown Viewer — عارض ماركداون

A Chrome extension that renders `.md` files as clean, readable pages, with full Arabic / RTL support.

![Arabic document](store/1-arabic.png)

## Features

- GitHub-style rendering, syntax highlighting (highlight.js) with copy buttons
- Mermaid diagrams and KaTeX math
- Alerts (`> [!NOTE]`, `[!TIP]`, `[!WARNING]`…), persistent task checkboxes, emoji `:shortcodes:`
- Front matter card, table of contents, search (diacritic-insensitive for Arabic), reading time and progress bar
- Split editor with save, raw view, focus mode, collapsible sections, image lightbox
- Six themes: auto, light, dark, sepia, nord, solarized
- Export to HTML, copy as rich text, print / save as PDF
- Auto-reload when the file changes
- Arabic / RTL: direction is detected per paragraph, list and table; Arabic fonts (Cairo, Tajawal, IBM Plex Sans Arabic) are bundled

## Install (development)

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and select this folder.
3. For local files, open the extension's **Details** and enable **Allow access to file URLs**.
4. Open any local `.md` file in Chrome, or click the toolbar icon to open, drop or paste Markdown.
5. For `.md` files on websites (e.g. raw GitHub links), click **Render this page** in the toolbar popup, or turn on **Render .md files on websites automatically** in Settings (Chrome asks for website access only then).

## Keyboard shortcuts

Press `?` inside the viewer for the full list. Common ones: `/` search, `E` edit, `R` raw, `T` contents, `D` theme, `F` focus, `Ctrl+S` save.

## Project layout

| Path | Purpose |
|---|---|
| `manifest.json` | Manifest V3 definition |
| `background.js` | Renders the active tab on demand (activeTab) and registers optional auto-render on websites |
| `content.js` | Entry point on `.md` pages; mounts the viewer and runs auto-reload |
| `probe.js` | Reads the file in a hidden frame for auto-reload of `file://` pages |
| `src/core.js` | Markdown → HTML rendering, front matter, alerts, direction detection |
| `src/app.js` | Viewer UI: toolbar, TOC, search, editor, export, shortcuts |
| `src/settings.js`, `src/emoji.js` | Settings defaults/storage and the emoji map |
| `viewer.html/js` | Standalone viewer page (open, drop, new, sample) |
| `popup.*`, `options.*` | Toolbar popup and settings page |
| `lib/`, `fonts/` | Bundled third-party libraries and fonts |
| `store/` | Chrome Web Store images and listing text |

## Build for the Chrome Web Store

```powershell
pwsh ./build.ps1   # → dist/md-viewer-extension-<version>.zip
```

Bump `version` in `manifest.json` before each upload. Listing text and permission justifications are in [store/LISTING.md](store/LISTING.md); the privacy policy is [PRIVACY.md](PRIVACY.md).

## Third-party libraries

[marked](https://github.com/markedjs/marked), [DOMPurify](https://github.com/cure53/DOMPurify), [highlight.js](https://github.com/highlightjs/highlight.js), [KaTeX](https://github.com/KaTeX/KaTeX), [Mermaid](https://github.com/mermaid-js/mermaid). Each library keeps its own license.
