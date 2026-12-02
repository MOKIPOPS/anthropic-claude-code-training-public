"use client"

import { Button } from "@/components/Button"
import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/Drawer"
import type { ExportColumn, ExportScope } from "@/lib/csv"
import { cx, focusRing } from "@/lib/utils"
import { Download } from "lucide-react"
import { useState } from "react"

const COLUMN_LABELS: Record<ExportColumn, string> = {
  id: "Payment ID",
  created_at: "Created at (UTC)",
  merchant: "Merchant",
  description: "Description",
  status: "Status",
  method: "Method",
  card_brand: "Card brand",
  last4: "Card last four",
  amount: "Amount",
  currency: "Currency",
}

const SCOPES: { value: ExportScope; label: string }[] = [
  { value: "current", label: "Current filter" },
  { value: "all", label: "All payments" },
]

const optionStyles =
  "flex items-center gap-2 text-sm text-gray-900 dark:text-gray-50"
const controlStyles = cx("size-4 shrink-0 accent-blue-500", focusRing)

export function ExportDialog({
  query,
  columns,
  defaultColumns,
  counts,
}: {
  query: string
  columns: readonly ExportColumn[]
  defaultColumns: readonly ExportColumn[]
  counts: Record<ExportScope, number>
}) {
  const [open, setOpen] = useState(false)
  const [scope, setScope] = useState<ExportScope>("current")
  const [selected, setSelected] = useState(defaultColumns)

  const onOpenChange = (next: boolean) => {
    // Start from the safe defaults every time, so last four is never left on.
    if (next) {
      setScope("current")
      setSelected(defaultColumns)
    }
    setOpen(next)
  }

  const toggle = (column: ExportColumn) =>
    setSelected((previous) =>
      previous.includes(column)
        ? previous.filter((c) => c !== column)
        : [...previous, column],
    )

  const params = new URLSearchParams(query)
  params.set("scope", scope)
  params.set("columns", selected.join(","))

  const rowCount = counts[scope]
  const canDownload = selected.length > 0 && rowCount > 0

  let summary = `${rowCount.toLocaleString("en-US")} ${rowCount === 1 ? "row" : "rows"} will be exported.`
  if (rowCount === 0) summary = "No payments match the current filter."
  if (selected.length === 0) summary = "Choose at least one column to download."

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerTrigger asChild>
        <Button variant="secondary" className="w-full gap-2 py-1.5 sm:w-fit">
          <Download
            className="-ml-0.5 size-4 shrink-0 text-gray-400 dark:text-gray-600"
            aria-hidden="true"
          />
          Export
        </Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Export payments</DrawerTitle>
          <DrawerDescription className="text-sm">
            Choose which payments and columns go in the CSV file.
          </DrawerDescription>
        </DrawerHeader>
        <DrawerBody className="space-y-6">
          <fieldset>
            <legend className="text-sm font-medium text-gray-900 dark:text-gray-50">
              Payments
            </legend>
            <div className="mt-3 space-y-3">
              {SCOPES.map(({ value, label }) => (
                <label key={value} className={optionStyles}>
                  <input
                    type="radio"
                    name="scope"
                    value={value}
                    checked={scope === value}
                    onChange={() => setScope(value)}
                    className={controlStyles}
                  />
                  {label}
                  <span className="text-gray-500">
                    ({counts[value].toLocaleString("en-US")})
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-medium text-gray-900 dark:text-gray-50">
              Columns
            </legend>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {columns.map((column) => (
                <label key={column} className={optionStyles}>
                  <input
                    type="checkbox"
                    name="columns"
                    value={column}
                    checked={selected.includes(column)}
                    onChange={() => toggle(column)}
                    className={controlStyles}
                  />
                  {COLUMN_LABELS[column]}
                </label>
              ))}
            </div>
          </fieldset>

          <p role="status" className="text-sm text-gray-500">
            {summary}
          </p>
        </DrawerBody>
        <DrawerFooter className="gap-2 sm:gap-0">
          <DrawerClose asChild>
            <Button variant="secondary">Cancel</Button>
          </DrawerClose>
          {canDownload ? (
            <Button asChild>
              <a
                href={`/api/payments/export?${params.toString()}`}
                onClick={() => setOpen(false)}
              >
                Download
              </a>
            </Button>
          ) : (
            <Button disabled>Download</Button>
          )}
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}
