---
inclusion: always
---

# Project Structure

```
index.html        # Page markup
css/style.css     # The only stylesheet
js/app.js         # The only script
README.md
```

## Folder Rules
- Only 1 CSS file inside `css/`
- Only 1 JavaScript file inside `js/`
- Keep code clean and readable

## Code Conventions
- `js/app.js` is wrapped in an IIFE with `'use strict'`; no globals besides the Chart.js `Chart` object.
- All Local Storage keys use the `ebv-` prefix (`ebv-transactions`, `ebv-limit`, `ebv-sort`, `ebv-theme`).
- User-entered text is inserted with `textContent`, never `innerHTML`.
- UI state is re-rendered from the `state` object through `render()` after every change.
- Theme colors are CSS custom properties on `[data-theme]` so light and dark mode share one stylesheet.
