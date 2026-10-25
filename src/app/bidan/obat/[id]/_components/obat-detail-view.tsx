"use client";

import { useState } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { ObatDetailHeader } from "./obat-detail-header";
import { KartuStokTab } from "./kartu-stok-tab";
import { BatchTab } from "./batch-tab";
import { DialogStokMasuk } from "./dialog-stok-masuk";
import { DialogKoreksiStok } from "./dialog-koreksi-stok";
import type { StatusStok, StatusKedaluwarsa } from "@/lib/stok";
import type { GetKartuStokResult } from "@/lib/queries/kartu-stok";
import type { PaginasiResult } from "@/lib/paginasi";
import { Layers, FileSpreadsheet } from "lucide-react";

interface ObatDetailViewProps {
  medicine: {
    id: string;
    nama: string;
    satuan: string;
    batasMinimum: number;
    stokFisik: number;
    stokTersedia: number;
    stokKedaluwarsa: number;
    statusStok: StatusStok;
    statusKedaluwarsa: StatusKedaluwarsa;
    batchesForKoreksi: Array<{
      id: string;
      kedaluwarsa: Date | string | null;
      jumlahSisa: number;
    }>;
    aktif: boolean;
  };
  activeTab: string;
  kartuStokData: GetKartuStokResult;
  batchData: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    batches: any[];
    total: number;
    paginasi: PaginasiResult;
  };
  habis: boolean;
}

export function ObatDetailView({
  medicine,
  activeTab,
  kartuStokData,
  batchData,
  habis,
}: ObatDetailViewProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [isStokMasukOpen, setIsStokMasukOpen] = useState(false);
  const [isKoreksiOpen, setIsKoreksiOpen] = useState(false);

  const handleSelectTab = (tab: "kartu-stok" | "batch") => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", tab);
    router.push(`${pathname}?${params.toString()}`);
  };

  return (
    <div className="space-y-6">
      <ObatDetailHeader
        medicine={medicine}
        onOpenStokMasuk={() => setIsStokMasukOpen(true)}
        onOpenKoreksi={() => setIsKoreksiOpen(true)}
      />

      {/* Navigasi Tab Kartu Stok & Batch */}
      <div className="border-b border-line">
        <nav
          role="tablist"
          aria-label="Tab rincian obat"
          className="flex space-x-6"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab !== "batch"}
            onClick={() => handleSelectTab("kartu-stok")}
            className={`flex items-center gap-2 py-3 border-b-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 ${
              activeTab !== "batch"
                ? "border-teal-700 text-teal-700"
                : "border-transparent text-ink-2 hover:text-ink hover:border-line"
            }`}
          >
            <FileSpreadsheet size={16} aria-hidden />
            <span>Kartu Stok</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "batch"}
            onClick={() => handleSelectTab("batch")}
            className={`flex items-center gap-2 py-3 border-b-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 ${
              activeTab === "batch"
                ? "border-teal-700 text-teal-700"
                : "border-transparent text-ink-2 hover:text-ink hover:border-line"
            }`}
          >
            <Layers size={16} aria-hidden />
            <span>Daftar Batch</span>
            <span className="px-1.5 py-0.2 rounded-full text-xs font-normal bg-sunken text-ink-2">
              {batchData.total}
            </span>
          </button>
        </nav>
      </div>

      {/* Konten Tab Terpilih */}
      {activeTab === "batch" ? (
        <BatchTab
          batches={batchData.batches}
          satuan={medicine.satuan}
          habis={habis}
          paginasi={batchData.paginasi}
        />
      ) : (
        <KartuStokTab
          medicineId={medicine.id}
          satuan={medicine.satuan}
          data={kartuStokData}
        />
      )}

      {/* Dialog Stok Masuk & Koreksi */}
      <DialogStokMasuk
        isOpen={isStokMasukOpen}
        onClose={() => setIsStokMasukOpen(false)}
        medicineId={medicine.id}
        medicineNama={medicine.nama}
        satuan={medicine.satuan}
        onSuccess={() => router.refresh()}
      />

      <DialogKoreksiStok
        isOpen={isKoreksiOpen}
        onClose={() => setIsKoreksiOpen(false)}
        medicineNama={medicine.nama}
        satuan={medicine.satuan}
        batches={medicine.batchesForKoreksi}
        onSuccess={() => router.refresh()}
      />
    </div>
  );
}
