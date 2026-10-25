"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { BackLink } from "@/components/navigation/back-link";
import { Badge } from "@/components/ui/Badge";
import { toggleMedicineActiveAction } from "../../actions";
import {
  ArrowDownCircle,
  SlidersHorizontal,
  AlertOctagon,
  AlertCircle,
  CheckCircle2,
  PowerOff,
} from "lucide-react";
import type { StatusStok, StatusKedaluwarsa } from "@/lib/stok";

interface ObatDetailHeaderProps {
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
    aktif: boolean;
  };
  onOpenStokMasuk: () => void;
  onOpenKoreksi: () => void;
}

export function ObatDetailHeader({
  medicine,
  onOpenStokMasuk,
  onOpenKoreksi,
}: ObatDetailHeaderProps) {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);

  const handleToggleActive = async (aktif: boolean) => {
    setIsPending(true);
    await toggleMedicineActiveAction(medicine.id, aktif);
    setIsPending(false);
    router.refresh();
  };

  return (
    <div className="space-y-4">
      {/* Tombol Kembali */}
      <BackLink fallback="/bidan/obat" />

      {/* Banner Peringatan jika Obat Nonaktif */}
      {!medicine.aktif && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-sunken border border-line rounded-lg text-xs sm:text-sm">
          <div className="flex items-center gap-2.5 text-ink">
            <AlertCircle size={18} className="text-ink-2 shrink-0" aria-hidden />
            <span>
              Obat ini sedang <strong>nonaktif</strong>. Obat tidak akan muncul di pilihan resep kunjungan. Riwayat dan stok tetap tersimpan.
            </span>
          </div>
          <Button
            type="button"
            variant="primary"
            className="min-h-10 h-10 px-4 text-xs sm:text-sm"
            disabled={isPending}
            onClick={() => handleToggleActive(true)}
          >
            {isPending ? "Mengaktifkan..." : "Aktifkan kembali"}
          </Button>
        </div>
      )}

      {/* Baris Judul & Aksi */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card border border-line rounded-lg p-5">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-semibold text-ink">
              {medicine.nama}
            </h1>
            {!medicine.aktif ? (
              <Badge variant="neutral" icon={<PowerOff size={13} />}>
                Nonaktif
              </Badge>
            ) : medicine.statusStok === "habis" ? (
              <Badge variant="danger" icon={<AlertOctagon size={13} />}>
                Habis
              </Badge>
            ) : medicine.statusStok === "menipis" ? (
              <Badge variant="warning" icon={<AlertCircle size={13} />}>
                Menipis
              </Badge>
            ) : (
              <Badge variant="success" icon={<CheckCircle2 size={13} />}>
                Aman
              </Badge>
            )}
          </div>
          <p className="text-xs sm:text-sm text-ink-2 mt-1">
            Stok tersedia{" "}
            <span className="font-semibold text-ink tabular-nums">
              {medicine.stokTersedia} {medicine.satuan}
            </span>{" "}
            · Batas minimum{" "}
            <span className="font-semibold text-ink tabular-nums">
              {medicine.batasMinimum}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {medicine.aktif ? (
            <>
              <Button
                type="button"
                variant="secondary"
                onClick={onOpenKoreksi}
                className="inline-flex items-center gap-1.5"
              >
                <SlidersHorizontal size={16} aria-hidden />
                <span>Koreksi Stok</span>
              </Button>
              <Button
                type="button"
                onClick={onOpenStokMasuk}
                className="inline-flex items-center gap-1.5"
              >
                <ArrowDownCircle size={16} aria-hidden />
                <span>Catat Stok Masuk</span>
              </Button>
            </>
          ) : (
            <Button
              type="button"
              variant="primary"
              disabled={isPending}
              onClick={() => handleToggleActive(true)}
              className="inline-flex items-center gap-1.5"
            >
              <span>{isPending ? "Mengaktifkan..." : "Aktifkan kembali"}</span>
            </Button>
          )}
        </div>
      </div>

      {/* Ringkasan Angka Stok */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-card border border-line rounded-lg p-3.5">
          <p className="text-xs text-ink-2 font-medium">Stok Tersedia</p>
          <p className="text-xl sm:text-2xl font-bold text-ink mt-1 tabular-nums">
            {medicine.stokTersedia}{" "}
            <span className="text-xs font-normal text-ink-2">{medicine.satuan}</span>
          </p>
          <p className="text-[11px] text-ink-2/80 mt-0.5">Siap diberikan ke pasien</p>
        </div>

        <div className="bg-card border border-line rounded-lg p-3.5">
          <p className="text-xs text-ink-2 font-medium">Total Stok Fisik</p>
          <p className="text-xl sm:text-2xl font-bold text-ink mt-1 tabular-nums">
            {medicine.stokFisik}{" "}
            <span className="text-xs font-normal text-ink-2">{medicine.satuan}</span>
          </p>
          <p className="text-[11px] text-ink-2/80 mt-0.5">Semua batch fisik</p>
        </div>

        <div className="bg-card border border-line rounded-lg p-3.5">
          <p className="text-xs text-ink-2 font-medium">Stok Kedaluwarsa</p>
          <p className="text-xl sm:text-2xl font-bold text-danger mt-1 tabular-nums">
            {medicine.stokKedaluwarsa}{" "}
            <span className="text-xs font-normal text-ink-2">{medicine.satuan}</span>
          </p>
          <p className="text-[11px] text-ink-2/80 mt-0.5">Tidak boleh diberikan</p>
        </div>

        <div className="bg-card border border-line rounded-lg p-3.5">
          <p className="text-xs text-ink-2 font-medium">Batas Minimum</p>
          <p className="text-xl sm:text-2xl font-bold text-ink mt-1 tabular-nums">
            {medicine.batasMinimum}{" "}
            <span className="text-xs font-normal text-ink-2">{medicine.satuan}</span>
          </p>
          <p className="text-[11px] text-ink-2/80 mt-0.5">Peringatan stok menipis</p>
        </div>
      </div>
    </div>
  );
}
