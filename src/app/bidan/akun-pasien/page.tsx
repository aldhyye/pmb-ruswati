import { requireBidan } from "@/lib/auth";
import { getAkunBelumTertaut } from "@/lib/queries/akun-pasien";
import { AkunPasienView } from "./_components/akun-pasien-view";

export const metadata = {
  title: "Akun Belum Tertaut",
};

interface PageProps {
  searchParams: Promise<{
    page?: string;
  }>;
}

export default async function AkunPasienPage({ searchParams }: PageProps) {
  await requireBidan();

  const { page: rawPage } = await searchParams;
  const page = parseInt(rawPage || "1", 10) || 1;

  const data = await getAkunBelumTertaut({
    page,
    limit: 10,
  });

  return <AkunPasienView data={data} />;
}
