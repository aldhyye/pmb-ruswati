import type { RingkasanCard } from "@/lib/laporan/types";

interface LaporanStatCardsProps {
  cards: RingkasanCard[];
}

export function LaporanStatCards({ cards }: LaporanStatCardsProps) {
  if (!cards || cards.length === 0) return null;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {cards.map((c, i) => {
        let borderClass = "border-line";
        let textClass = "text-ink";

        if (c.warna === "teal") {
          borderClass = "border-teal-700/30 bg-teal-50/40";
          textClass = "text-teal-700";
        } else if (c.warna === "warning") {
          borderClass = "border-warning/30 bg-warning-bg/40";
          textClass = "text-warning";
        } else if (c.warna === "danger") {
          borderClass = "border-danger/30 bg-danger-bg/40";
          textClass = "text-danger";
        } else if (c.warna === "success") {
          borderClass = "border-success/30 bg-success-bg/40";
          textClass = "text-success";
        } else {
          borderClass = "border-line bg-card";
        }

        return (
          <div
            key={i}
            className={`p-3.5 sm:p-4 rounded-xl border ${borderClass} flex flex-col justify-between`}
          >
            <p className="text-xs text-ink-2 font-medium">{c.label}</p>
            <div className="mt-2">
              <p className={`text-xl sm:text-2xl font-bold tabular-nums ${textClass}`}>
                {c.value}
              </p>
              {c.detail && (
                <p className="text-[11px] text-ink-2 mt-0.5 truncate" title={c.detail}>
                  {c.detail}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
