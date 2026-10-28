import { notFound } from "next/navigation";
import { requireBidan } from "@/lib/auth";
import { BackLink } from "@/components/navigation/back-link";
import { dapatkanLaporanDefinisi } from "@/lib/laporan/registry";
import {
  type LaporanFilter,
  toClientLaporanDefinisi,
} from "@/lib/laporan/types";
import { LaporanView } from "./_components/laporan-view";

const PAGE_SIZE = 10;

interface LaporanDetailPageProps {
  params: Promise<{ jenis: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ params }: LaporanDetailPageProps) {
  const { jenis } = await params;
  const def = dapatkanLaporanDefinisi(jenis);
  if (!def) return { title: "Laporan Tidak Ditemukan | PMB Ruswati" };
  return {
    title: `${def.judul} | PMB Ruswati`,
    description: def.deskripsi,
  };
}

export default async function LaporanDetailPage({
  params,
  searchParams,
}: LaporanDetailPageProps) {
  await requireBidan();

  const { jenis } = await params;
  const def = dapatkanLaporanDefinisi(jenis);
  if (!def) {
    notFound();
  }

  const resolvedSearchParams = await searchParams;

  const getParam = (key: string): string | undefined => {
    const val = resolvedSearchParams[key];
    return Array.isArray(val) ? val[0] : val;
  };

  const rawPage = parseInt(getParam("page") || "1", 10);
  const page = isNaN(rawPage) || rawPage < 1 ? 1 : rawPage;

  const rawTahun = getParam("tahun") ? parseInt(getParam("tahun")!, 10) : undefined;

  const filter: LaporanFilter = {
    periodeTipe:
      (getParam("periodeTipe") as LaporanFilter["periodeTipe"]) || "bulan",
    bulan: getParam("bulan"),
    tahun: rawTahun,
    dari: getParam("dari"),
    sampai: getParam("sampai"),
    jenisLayanan: getParam("jenisLayanan"),
    kategoriUmur: getParam("kategoriUmur"),
    status: getParam("status"),
    metode: getParam("metode"),
    tipeStok: getParam("tipeStok"),
    q: getParam("q"),
    page,
    limit: PAGE_SIZE,
  };

  const skip = (page - 1) * PAGE_SIZE;
  const dataResult = await def.ambilData(filter, { skip, limit: PAGE_SIZE });

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-5">
      <BackLink fallback="/bidan/laporan" requireKembali={false} />

      <div>
        <span className="text-xs font-semibold uppercase tracking-wider text-teal-700 bg-teal-50 px-2 py-0.5 rounded">
          {def.kategori}
        </span>
        <h1 className="text-xl sm:text-2xl font-semibold text-ink leading-tight mt-1.5">
          {def.judul}
        </h1>
        <p className="text-sm text-ink-2 mt-0.5">{def.deskripsi}</p>
      </div>

      <LaporanView
        laporan={toClientLaporanDefinisi(def)}
        dataResult={dataResult}
        currentFilter={filter}
        currentPage={page}
        pageSize={PAGE_SIZE}
      />
    </div>
  );
}
