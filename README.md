# Coding-Camp

# Expense & Budget Visualizer

A mobile-friendly web app for tracking daily spending. Built with HTML, CSS and vanilla JavaScript; all data is saved in the browser's Local Storage.

## Features

**Core (MVP)**
- Input form with Item Name, Amount and Category (Food, Transport, Fun), with validation
- Scrollable transaction list with delete buttons
- Total balance at the top that updates automatically
- Pie chart of spending by category (Chart.js), updated automatically

**Optional challenges**
1. Sort transactions by date, amount or category
2. Highlight spending over a set limit (progress bar, "Over limit" badge and red balance)
3. Dark/light mode toggle (remembered between visits)

**Extra touches**
- Dark "card" hero with quick stats: transaction count, top category, biggest expense
- Animated balance counter, list entry/exit animations and chart transitions
- Category chips with emoji instead of a plain dropdown
- Chart legend with per-category amount, percentage and bar
- Toast notifications, with Undo after deleting a transaction
- Respects the system's reduced-motion setting

## Project structure

```
index.html
style.css
app.js
```

## Running locally

Open `index.html` in a browser. No build step or server is needed.
