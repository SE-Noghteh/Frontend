import type { ReactNode } from "react";

export interface AdminTableColumn<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  className?: string;
}

interface AdminTableProps<T> {
  columns: AdminTableColumn<T>[];
  data: T[];
  getRowKey: (row: T) => string | number;
  onRowClick?: (row: T) => void;
}

export function AdminTable<T>({
  columns,
  data,
  getRowKey,
  onRowClick,
}: AdminTableProps<T>) {
  return (
    <div className="w-full overflow-hidden rounded-2xl border border-border-decorative bg-surface-card shadow-sm">
      <div className="w-full overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-right">
          <thead>
            <tr className="border-b border-border-decorative bg-gradient-to-l from-brand-peach-soft to-brand-peach-pale">
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={`whitespace-nowrap px-4 py-3.5 text-label font-bold text-ocean-3 ${column.className ?? ""}`}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {data.map((row) => (
              <tr
                key={getRowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={`
                  border-b border-border-decorative last:border-b-0
                  transition-colors duration-200
                  ${onRowClick
                    ? "cursor-pointer hover:bg-brand-peach-pale/70"
                    : "hover:bg-off-white"
                  }
                `}
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={`px-4 py-3.5 text-label leading-6 text-text-primary ${column.className ?? ""}`}
                  >
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}