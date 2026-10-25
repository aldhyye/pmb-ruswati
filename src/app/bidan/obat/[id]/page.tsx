import { notFound } from "next/navigation";
import { requireBidan } from "@/lib/auth";
import { getMedicineDetail } from "@/lib/queries/obat";
import { getKartuStokObat } from "@/lib/queries/kartu-stok";
import { getBatchesObatPaginated } from "@/lib/queries/batch-obat";
import {
  hitungStokTersedia,
  hitungStokKedaluwarsa,
  kedaluwarsaTerdekat,
  statusStok,
  statusKedaluwarsa,
} from "@/lib/stok";
import { ObatDetailView } from "./_components/obat-detail-view";

export const metadata = {
  title: "Detail & Kartu Stok Obat",
  description: "Rincian kartu stok, batch, dan pergerakan inventaris obat PMB Ruswati",
};

interface ObatDetailPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    tab?: string;
    hal?: string;
    ukuran?: string;
    dari?: string;
    sampai?: string;
    tipe?: string;
    alasan?: string;
    halBatch?: string;
    habis?: string;
  }>;
}

export default async function ObatDetailPage({
  params,
  searchParams,
}: ObatDetailPageProps) {
  // 1. Keamanan: wajib peran BIDAN
  await requireBidan();

  const { id } = await params;
  const sParams = await searchParams;

  const activeTab = sParams.tab === "batch" ? "batch" : "kartu-stok";
  const habis = sParams.habis === "true";

  const [medicine, kartuStokData, batchData] = await Promise.all([
    getMedicineDetail(id),
    getKartuStokObat({
      medicineId: id,
      dari: sParams.dari,
      sampai: sParams.sampai,
      tipe: sParams.tipe,
      alasan: sParams.alasan,
      halaman: sParams.hal,
      ukuran: sParams.ukuran,
    }),
    getBatchesObatPaginated({
      medicineId: id,
      habis,
      halaman: sParams.halBatch,
    }),
  ]);

  if (!medicine) {
    notFound();
  }

  const stokTersedia = hitungStokTersedia(medicine.batches);
  const stokKedaluwarsa = hitungStokKedaluwarsa(medicine.batches);
  const terdekat = kedaluwarsaTerdekat(medicine.batches);
  const sStok = statusStok(stokTersedia, medicine.batasMinimum);
  const sExp = statusKedaluwarsa(terdekat);

  const formattedMedicine = {
    id: medicine.id,
    nama: medicine.nama,
    satuan: medicine.satuan,
    batasMinimum: medicine.batasMinimum,
    stokFisik: medicine.stok,
    stokTersedia,
    stokKedaluwarsa,
    statusStok: sStok,
    statusKedaluwarsa: sExp,
    batchesForKoreksi: medicine.batches.map((b) => ({
      id: b.id,
      kedaluwarsa: b.kedaluwarsa,
      jumlahSisa: b.jumlahSisa,
    })),
    aktif: medicine.aktif,
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
      <ObatDetailView
        medicine={formattedMedicine}
        activeTab={activeTab}
        kartuStokData={kartuStokData}
        batchData={batchData}
        habis={habis}
      />
    </div>
  );
}
