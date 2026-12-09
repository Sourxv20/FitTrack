import React from "react";

export interface Column<T> {
  key: string;
  header: string;
  align?: "left" | "right";
  render: (row: T, index: number) => React.ReactNode;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  rowKey: (row: T, index: number) => string;
  onRowClick?: (row: T) => void;
  caption?: string;
}

export function DataTable<T>({
  columns,
  data,
  rowKey,
  onRowClick,
  caption
}: DataTableProps<T>) {
  return (
    <div className="w-full overflow-x-auto bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px]">
      <table className="w-full border-collapse text-left">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr className="border-b border-[var(--border-default)] bg-[var(--bg-raised)]/50">
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className={`py-2.5 px-4 text-xs font-medium text-[var(--text-secondary)] whitespace-nowrap ${
                  col.align === "right" ? "text-right" : "text-left"
                }`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, idx) => (
            <tr
              key={rowKey(row, idx)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={`border-b border-[var(--border-default)] last:border-b-0 ${
                onRowClick ? "hover:bg-[var(--bg-raised)] cursor-pointer" : ""
              }`}
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`py-3 px-4 text-sm text-[var(--text-primary)] tabular ${
                    col.align === "right" ? "text-right" : "text-left"
                  }`}
                >
                  {col.render(row, idx)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
