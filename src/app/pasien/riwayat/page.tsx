import { requirePasienTertaut } from "@/lib/auth";
import { getDaftarRiwayatPasien } from "@/lib/queries/pasien-riwayat";
import { RiwayatFilterBar } from "./_components/riwayat-filter-bar";
import { RiwayatListView } from "./_components/riwayat-list-view";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Riwayat Pemeriksaan",
};

interface RiwayatPageProps {
  searchParams: Promise<{
    hal?: string;
    jenis?: string;
    dari?: string;
    sampai?: string;
  }>;
}

export default async function RiwayatPage({ searchParams }: RiwayatPageProps) {
  const { patient } = await requirePasienTertaut();
  const params = await searchParams;
  const halaman = Math.max(1, parseInt(params.hal || "1", 10) || 1);

  const data = await getDaftarRiwayatPasien({
    patientId: patient.id,
    halaman,
    ukuran: 5,
    jenis: params.jenis,
    dari: params.dari,
    sampai: params.sampai,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-ink leading-tight">
          Riwayat Pemeriksaan
        </h1>
        <p className="text-sm text-ink-2 mt-1">
          Daftar riwayat kunjungan dan hasil pemeriksaan kesehatan Anda.
        </p>
      </div>

      <RiwayatFilterBar
        currentJenis={params.jenis || "SEMUA"}
        currentDari={params.dari}
        currentSampai={params.sampai}
      />

      <RiwayatListView
        items={data.items}
        halaman={data.halaman}
        totalHalaman={data.totalHalaman}
      />
    </div>
  );
}
