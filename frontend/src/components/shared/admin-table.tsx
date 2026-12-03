import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface AdminTableColumn<Row> {
  key: string;
  header: ReactNode;
  cell: (row: Row) => ReactNode;
  className?: string;
}

interface AdminTableProps<Row> {
  rows: Row[];
  columns: Array<AdminTableColumn<Row>>;
  getRowKey: (row: Row) => string;
  caption?: string;
  /** Shown in place of the rows when there are none. */
  empty?: ReactNode;
  className?: string;
}

/**
 * The admin's one table: small grey column heads, rows divided by a quiet
 * lavender line, no zebra and no outer chrome of its own — it sits inside an
 * `AdminCard`, which supplies the navy frame. Wide tables scroll sideways
 * inside the card instead of pushing the page.
 */
export function AdminTable<Row>({
  rows,
  columns,
  getRowKey,
  caption,
  empty,
  className,
}: AdminTableProps<Row>) {
  return (
    // `relative` keeps absolutely positioned content (a visually hidden column
    // label, say) inside the scroller; without it that content escapes the
    // clip and widens the whole page on a phone.
    <div className={cn("relative w-full overflow-x-auto", className)}>
      <table className="w-full border-collapse text-brand-navy">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={cn(
                  "whitespace-nowrap px-2.5 py-3 text-start text-[13px] font-semibold text-brand-slate xl:px-3.5",
                  column.className,
                )}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && empty ? (
            <tr>
              <td
                colSpan={columns.length}
                className="border-t border-brand-mist px-3.5 py-8 text-center text-[15px] text-brand-slate"
              >
                {empty}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={getRowKey(row)}>
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={cn(
                      "border-t border-brand-mist px-2.5 py-3 align-middle text-[15px] xl:px-3.5",
                      column.className,
                    )}
                  >
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
