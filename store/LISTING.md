# Chrome Web Store listing — copy/paste

## Store listing tab

**Name:** Markdown Viewer — عارض ماركداون
*(The name "Markdown Viewer" alone is already used by other extensions; the suffix makes yours easy to find.)*

**Summary (max 132 chars):**
Read .md files as clean pages: Mermaid diagrams, math, search, editor, themes and full Arabic/RTL support.

**Category:** Developer Tools  **Language:** English (add Arabic as a second listing language if you like)

**Description:**

Open any Markdown file in Chrome and read it as a clean, formatted page.

FEATURES
• GitHub-style rendering with syntax-highlighted code and a copy button
• Mermaid diagrams and KaTeX math
• Alerts (NOTE, TIP, WARNING…), task lists that remember their state, emoji :shortcodes:
• Table of contents, search, reading time and progress bar
• Built-in split editor with save
• 6 themes (light, dark, sepia, nord, solarized, auto), focus mode, collapsible sections
• Export to HTML, copy as rich text, print / save as PDF
• Auto-reload when the file changes
• Full Arabic & RTL support: lines, lists and tables follow the language automatically, with Arabic fonts included

PRIVATE BY DESIGN
Your files never leave your computer. No tracking, no analytics, no ads.

HOW TO USE
• Local files: go to chrome://extensions → Markdown Viewer → Details → enable "Allow access to file URLs", then open any .md file.
• Files on the web: open the raw .md file and click "Render this page" in the toolbar popup, or turn on automatic rendering in Settings.

—

اعرض أي ملف Markdown في Chrome كصفحة منسّقة، مع دعم كامل للغة العربية واتجاه اليمين لليسار: الفقرات والقوائم والجداول تتبع اللغة تلقائياً، مع خطوط عربية مدمجة، ورسومات Mermaid، ومعادلات، وبحث يتجاهل التشكيل، ومحرر، وثيمات متعددة.

**Images:**
- Icon: icons/icon128.png
- Screenshots (1280×800): store/1-arabic.png, store/4-english-nord.png, store/2-sample-dark.png, store/3-sepia.png
- Small promo tile (440×280): store/promo-440x280.png

## Privacy practices tab

**Single purpose:**
Render Markdown (.md) files opened in the browser as formatted, readable HTML pages.

**Permission justifications:**
- **storage:** Saves the user's display settings (theme, font, options) and the checked state of task-list checkboxes.
- **activeTab:** When the user clicks "Render this page" in the toolbar popup, the extension renders the Markdown file open in the current tab. Access is granted only for that tab, only after that click.
- **scripting:** Injects the bundled viewer into the current tab after the user clicks "Render this page", and registers the optional automatic rendering on websites if the user turns it on in Settings.
- **Optional host permissions (http://*/*, https://*/*):** Not requested at install. Only requested if the user turns on "Render .md files on websites automatically" in Settings, so .md links open already rendered. The script only runs on URLs ending in .md, .markdown, .mdown or .mkd.
- **Content script on file:// .md files:** Renders local Markdown files the user opens. Requires the user to enable "Allow access to file URLs".
- **probe.js on file:///*:** Used only for auto-reload of local files. The viewer loads the same file in a hidden frame, and this script sends the file's text back to the viewer page. It does nothing on any other page.

**Remote code:** No, I am not using remote code. (All libraries are bundled.)

**Data usage:** Check none of the data types. Tick all three certifications (no selling, no unrelated use, no creditworthiness use).

**Privacy policy URL:** publish PRIVACY.md somewhere public (e.g. a GitHub repo or GitHub Gist) and paste the link.
