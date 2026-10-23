import Link from "next/link";
import { requireBidan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatRm, formatUmur, parseRmQuery } from "@/lib/format";
import { SearchField } from "@/components/ui/SearchField";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  UserPlus,
  Users,
  SearchX,
  UserCheck,
  UserX,
  ChevronRight,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";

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
  const pageSize = 20;
  const skip = (currentPage - 1) * pageSize;

  // 2. Filter pencarian
  const rmSeqNum = q ? parseRmQuery(q) : null;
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
          {/* Tampilan Desktop (Tabel) */}
          <div className="hidden lg:block bg-card border border-line rounded-lg overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-line bg-sunken text-xs font-semibold uppercase text-ink-2 tracking-wider">
                  <th scope="col" className="px-4 py-3.5">
                    No. RM
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Nama
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Umur
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Telepon
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Akun
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-right">
                    <span className="sr-only">Aksi</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-sm text-ink">
                {patients.map((p) => (
                  <tr
                    key={p.id}
                    className="hover:bg-sunken/50 transition-colors group"
                  >
                    <td className="px-4 py-3.5 font-semibold text-teal-700 tabular-nums">
                      {formatRm(p.rmSeq)}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-ink">
                      <Link
                        href={`/bidan/pasien/${p.id}`}
                        className="hover:underline hover:text-teal-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded-sm"
                      >
                        {p.nama}
                      </Link>
                      {p.namaOrangTua && (
                        <p className="text-xs text-ink-2 font-normal mt-0.5">
                          Ortu/wali: {p.namaOrangTua}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-ink-2">
                      {formatUmur(p.tanggalLahir)}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-ink-2">
                      {p.telepon || "—"}
                    </td>
                    <td className="px-4 py-3.5">
                      {p.userId ? (
                        <Badge
                          variant="success"
                          icon={<UserCheck size={12} />}
                        >
                          Tertaut
                        </Badge>
                      ) : (
                        <Badge
                          variant="neutral"
                          icon={<UserX size={12} />}
                        >
                          Tanpa akun
                        </Badge>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Link
                        href={`/bidan/pasien/${p.id}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded p-1"
                      >
                        <span>Lihat detail</span>
                        <ChevronRight size={14} aria-hidden />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Tampilan Mobile (Daftar Baris 56px) */}
          <div className="lg:hidden bg-card border border-line rounded-lg divide-y divide-line overflow-hidden">
            {patients.map((p) => (
              <Link
                key={p.id}
                href={`/bidan/pasien/${p.id}`}
                className="min-h-14 flex items-center justify-between px-4 py-3 hover:bg-sunken active:bg-sunken transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
              >
                <div className="min-w-0 pr-3">
                  <p className="text-sm font-semibold text-ink truncate">
                    {p.nama}
                  </p>
                  <p className="text-xs text-ink-2 tabular-nums mt-0.5">
                    <span className="font-medium text-teal-700">
                      {formatRm(p.rmSeq)}
                    </span>{" "}
                    • {formatUmur(p.tanggalLahir)}
                    {p.namaOrangTua ? ` • Ortu: ${p.namaOrangTua}` : ""}
                  </p>
                </div>
                <div className="shrink-0 flex items-center gap-2">
                  {p.userId ? (
                    <Badge variant="success" icon={<UserCheck size={12} />}>
                      Tertaut
                    </Badge>
                  ) : (
                    <Badge variant="neutral" icon={<UserX size={12} />}>
                      Tanpa akun
                    </Badge>
                  )}
                  <ChevronRight size={18} className="text-ink-2" aria-hidden />
                </div>
              </Link>
            ))}
          </div>

          {/* Navigasi Paginasi */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 text-xs sm:text-sm text-ink-2">
            <p className="tabular-nums">
              Menampilkan <span className="font-semibold text-ink">{from}</span>–
              <span className="font-semibold text-ink">{to}</span> dari{" "}
              <span className="font-semibold text-ink">{totalCount}</span> pasien
            </p>

            {totalPages > 1 && (
              <nav aria-label="Paginasi pasien" className="flex items-center gap-2">
                {currentPage > 1 ? (
                  <Link
                    href={getPageUrl(currentPage - 1)}
                    className="inline-flex items-center gap-1 px-3 min-h-12 rounded-md border border-line bg-card text-ink hover:bg-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                  >
                    <ArrowLeft size={16} aria-hidden />
                    <span>Sebelumnya</span>
                  </Link>
                ) : (
                  <span
                    aria-disabled="true"
                    className="inline-flex items-center gap-1 px-3 min-h-12 rounded-md border border-line bg-sunken text-ink-2/50 cursor-not-allowed"
                  >
                    <ArrowLeft size={16} aria-hidden />
                    <span>Sebelumnya</span>
                  </span>
                )}

                <span className="px-2 tabular-nums font-medium text-ink">
                  Halaman {currentPage} dari {totalPages}
                </span>

                {currentPage < totalPages ? (
                  <Link
                    href={getPageUrl(currentPage + 1)}
                    className="inline-flex items-center gap-1 px-3 min-h-12 rounded-md border border-line bg-card text-ink hover:bg-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                  >
                    <span>Berikutnya</span>
                    <ArrowRight size={16} aria-hidden />
                  </Link>
                ) : (
                  <span
                    aria-disabled="true"
                    className="inline-flex items-center gap-1 px-3 min-h-12 rounded-md border border-line bg-sunken text-ink-2/50 cursor-not-allowed"
                  >
                    <span>Berikutnya</span>
                    <ArrowRight size={16} aria-hidden />
                  </span>
                )}
              </nav>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
