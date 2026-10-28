import { requireBidan } from "@/lib/auth";
import { LaporanCardsGrid } from "./_components/laporan-cards-grid";

export const metadata = {
  title: "Laporan Praktik | PMB Ruswati",
  description: "Pusat pembuatan dan ekspor laporan pelayanan kebidanan dan inventaris",
};

export default async function LaporanPage() {
  await requireBidan();

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold text-ink leading-tight">
          Laporan Praktik Bidan
        </h1>
        <p className="text-sm text-ink-2 mt-1">
          Pilih jenis laporan untuk melihat rekapitulasi data di layar dan
          mengunduh berkas cetak PDF atau spreadsheet Excel (.xlsx).
        </p>
      </div>

      <LaporanCardsGrid />
    </div>
  );
}
