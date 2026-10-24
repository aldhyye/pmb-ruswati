import React from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { TimelineItem, type TimelineRecordItem } from "@/components/patient/TimelineItem";
import { FileText } from "lucide-react";

interface PatientRecordsTabProps {
  patientId: string;
  records: TimelineRecordItem[];
}

export function PatientRecordsTab({ patientId, records }: PatientRecordsTabProps) {
  return (
    <div className="py-2">
      {records.length === 0 ? (
        <EmptyState
          icon={<FileText size={28} />}
          title="Belum ada kunjungan tercatat."
          description="Kunjungan dan rekam medis pasien akan tampil di sini setelah pemeriksaan dicatat."
        />
      ) : (
        <div className="space-y-1">
          <div className="pb-3 flex items-center justify-between text-xs text-ink-2">
            <span>Menampilkan seluruh riwayat pemeriksaan (terbaru di atas)</span>
            <span className="font-semibold text-teal-700 tabular-nums">
              {records.length} kunjungan
            </span>
          </div>

          <div className="pt-2">
            {records.map((rec, idx) => (
              <TimelineItem
                key={rec.id}
                record={rec}
                patientId={patientId}
                isFirst={idx === 0}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
