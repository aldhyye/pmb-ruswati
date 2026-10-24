"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { TimelineItem } from "@/components/patient/TimelineItem";
import { DataPanel } from "@/components/list/data-panel";
import { EmptyState } from "@/components/list/EmptyState";
import { formatLabelPeriode } from "@/lib/periode-label";
import type {
  RecordsMonthGroup,
  FilterJenisKunjungan,
} from "@/lib/queries/riwayat";
import type { PaginasiResult } from "@/lib/paginasi";
import type { ActiveChipItem } from "@/components/list/active-filter-chips";
import type { JenisOption } from "@/components/list/filter-jenis-popover";

interface PatientRecordsTabProps {
  patientId: string;
  groups: RecordsMonthGroup[];
  total: number;
  paginasi: PaginasiResult;
  currentJenis?: FilterJenisKunjungan | string;
  currentDari?: string;
  currentSampai?: string;
}

const JENIS_OPTIONS: JenisOption[] = [
  { id: "SEMUA", label: "Semua Jenis" },
  { id: "ANC", label: "ANC" },
  { id: "IMUNISASI", label: "Imunisasi" },
  { id: "KB", label: "KB" },
  { id: "UMUM", label: "Umum" },
];

export function PatientRecordsTab({
  patientId,
  groups,
  total,
  paginasi,
  currentJenis = "SEMUA",
  currentDari = "",
  currentSampai = "",
}: PatientRecordsTabProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const isJenisFiltered = currentJenis && currentJenis !== "SEMUA";
  const isDateFiltered = Boolean(currentDari || currentSampai);

  // Susun chip filter aktif
  const activeChips: ActiveChipItem[] = [];

  if (isJenisFiltered) {
    activeChips.push({
      key: "jenis",
      label: `Jenis: ${currentJenis}`,
      onRemove: () => {
        const params = new URLSearchParams(searchParams.toString());
        params.delete("jenis");
        params.delete("hal");
        router.push(`${pathname}?${params.toString()}`);
      },
    });
  }

  if (isDateFiltered) {
    activeChips.push({
      key: "periode",
      label: `Periode: ${formatLabelPeriode(currentDari, currentSampai)}`,
      onRemove: () => {
        const params = new URLSearchParams(searchParams.toString());
        params.delete("dari");
        params.delete("sampai");
        params.delete("hal");
        router.push(`${pathname}?${params.toString()}`);
      },
    });
  }

  const handleResetAll = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("jenis");
    params.delete("dari");
    params.delete("sampai");
    params.delete("hal");
    const q = params.toString();
    router.push(q ? `${pathname}?${q}` : pathname);
  };

  return (
    <div className="py-2">
      <DataPanel
        title="Riwayat Pelayanan"
        description="Kronologi rekam medis seluruh kunjungan pasien"
        toolbarInline
        jenisOptions={JENIS_OPTIONS}
        currentJenis={currentJenis}
        enablePeriode
        currentDari={currentDari}
        currentSampai={currentSampai}
        activeChips={activeChips}
        onResetAll={handleResetAll}
        paginasi={paginasi}
        entityName="kunjungan"
      >
        {total === 0 ? (
          <div className="p-6">
            <EmptyState
              message="Tidak ada kunjungan pada filter atau periode ini."
              onReset={activeChips.length > 0 ? handleResetAll : undefined}
            />
          </div>
        ) : (
          <div className="p-4 sm:p-5 space-y-6">
            {groups.map((group) => (
              <div key={group.bulanTahun} className="space-y-3">
                {/* Judul Bulan */}
                <div className="sticky top-0 z-10 py-1 bg-card/95 backdrop-blur-sm">
                  <span className="inline-block px-3 py-1 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 rounded-lg">
                    {group.bulanTahun}
                  </span>
                </div>

                {/* Baris Timeline dalam Bulan */}
                <div className="space-y-2">
                  {group.records.map((rec, idx) => (
                    <TimelineItem
                      key={rec.id}
                      record={rec}
                      patientId={patientId}
                      isFirst={idx === 0}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </DataPanel>
    </div>
  );
}
