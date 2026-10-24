import Link from "next/link";
import { requireBidan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseSearchRm } from "@/lib/nomor-rm";
import { UKURAN_HALAMAN } from "@/lib/paginasi";
import { SearchField } from "@/components/ui/SearchField";
import { EmptyState } from "@/components/ui/EmptyState";
import { UserPlus, Users, SearchX } from "lucide-react";
import { PatientTableDesktop } from "./_components/patient-table-desktop";
import { PatientListMobile } from "./_components/patient-list-mobile";
import { PatientPagination } from "./_components/patient-pagination";

export const metadata = { title: "Data Pasien" };

interface PasienPageProps {
  searchParams: Promise<{ q?: string; page?: string }>;
}

export default async function PasienListPage({
  searchParams,
}: PasienPageProps) {
  // 1. Keamanan: wajib Bidan
  await requireBidan();

  const resolvedParams = await searchParams;
  const q = (resolvedParams.q ?? "").trim();
  const currentPage = Math.max(1, parseInt(resolvedParams.page ?? "1", 10) || 1);
  const pageSize = UKURAN_HALAMAN;
  const skip = (currentPage - 1) * pageSize;

  // 2. Filter pencarian
  const rmSeqNum = q ? parseSearchRm(q) : null;
  const where = q
    ? {
        aktif: true,
        ...(rmSeqNum
          ? {
              OR: [
                { rmSeq: rmSeqNum },
                { nama: { contains: q, mode: "insensitive" as const } },
                { namaOrangTua: { contains: q, mode: "insensitive" as const } },
              ],
            }
          : {
              OR: [
                { nama: { contains: q, mode: "insensitive" as const } },
                { namaOrangTua: { contains: q, mode: "insensitive" as const } },
              ],
            }),
      }
    : { aktif: true };

  // 3. Eksekusi query
  const [totalCount, patients] = await Promise.all([
    prisma.patient.count({ where }),
    prisma.patient.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        rmSeq: true,
        nama: true,
        namaOrangTua: true,
        tanggalLahir: true,
        telepon: true,
        userId: true,
      },
    }),
  ]);

  const totalPages = Math.ceil(totalCount / pageSize);
  const from = totalCount === 0 ? 0 : skip + 1;
  const to = Math.min(skip + pageSize, totalCount);

  // Helper build URL pagination
  const getPageUrl = (targetPage: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (targetPage > 1) params.set("page", String(targetPage));
    const qs = params.toString();
    return qs ? `/bidan/pasien?${qs}` : "/bidan/pasien";
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      {/* Header Halaman & Aksi Utama */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-ink leading-tight">
            Data Pasien
          </h1>
          <p className="text-sm text-ink-2 mt-0.5">
            Daftar seluruh pasien aktif Praktik Mandiri Bidan Ruswati
          </p>
        </div>

        <div>
          <Link
            id="tambah-pasien-btn"
            href="/bidan/pasien/baru"
            className="inline-flex items-center justify-center gap-2 min-h-12 px-5 text-sm font-semibold rounded-md bg-teal-700 text-white hover:bg-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 focus-visible:ring-offset-2 w-full sm:w-auto shadow-none"
          >
            <UserPlus size={18} aria-hidden />
            <span>Tambah pasien</span>
          </Link>
        </div>
      </div>

      {/* SearchField Besar */}
      <div className="w-full">
        <SearchField defaultValue={q} />
      </div>

      {/* Konten Daftar Pasien */}
      {patients.length === 0 ? (
        q ? (
          /* Hasil Cari Kosong */
          <EmptyState
            icon={<SearchX size={28} />}
            title={`Tidak ada pasien bernama '${q}'`}
            description="Periksa kembali ejaan nama atau nomor rekam medis yang Anda masukkan, atau daftarkan sebagai pasien baru."
            action={
              <Link
                href={`/bidan/pasien/baru?nama=${encodeURIComponent(q)}`}
                className="inline-flex items-center gap-2 min-h-12 px-5 text-sm font-medium rounded-md bg-teal-700 text-white hover:bg-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
              >
                <UserPlus size={16} aria-hidden />
                <span>Tambah sebagai pasien baru</span>
              </Link>
            }
          />
        ) : (
          /* Belum Ada Pasien Sama Sekali */
          <EmptyState
            icon={<Users size={28} />}
            title="Belum ada pasien"
            description="Belum ada pasien. Tambah pasien pertama untuk mulai mencatat."
            action={
              <Link
                href="/bidan/pasien/baru"
                className="inline-flex items-center gap-2 min-h-12 px-5 text-sm font-medium rounded-md bg-teal-700 text-white hover:bg-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
              >
                <UserPlus size={16} aria-hidden />
                <span>Tambah pasien</span>
              </Link>
            }
          />
        )
      ) : (
        <div className="space-y-4">
          <PatientTableDesktop patients={patients} />
          <PatientListMobile patients={patients} />
          <PatientPagination
            from={from}
            to={to}
            totalCount={totalCount}
            currentPage={currentPage}
            totalPages={totalPages}
            getPageUrl={getPageUrl}
          />
        </div>
      )}
    </div>
  );
}
