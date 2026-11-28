# Requirements Document

## Introduction

This document covers five enhancements to the Expense & Budget Visualizer — a single-page, localStorage-backed web app built with HTML, CSS, and vanilla JavaScript.

The enhancements are:
1. **Custom categories** — users can create, name, pick an emoji and color for new categories beyond the three hardcoded ones.
2. **Date picker** — users can choose a specific date and time when adding a transaction instead of using the current timestamp.
3. **Currency selection** — users can switch the display currency between USD and Indonesian Rupiah (IDR / Rp).
4. **Monthly summary view** — users can view spending totals and breakdowns scoped to a chosen month/year.
5. **Transaction search** — users can filter the transaction list by typing a search term.

## Glossary

- **App**: The Expense & Budget Visualizer single-page application.
- **Transaction**: A single spending record stored in localStorage with the fields `id`, `name`, `amount`, `category`, `createdAt`.
- **Category**: A named grouping for transactions, each with a display label, an emoji icon, and a hex color.
- **Built-in Category**: One of the three original categories — Food, Transport, or Fun — shipped with the App.
- **Custom Category**: A user-defined category created after the App loads.
- **Category Store**: The localStorage entry that persists all categories (built-in and custom).
- **Transaction Store**: The existing localStorage entry (`ebv-transactions`) that persists all transactions.
- **Currency Setting**: The user's chosen display currency, stored in localStorage.
- **Active Currency**: The currency currently selected by the user — either USD or IDR.
- **Monthly View**: A UI panel that shows spending totals and a category breakdown for a single selected month and year.
- **Search Query**: The text string a user types into the search field to filter the transaction list.
- **Formatter**: The JavaScript `Intl.NumberFormat` instance used to format monetary amounts for display.

---

## Requirements

### Requirement 1: Custom Categories

**User Story:** As a user, I want to create my own spending categories with a custom name, emoji, and color, so that I can track expenses that do not fit the three built-in categories.

#### Acceptance Criteria

1. THE App SHALL provide a form that accepts a category name (1–30 characters), an emoji character, and a hex color value.
2. WHEN a user submits a valid new category, THE App SHALL add the category to the Category Store and make it immediately available in the transaction form's category selector.
3. WHEN a user submits a category name that is an empty string or exceeds 30 characters, THE App SHALL display an inline validation error and SHALL NOT save the category.
4. WHEN a user submits a category with a duplicate name (case-insensitive match against existing categories), THE App SHALL display an inline validation error and SHALL NOT save the category.
5. THE App SHALL persist all custom categories in localStorage so that they survive a page reload.
6. WHEN a user deletes a custom category, THE App SHALL remove the category from the Category Store and SHALL update any existing transactions that used that category by marking their category field as "Uncategorized".
7. THE App SHALL prevent deletion of the three Built-in Categories (Food, Transport, Fun).
8. THE App SHALL display all custom categories alongside Built-in Categories in the pie chart and chart legend.

---

### Requirement 2: Date Picker for Transactions

**User Story:** As a user, I want to choose the date of a transaction manually, so that I can log past expenses with the correct date.

#### Acceptance Criteria

1. THE App SHALL include a date input field in the Add Transaction form that accepts a date value in YYYY-MM-DD format.
2. WHEN the Add Transaction form loads or resets, THE App SHALL pre-fill the date field with the current local date.
3. WHEN a user submits the form without selecting a date, THE App SHALL display an inline validation error and SHALL NOT save the transaction.
4. WHEN a user submits the form with a date value that is not a valid calendar date, THE App SHALL display an inline validation error and SHALL NOT save the transaction.
5. WHEN a user submits a valid transaction with a chosen date, THE App SHALL store the transaction's `createdAt` field as a Unix timestamp derived from the selected date at midnight local time.
6. THE App SHALL display the stored date in the transaction list using the existing "Today", "Yesterday", or "Month Day" formatting logic.

---

### Requirement 3: Currency Selection (USD / IDR)

**User Story:** As a user who operates in Indonesian Rupiah, I want to switch the display currency to IDR (Rp), so that amounts are shown in the currency I actually use.

#### Acceptance Criteria

1. THE App SHALL provide a currency toggle that lets the user choose between USD and IDR.
2. WHEN a user selects IDR, THE Formatter SHALL format all monetary amounts using the IDR locale (`id-ID`, symbol `Rp`, zero decimal places).
3. WHEN a user selects USD, THE Formatter SHALL format all monetary amounts using the USD locale (`en-US`, symbol `$`, two decimal places).
4. WHEN a user changes the Active Currency, THE App SHALL re-render all displayed amounts — including the hero balance, transaction list, stats, spending limit text, and chart legend — using the new Formatter immediately.
5. THE App SHALL persist the Currency Setting in localStorage so that the chosen currency is restored on page reload.
6. THE App SHALL apply the persisted Currency Setting before the first render, so that amounts never flash in the wrong currency on load.

---

### Requirement 4: Monthly Summary View

**User Story:** As a user, I want to see my total spending and a category breakdown for a specific month, so that I can understand my budget over time.

#### Acceptance Criteria

1. THE App SHALL provide a month/year selector that allows the user to navigate to any month for which at least one transaction exists.
2. WHEN a user selects a month, THE Monthly View SHALL display the total spending for that month.
3. WHEN a user selects a month, THE Monthly View SHALL display the per-category spending totals and their percentage of the monthly total for that month.
4. WHEN a user selects a month, THE Monthly View SHALL display a category chart scoped to transactions within that month.
5. WHEN no transactions exist for the selected month, THE Monthly View SHALL display an empty-state message rather than a chart or totals.
6. THE App SHALL initialize the Monthly View to the current calendar month on page load.
7. WHEN the user adds or deletes a transaction, THE App SHALL update the Monthly View totals and chart if the affected transaction falls within the currently selected month.

---

### Requirement 5: Transaction Search

**User Story:** As a user, I want to search and filter my transactions by name, so that I can quickly find a specific expense.

#### Acceptance Criteria

1. THE App SHALL provide a text input field above the transaction list that accepts a Search Query.
2. WHEN a user types in the search field, THE App SHALL filter the transaction list to show only transactions whose `name` field contains the Search Query as a case-insensitive substring.
3. WHEN the search field is empty, THE App SHALL display all transactions (subject to the active sort order).
4. WHEN no transactions match the Search Query, THE App SHALL display an empty-state message indicating no results were found for the entered query.
5. THE App SHALL apply search filtering and sort ordering together, so that search results respect the user's selected sort order.
6. WHEN a user clears the search field, THE App SHALL restore the full transaction list without requiring a page reload.
7. THE Transaction Store count badge (pill) in the list card heading SHALL reflect the number of currently visible (filtered) transactions, not the total stored count.
