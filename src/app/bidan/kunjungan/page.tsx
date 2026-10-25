import { requireBidan } from "@/lib/auth";
import { getRegisterKunjungan } from "@/lib/queries/kunjungan";
import { KunjunganView } from "./_components/kunjungan-view";

export const metadata = {
  title: "Register Kunjungan | PMB Ruswati",
};

interface KunjunganPageProps {
  searchParams: Promise<{
    hal?: string;
    ukuran?: string;
    dari?: string;
    sampai?: string;
    jenis?: string;
    usia?: string;
    q?: string;
  }>;
}

export default async function KunjunganPage({ searchParams }: KunjunganPageProps) {
  await requireBidan();
  const params = await searchParams;

  const data = await getRegisterKunjungan({
    halaman: params.hal,
    ukuran: params.ukuran,
    dari: params.dari,
    sampai: params.sampai,
    jenis: params.jenis,
    usia: params.usia,
    q: params.q,
  });

  return <KunjunganView data={data} />;
}
