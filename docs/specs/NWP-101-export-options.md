# SPEC · NWP-101 — Payments export options

> Written before any code, following `/spec`. Review before relying on it.
> Load it as context when you build: `@docs/specs/NWP-101-export-options.md`

**Ticket:** [NWP-101](../tickets/NWP-101.md)
**Author:** MOKIPOPS, drafted with Claude Code
**Status:** building

## Problem

Ops exports the payments table several times a day, and every file has every column, including the card last-four. Anything sent to a merchant is cleaned up by hand first: 3–4 hours a month, and last quarter an unedited file nearly went to the wrong merchant.

## Current state

Paths are relative to `build-battle/merchant-console/`.

- `src/app/payments/page.tsx` — Export is a plain link that passes the page's query string to the export route.
- `src/app/api/payments/export/route.ts` — filters and sorts through the query builder, skips pagination, and always writes every column.
- `src/data/queries.ts` — `parseFilters`, `filterPayments`, `sortPayments`, `queryPayments`. The one query builder.
- `src/lib/csv.ts` — `toCsv` already accepts a column list; nothing passes one. `EXPORT_COLUMNS` is the natural allowlist. `exportFilename` has the date only.
- `src/lib/csv.test.ts` — pins escaping, amount format and the dated filename. These must keep passing.
- `src/components/Drawer.tsx` — built on the Radix dialog, so it has focus handling and Escape.

Where the docs and code differ:

- `.claude/rules/components.md` lists a Dialog component. There is none; `Drawer` is the nearest.
- The ticket warns about SQL. There is no SQL; the validation rule still applies.
- `src/app/payments/page.tsx` parses its own filters and ignores `from`, `to`, `sort` and `direction`, which the export honors. With `?from=2026-08-10` the table shows 1,658 payments and the export has 46. A row count taken from the table would be wrong.

## Domain rules

| Rule | Source | What breaks if ignored |
| --- | --- | --- |
| "Money is integer minor units… Format once, at the edge, next to its currency code." | `CLAUDE.md` | Amounts drift or get formatted twice |
| "Storage and bucketing are UTC." | `CLAUDE.md` | The filename date depends on the server |
| "A second implementation is a bug, not a shortcut." | `CLAUDE.md` | The count and the file disagree |
| "checked against an allowlist before it reaches a query, a filename, or the store" | `CLAUDE.md` | A crafted URL controls columns or the filename |
| "Card last-four is **off** by default." | NWP-101 | Card data goes to merchants |

## Approach

Keep the export on the server. The route accepts `scope` and `columns`, validates both, and rejects anything unknown with a 400 and a readable message. With no `columns` it uses the safe default, without last-four. The payments page switches to `parseFilters`, so the table, the count and the file share one set of filters. A client component in a `Drawer` collects the choices and links to the route.

**Considered and rejected:** building the CSV in the browser. The page holds only 20 rows, so it would export the current page, which the ticket calls out. Also rejected: a new Dialog component, because `Drawer` already provides dialog behavior.

## File map

| File | Add or change | Why |
| --- | --- | --- |
| `src/lib/csv.ts` | Change | Default columns, column and scope validation, scope in the filename |
| `src/lib/csv.test.ts` | Change | Cover the above |
| `src/app/api/payments/export/route.ts` | Change | Validate and apply scope and columns |
| `src/app/payments/page.tsx` | Change | Use `parseFilters`; pass both counts to the dialog |
| `src/app/payments/export-dialog.tsx` | Add | The options dialog |
| `src/components/Drawer.tsx` | Change | The icon-only close button has no accessible name |

## Plan

1. **CSV helpers and tests** — done when: `npm test` passes with the existing tests unchanged.
2. **Export route** — done when: requests show the right rows, columns and filename, and bad input gets a 400.
3. **Page filters** — done when: `?from=2026-08-10` shows 46 payments in the table.
4. **Dialog** — done when: it works by mouse and keyboard in the running app.

## Verification

| Acceptance criterion | How it is proven |
| --- | --- |
| Choose columns, last-four off by default | Unit test on the defaults; request with no `columns`; dialog opens unticked |
| Choose scope, filter is default, count visible | Dialog counts match the rows in the downloaded file |
| Filename has scope and date | Unit tests; `content-disposition` header |
| Amounts formatted once, currency separate | Existing `toCsv` tests; `formatMoney` stays the only formatter |
| No columns disables Download | Clear every column in the dialog; `columns=` returns 400 |

## Risks

- A direct call to the export URL no longer returns last-four unless asked. This is intended.
- The filename says `filtered` for merchant, search and date filters rather than naming them, so client text never reaches it.
- Data could change between the count and the download. Nothing writes to the store today.

## Out of scope

- Amount sorting compares text (`src/data/queries.ts`). It affects row order, not content.
- Daily volume discrepancies: NWP-102, which asks for a diagnosis first.
- Guarding against spreadsheet formulas in text cells. Descriptions are generated today; revisit if merchants can write them.

## Open questions

- Should choosing `amount` force `currency` to be included? Assumed no: both are on by default, ops can choose, and the amount keeps its symbol.
