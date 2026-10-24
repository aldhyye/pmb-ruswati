import { notFound } from "next/navigation";
import { requireBidan } from "@/lib/auth";
import { getMedicineDetail } from "@/lib/queries/obat";
import {
  hitungStokTersedia,
  hitungStokKedaluwarsa,
  kedaluwarsaTerdekat,
  statusStok,
  statusKedaluwarsa,
} from "@/lib/stok";
import { ObatDetailView } from "./_components/obat-detail-view";

export const metadata = {
  title: "Detail Obat",
  description: "Rincian batch stok dan riwayat pergerakan inventaris obat",
};

interface ObatDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function ObatDetailPage({
  params,
}: ObatDetailPageProps) {
  // 1. Keamanan: wajib peran BIDAN
  await requireBidan();

  const { id } = await params;
  const medicine = await getMedicineDetail(id);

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
    batches: medicine.batches,
    movements: medicine.movements.map((m) => ({
      ...m,
      tipe: m.tipe as "MASUK" | "KELUAR",
    })),
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
      <ObatDetailView medicine={formattedMedicine} />
    </div>
  );
}
