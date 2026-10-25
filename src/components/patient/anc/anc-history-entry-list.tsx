import React from "react";
import type { PregnancyHistoryRecordItem } from "@/app/bidan/pasien/[id]/riwayat-kehamilan/actions";
import { formatRiwayatRingkas } from "./anc-history-format";

interface AncHistoryEntryListProps {
  savedHistories: PregnancyHistoryRecordItem[];
  draftHistories: PregnancyHistoryRecordItem[];
  setDraftHistories: React.Dispatch<React.SetStateAction<PregnancyHistoryRecordItem[]>>;
  onOpenEditHistory: (h: PregnancyHistoryRecordItem) => void;
}

export function AncHistoryEntryList({
  savedHistories,
  draftHistories,
  setDraftHistories,
  onOpenEditHistory,
}: AncHistoryEntryListProps) {
  return (
    <div className="divide-y divide-line border border-line rounded-lg bg-card text-xs overflow-hidden">
      {/* Entri Tersimpan di profil pasien */}
      {savedHistories.map((h) => (
        <div
          key={h.id}
          className="p-3 flex items-center justify-between gap-3 bg-sunken/20"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-ink font-medium wrap-break-word">
              {formatRiwayatRingkas(h)}
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-sunken text-ink-2 border border-line shrink-0">
              Tersimpan
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenEditHistory(h)}
              className="text-xs font-semibold text-teal-700 hover:underline px-3 py-2 min-h-12 flex items-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded-md"
            >
              Ubah
            </button>
          </div>
        </div>
      ))}

      {/* Entri Draf Baru */}
      {draftHistories.map((h) => (
        <div
          key={h.id}
          className="p-3 flex items-center justify-between gap-3 bg-card"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-ink font-medium wrap-break-word">
              {formatRiwayatRingkas(h)}
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-teal-50 text-teal-700 font-medium border border-teal-700/20 shrink-0">
              Draf baru
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenEditHistory(h)}
              className="text-xs font-semibold text-teal-700 hover:underline px-3 py-2 min-h-12 flex items-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded-md"
            >
              Ubah
            </button>
            <button
              type="button"
              onClick={() => {
                setDraftHistories((prev) =>
                  prev.filter((d) => d.id !== h.id),
                );
              }}
              className="text-xs font-semibold text-danger hover:underline px-3 py-2 min-h-12 flex items-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger rounded-md"
            >
              Hapus
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
