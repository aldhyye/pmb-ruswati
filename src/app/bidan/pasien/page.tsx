import { requireBidan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseSearchRm } from "@/lib/nomor-rm";
import { UKURAN_HALAMAN_BARIS } from "@/lib/paginasi";
import { PatientView } from "./_components/patient-view";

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
  const pageSize = UKURAN_HALAMAN_BARIS;
  const skip = (currentPage - 1) * pageSize;

  // 2. Filter pencarian (mencakup semua pasien, aktif maupun nonaktif, serta pemilik akun keluarga)
  const rmSeqNum = q ? parseSearchRm(q) : null;
  const where = q
    ? rmSeqNum
      ? {
          OR: [
            { rmSeq: rmSeqNum },
            { nama: { contains: q, mode: "insensitive" as const } },
            { namaOrangTua: { contains: q, mode: "insensitive" as const } },
            {
              profile: {
                patients: {
                  some: {
                    nama: { contains: q, mode: "insensitive" as const },
                  },
                },
              },
            },
          ],
        }
      : {
          OR: [
            { nama: { contains: q, mode: "insensitive" as const } },
            { namaOrangTua: { contains: q, mode: "insensitive" as const } },
            {
              profile: {
                patients: {
                  some: {
                    nama: { contains: q, mode: "insensitive" as const },
                  },
                },
              },
            },
          ],
        }
    : {};

  // 3. Eksekusi query (urutan: aktif dulu lalu nonaktif, lalu nama)
  const [totalCount, rawPatients] = await Promise.all([
    prisma.patient.count({ where }),
    prisma.patient.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: [{ aktif: "desc" }, { nama: "asc" }],
      select: {
        id: true,
        rmSeq: true,
        nama: true,
        namaOrangTua: true,
        tanggalLahir: true,
        telepon: true,
        userId: true,
        aktif: true,
        profile: {
          select: {
            patients: {
              select: {
                nama: true,
              },
              orderBy: { createdAt: "asc" },
              take: 1,
            },
          },
        },
      },
    }),
  ]);

  const patients = rawPatients.map((p) => ({
    id: p.id,
    rmSeq: p.rmSeq,
    nama: p.nama,
    namaOrangTua: p.namaOrangTua,
    tanggalLahir: p.tanggalLahir,
    telepon: p.telepon,
    userId: p.userId,
    aktif: p.aktif,
    namaPemilikAkun: p.profile?.patients[0]?.nama ?? null,
  }));

  const totalPages = Math.ceil(totalCount / pageSize);
  const from = totalCount === 0 ? 0 : skip + 1;
  const to = Math.min(skip + pageSize, totalCount);

  return (
    <PatientView
      patients={patients}
      totalCount={totalCount}
      currentPage={currentPage}
      totalPages={totalPages}
      pageSize={pageSize}
      from={from}
      to={to}
      q={q}
    />
  );
}
