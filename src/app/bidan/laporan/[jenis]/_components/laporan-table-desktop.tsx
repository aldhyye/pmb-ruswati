import type { ClientLaporanDefinisi } from "@/lib/laporan/types";

interface LaporanTableDesktopProps {
  laporan: ClientLaporanDefinisi;
  rows: unknown[];
  startIndex: number;
}

export function LaporanTableDesktop({
  laporan,
  rows,
  startIndex,
}: LaporanTableDesktopProps) {
  return (
    <div className="hidden md:block overflow-x-auto">
      <table className="w-full text-left text-xs border-collapse">
        <thead>
          <tr className="border-b border-line bg-sunken/60 text-ink-2">
            {laporan.columns.map((col) => (
              <th
                key={col.id}
                className={`py-3 px-3 font-semibold ${
                  col.align === "center"
                    ? "text-center"
                    : col.align === "right"
                    ? "text-right"
                    : "text-left"
                }`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line/60 bg-card">
          {rows.map((row, idx) => {
            const rowKey =
              typeof row === "object" && row !== null && "id" in row
                ? String((row as { id: unknown }).id)
                : idx;

            return (
              <tr
                key={rowKey}
                className="hover:bg-sunken/30 transition-colors"
              >
                {laporan.columns.map((col) => {
                  if (col.id === "no") {
                    return (
                      <td
                        key={col.id}
                        className="py-3 px-3 text-center text-ink-2 font-medium tabular-nums"
                      >
                        {startIndex + idx + 1}
                      </td>
                    );
                  }

                  const val =
                    typeof row === "object" && row !== null
                      ? (row as Record<string, unknown>)[col.id]
                      : undefined;
                  const displayVal =
                    val === null || val === undefined ? "-" : String(val);

                  return (
                    <td
                      key={col.id}
                      className={`py-3 px-3 text-ink ${
                        col.align === "center"
                          ? "text-center"
                          : col.align === "right"
                          ? "text-right tabular-nums"
                          : "text-left"
                      }`}
                    >
                      {displayVal}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
