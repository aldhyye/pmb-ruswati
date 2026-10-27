import { requireBidan } from "@/lib/auth";
import {
  getMedicinesList,
  type ObatFilterType,
  type ObatStatusFilter,
} from "@/lib/queries/obat";
import { UKURAN_HALAMAN_BARIS } from "@/lib/paginasi";
import { ObatView } from "./_components/obat-view";

export const metadata = {
  title: "Inventaris Obat",
  description: "Manajemen persediaan obat dan tanggal kedaluwarsa PMB Ruswati",
};

interface ObatPageProps {
  searchParams: Promise<{
    q?: string;
    status?: string;
    filter?: string;
    page?: string;
  }>;
}

export default async function ObatPage({ searchParams }: ObatPageProps) {
  // 1. Keamanan: wajib peran BIDAN di baris pertama
  await requireBidan();

  const resolvedParams = await searchParams;
  const q = (resolvedParams.q ?? "").trim();
  const filter = (resolvedParams.filter as ObatFilterType) ?? "semua";
  const rawStatus = resolvedParams.status;
  const status: ObatStatusFilter =
    rawStatus === "nonaktif" || rawStatus === "semua" ? rawStatus : "aktif";
  const page = Math.max(1, parseInt(resolvedParams.page ?? "1", 10) || 1);

  const data = await getMedicinesList({
    q,
    filter,
    status,
    page,
    perPage: UKURAN_HALAMAN_BARIS,
  });

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
      <ObatView
        items={data.items}
        total={data.total}
        page={data.page}
        perPage={data.perPage}
        totalPages={data.totalPages}
        q={q}
        status={status}
        filter={filter}
      />
    </div>
  );
}
