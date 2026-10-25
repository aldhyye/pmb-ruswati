import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import type { KategoriUmur } from "@/lib/kategori-umur";
import type { JenisKunjungan } from "@/generated/prisma/client";
import { parseSearchRm } from "@/lib/nomor-rm";

export interface QueryKunjunganWithAgeParams {
  kategori: KategoriUmur;
  startDate?: Date;
  endDate?: Date;
  jenis?: JenisKunjungan | null;
  q?: string;
  skip: number;
  take: number;
}

export interface RawKunjunganResult {
  ids: string[];
  totalCount: number;
}

/**
 * Pemetan switch kategori umur ke potongan SQL statis terparameter.
 * Menggunakan perbandingan tanggal riil dengan interval tahun kalender PostgreSQL.
 */
export function getSqlKondisiUmur(kategori: KategoriUmur): Prisma.Sql {
  switch (kategori) {
    case "balita":
      return Prisma.sql`m.tanggal < (p."tanggalLahir" + interval '5 years')`;
    case "anak":
      return Prisma.sql`(m.tanggal >= (p."tanggalLahir" + interval '5 years') AND m.tanggal < (p."tanggalLahir" + interval '12 years'))`;
    case "remaja":
      return Prisma.sql`(m.tanggal >= (p."tanggalLahir" + interval '12 years') AND m.tanggal < (p."tanggalLahir" + interval '18 years'))`;
    case "dewasa":
      return Prisma.sql`(m.tanggal >= (p."tanggalLahir" + interval '18 years') AND m.tanggal < (p."tanggalLahir" + interval '60 years'))`;
    case "lansia":
      return Prisma.sql`m.tanggal >= (p."tanggalLahir" + interval '60 years')`;
  }
}

/**
 * Eksekusi satu kueri $queryRaw terparameter untuk memfilter register kunjungan
 * berdasarkan perbandingan tanggal lahir pasien dan tanggal kunjungan,
 * sekaligus mengembalikan ID halaman saat ini dan total baris secara akurat.
 */
export async function getKunjunganIdsWithAgeFilter(
  params: QueryKunjunganWithAgeParams,
): Promise<RawKunjunganResult> {
  const conditions: Prisma.Sql[] = [];

  // 1. Kondisi umur via switch potongan SQL tetap
  conditions.push(getSqlKondisiUmur(params.kategori));

  // 2. Filter periode tanggal
  if (params.startDate) {
    conditions.push(Prisma.sql`m.tanggal >= ${params.startDate}`);
  }
  if (params.endDate) {
    conditions.push(Prisma.sql`m.tanggal <= ${params.endDate}`);
  }

  // 3. Filter jenis kunjungan
  if (params.jenis) {
    conditions.push(Prisma.sql`m.jenis = ${params.jenis}::"JenisKunjungan"`);
  }

  // 4. Filter pencarian teks nama atau nomor RM
  if (params.q) {
    const searchRm = parseSearchRm(params.q);
    if (searchRm !== null) {
      conditions.push(
        Prisma.sql`(p.nama ILIKE ${`%${params.q}%`} OR p."rmSeq" = ${searchRm})`,
      );
    } else {
      conditions.push(Prisma.sql`p.nama ILIKE ${`%${params.q}%`}`);
    }
  }

  const whereClause = Prisma.join(conditions, " AND ");

  const rows = await prisma.$queryRaw<
    Array<{ id: string | null; total_count: number | bigint }>
  >`
    WITH filtered AS (
      SELECT m.id, m.tanggal, m."createdAt"
      FROM medical_records m
      JOIN patients p ON m."patientId" = p.id
      WHERE ${whereClause}
    ),
    total AS (
      SELECT COUNT(*)::int AS count FROM filtered
    )
    SELECT 
      f.id,
      t.count AS total_count
    FROM total t
    LEFT JOIN (
      SELECT id, tanggal, "createdAt"
      FROM filtered
      ORDER BY tanggal DESC, "createdAt" DESC
      OFFSET ${params.skip} LIMIT ${params.take}
    ) f ON true;
  `;

  const totalCount = rows.length > 0 ? Number(rows[0].total_count) : 0;
  const ids = rows
    .map((r) => r.id)
    .filter((id): id is string => Boolean(id));

  return { ids, totalCount };
}
