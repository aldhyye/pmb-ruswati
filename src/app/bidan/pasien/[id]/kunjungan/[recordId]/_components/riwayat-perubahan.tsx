"use client";

import React, { useState } from "react";
import { History, ChevronDown, ChevronUp, FileText } from "lucide-react";

interface RevisionItem {
  id: string;
  diubahPada: Date | string;
  alasan: string | null;
  snapshotSebelum: unknown;
  diubahOleh?: {
    email: string;
    role: string;
  };
}

export function RiwayatPerubahanKunjungan({
  revisions,
}: {
  revisions: RevisionItem[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  if (!revisions || revisions.length === 0) {
    return null;
  }

  const formatWib = (dateInput: Date | string) => {
    return new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Jakarta",
    }).format(new Date(dateInput)) + " WIB";
  };

  return (
    <div className="bg-card border border-line rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full flex items-center justify-between p-4 sm:p-5 hover:bg-sunken/40 transition-colors text-left"
        aria-expanded={isOpen}
      >
        <div className="flex items-center gap-2.5">
          <History size={16} className="text-teal-700 shrink-0" aria-hidden />
          <span className="text-sm font-semibold text-ink">
            Riwayat Perubahan ({revisions.length})
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-medium text-ink-2">
          <span>{isOpen ? "Tutup" : "Lihat"}</span>
          {isOpen ? <ChevronUp size={14} aria-hidden /> : <ChevronDown size={14} aria-hidden />}
        </div>
      </button>

      {isOpen && (
        <div className="border-t border-line divide-y divide-line/60 bg-sunken/20">
          {revisions.map((rev, idx) => {
            const isDetailOpen = expandedIndex === idx;
            return (
              <div key={rev.id} className="p-4 sm:p-5 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-ink tabular-nums">
                      {formatWib(rev.diubahPada)}
                    </span>
                    <span className="text-ink-2/60">·</span>
                    <span className="text-ink-2">Diubah oleh Bidan</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setExpandedIndex(isDetailOpen ? null : idx)}
                    className="inline-flex items-center gap-1 text-teal-700 hover:text-teal-800 font-semibold transition-colors"
                  >
                    <FileText size={12} aria-hidden />
                    <span>{isDetailOpen ? "Sembunyikan data lama" : "Lihat data sebelum perubahan"}</span>
                  </button>
                </div>

                <div className="bg-card border border-line/70 rounded-lg p-3">
                  <span className="text-ink-2 font-medium">Alasan koreksi:</span>{" "}
                  <span className="text-ink font-semibold">
                    {rev.alasan ? rev.alasan : "Tidak ada alasan koreksi yang dicantumkan."}
                  </span>
                </div>

                {isDetailOpen && (
                  <div className="p-3 bg-sunken rounded-lg border border-line space-y-1.5">
                    <p className="font-semibold text-ink">Snapshot data sebelum koreksi:</p>
                    <pre className="text-2xs font-mono text-ink-2 overflow-x-auto p-2 bg-card rounded border border-line/50 max-h-56 leading-relaxed">
                      {JSON.stringify(rev.snapshotSebelum, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

