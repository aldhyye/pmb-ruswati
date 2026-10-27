import type { LaporanDefinisi } from "@/lib/laporan/types";

interface LaporanListMobileProps {
  laporan: LaporanDefinisi<unknown>;
  rows: unknown[];
  startIndex: number;
}

export function LaporanListMobile({
  laporan,
  rows,
  startIndex,
}: LaporanListMobileProps) {
  // Ambil kolom utama dan kolom detail
  const columns = laporan.columns.filter((c) => c.id !== "no");

  return (
    <div className="md:hidden divide-y divide-line/70 bg-card">
      {rows.map((row, idx) => {
        const rowKey =
          typeof row === "object" && row !== null && "id" in row
            ? String((row as { id: unknown }).id)
            : idx;

        return (
          <div key={rowKey} className="p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs text-ink-2">
              <span className="font-semibold text-teal-700">
                #{startIndex + idx + 1}
              </span>
              {columns[0] && (
                <span className="font-medium text-ink">
                  {String(columns[0].getValue(row))}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-x-2 gap-y-1.5 text-xs">
              {columns.slice(1).map((col) => {
                const val = col.getValue(row);
                const displayVal = col.format
                  ? col.format(val, row)
                  : val === null || val === undefined
                  ? "-"
                  : String(val);

                return (
                  <div key={col.id} className="space-y-0.5">
                    <p className="text-[10px] text-ink-2 uppercase tracking-wider">
                      {col.header}
                    </p>
                    <p className="text-ink font-medium wrap-break-word">
                      {displayVal}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
