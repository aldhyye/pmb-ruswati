"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ObatDetailHeader } from "./obat-detail-header";
import { ObatBatchList } from "./obat-batch-list";
import { ObatMovementHistory } from "./obat-movement-history";
import { DialogStokMasuk } from "./dialog-stok-masuk";
import { DialogKoreksiStok } from "./dialog-koreksi-stok";
import type { StatusStok, StatusKedaluwarsa } from "@/lib/stok";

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
    batches: Array<{
      id: string;
      kedaluwarsa: Date | string | null;
      jumlahAwal: number;
      jumlahSisa: number;
      createdAt: Date | string;
    }>;
    movements: Array<{
      id: string;
      tipe: "MASUK" | "KELUAR";
      alasan: string;
      jumlah: number;
      catatan: string | null;
      createdAt: Date | string;
      recordMedicine?: {
        record?: {
          id: string;
          patientId: string;
          tanggal: Date | string;
          jenis: string;
          patient?: {
            id: string;
            nama: string;
            rmSeq?: number | null;
            nomorRm?: string | null;
          } | null;
        } | null;
      } | null;
    }>;
  };
}

export function ObatDetailView({ medicine }: ObatDetailViewProps) {
  const router = useRouter();
  const [isStokMasukOpen, setIsStokMasukOpen] = useState(false);
  const [isKoreksiOpen, setIsKoreksiOpen] = useState(false);

  return (
    <div className="space-y-6">
      <ObatDetailHeader
        medicine={medicine}
        onOpenStokMasuk={() => setIsStokMasukOpen(true)}
        onOpenKoreksi={() => setIsKoreksiOpen(true)}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <ObatBatchList
          batches={medicine.batches}
          satuan={medicine.satuan}
        />
        <ObatMovementHistory
          movements={medicine.movements}
          satuan={medicine.satuan}
        />
      </div>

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
        batches={medicine.batches.map((b) => ({
          id: b.id,
          kedaluwarsa: b.kedaluwarsa,
          jumlahSisa: b.jumlahSisa,
        }))}
        onSuccess={() => router.refresh()}
      />
    </div>
  );
}
