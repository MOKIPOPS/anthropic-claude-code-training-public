import { merchantById } from "@/data/merchants"
import { Payment, PaymentFilters } from "@/data/types"
import { formatMoney } from "./money"

/**
 * CSV export for the payments table.
 *
 * Ops chooses the columns and the scope. Both arrive from the client, so they
 * are checked here before they reach a file or a filename.
 */

export const EXPORT_COLUMNS = [
  "id",
  "created_at",
  "merchant",
  "description",
  "status",
  "method",
  "card_brand",
  "last4",
  "amount",
  "currency",
] as const

export type ExportColumn = (typeof EXPORT_COLUMNS)[number]

/** Files often go to merchants, so the card last four is opt-in. */
export const DEFAULT_EXPORT_COLUMNS: readonly ExportColumn[] =
  EXPORT_COLUMNS.filter((column) => column !== "last4")

export type ExportScope = "current" | "all"

/**
 * Parse a comma-separated column list. Absent means the defaults; empty or
 * unknown names return null so the caller can reject the request. Columns come
 * back in file order, without duplicates.
 */
export function parseExportColumns(
  param: string | null,
): readonly ExportColumn[] | null {
  if (param === null) return DEFAULT_EXPORT_COLUMNS
  const requested = param.split(",")
  const allowed: readonly string[] = EXPORT_COLUMNS
  if (!requested.every((name) => allowed.includes(name))) return null
  return EXPORT_COLUMNS.filter((column) => requested.includes(column))
}

/** Absent means the current filter; anything unknown returns null. */
export function parseExportScope(param: string | null): ExportScope | null {
  if (param === null) return "current"
  return param === "current" || param === "all" ? param : null
}

function escapeCell(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`
  return value
}

function cell(payment: Payment, column: ExportColumn): string {
  switch (column) {
    case "id":
      return payment.id
    case "created_at":
      return payment.createdAt
    case "merchant":
      return merchantById(payment.merchantId)?.name ?? payment.merchantId
    case "description":
      return payment.description
    case "status":
      return payment.status
    case "method":
      return payment.method
    case "card_brand":
      return payment.cardBrand ?? ""
    case "last4":
      return payment.last4 ?? ""
    case "amount":
      return formatMoney(payment.amount, payment.currency)
    case "currency":
      return payment.currency
  }
}

export function toCsv(
  payments: Payment[],
  columns: readonly ExportColumn[] = EXPORT_COLUMNS,
): string {
  const header = columns.join(",")
  const rows = payments.map((payment) =>
    columns.map((column) => escapeCell(cell(payment, column))).join(","),
  )
  return [header, ...rows].join("\n")
}

/**
 * Name the rows in a file. Built only from the validated status and fixed
 * words, so a search term or merchant id never reaches the filename.
 */
export function exportScopeLabel(
  scope: ExportScope,
  filters: PaymentFilters,
): string {
  if (scope === "all") return "all"
  const { status, merchantId, search, from, to } = filters
  const parts: string[] = []
  if (status && status !== "all") parts.push(status)
  if (merchantId || search?.trim() || from || to) parts.push("filtered")
  return parts.join("-") || "all"
}

export function exportFilename(date = new Date(), scopeLabel?: string): string {
  const day = date.toISOString().slice(0, 10)
  return scopeLabel
    ? `payments-${scopeLabel}-${day}.csv`
    : `payments-${day}.csv`
}
