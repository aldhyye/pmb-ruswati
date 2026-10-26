import { notFound } from "next/navigation";
import { requirePasienTertaut } from "@/lib/auth";
import { getDetailRiwayatPasien } from "@/lib/queries/pasien-riwayat";
import { BackLink } from "@/components/navigation/back-link";
import { DetailRiwayatView } from "./_components/detail-riwayat-view";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Detail Pemeriksaan",
};

interface DetailRiwayatPageProps {
  params: Promise<{ id: string }>;
}

export default async function DetailRiwayatPage({
  params,
}: DetailRiwayatPageProps) {
  const { user } = await requirePasienTertaut();
  const { id } = await params;

  // PRINSIP KEAMANAN IDOR: Filter kueri dengan patient.userId = user.id
  // Bila id milik pasien lain atau tidak ada, selalu kembalikan notFound() (404)
  const record = await getDetailRiwayatPasien(id, user.id);

  if (!record) {
    notFound();
  }

  return (
    <div className="space-y-4">
      <BackLink fallback="/pasien/riwayat" />
      <DetailRiwayatView record={record} />
    </div>
  );
}
