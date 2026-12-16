# Amer And Mannona Apps — Team Portfolio (static)

Same portfolio as the Firebase version, in plain HTML + CSS + JS.
No server, no Firebase, no build step: **double-click `index.html`** and it works offline.

| File | What it is |
|---|---|
| `index.html` | The portfolio (AR/EN, team filter, member details, projects, contact). `?lang=en`, `?embed=1`, `?preview=1` (shows unsaved admin edits). |
| `admin.html` | Local editor: add / edit / duplicate / hide / delete / drag-reorder members and projects, photos, settings, PNG/PDF poster, import/export. |
| `data/team-data.js` | **All the data** (`window.AMM_DATA = {...}`). The only file that changes when you edit. |
| `embed.js` | Team-cards widget for any page. |

## Photo framing
In the member editor: drag the photo, mouse wheel to zoom, or the sliders (`photoX`, `photoY`, `photoZoom`). Applied on the page, the widget and the poster.

## Editing
1. Open `admin.html` and edit — changes are saved in the browser as a draft (open `index.html?preview=1` to see them).
2. Export tab → **⬇ data/team-data.js** → replace `data/team-data.js` → commit/push.

Coming from the Firebase version? In its portal: Export → **team.json**, then here: Export → **⬆ Import team.json**.

`admin.html` has no login (there is no server to check one). Editing only changes the browser it runs in; nothing is published until you replace `data/team-data.js`.

## Embed in another project
Copy this folder next to the page, then:
```html
<div id="amm-team" data-lang="ar" data-theme="dark"></div>
<script src="amm-portfolio-static/data/team-data.js"></script>
<script src="amm-portfolio-static/assets/helpers.js"></script>
<script src="amm-portfolio-static/embed.js"></script>
```
Options: `data-lang="ar|en"`, `data-theme="dark|light"`, `data-team="Backend"`.

## Hosting (optional)
Upload the folder as-is to GitHub Pages, Netlify, Vercel or Firebase Hosting.

Note: the Cairo font loads from Google Fonts when online; offline the browser's Arabic system font is used.
PDF: uses jsPDF when online; offline it opens the print dialog → "Save as PDF".
