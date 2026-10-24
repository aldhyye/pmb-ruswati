import { requireBidan } from "@/lib/auth";
import { getGlobalPergerakanStok } from "@/lib/queries/pergerakan-stok";
import { PergerakanView } from "./_components/pergerakan-view";

export const metadata = {
  title: "Riwayat Pergerakan Stok | PMB Ruswati",
};

interface PergerakanPageProps {
  searchParams: Promise<{
    hal?: string;
    ukuran?: string;
    dari?: string;
    sampai?: string;
    q?: string;
    tipe?: string;
    alasan?: string;
  }>;
}

export default async function PergerakanPage({ searchParams }: PergerakanPageProps) {
  // 1. Keamanan: wajib peran BIDAN
  await requireBidan();

  const params = await searchParams;

  const data = await getGlobalPergerakanStok({
    halaman: params.hal,
    ukuran: params.ukuran,
    dari: params.dari,
    sampai: params.sampai,
    q: params.q,
    tipe: params.tipe,
    alasan: params.alasan,
  });

  return <PergerakanView data={data} />;
}
