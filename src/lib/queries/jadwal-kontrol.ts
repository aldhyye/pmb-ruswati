import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import {
  parsePureUtcDate,
  formatUtcToYmd,
  getTodayJakartaYmd,
} from "@/lib/pregnancy";

export interface KontrolTerjadwalItem {
  recordId: string;
  patientId: string;
  patientNama: string;
  patientRmSeq: number;
  patientTelepon: string | null;
  jenis: "KB" | "IMUNISASI";
  tanggalKontrol: Date;
}

export interface KontrolTerjadwalResult {
  items: KontrolTerjadwalItem[];
  total: number;
  page: number;
  totalPages: number;
}

/**
 * Mengambil daftar kontrol terjadwal (KB & Imunisasi) dalam rentang tanggal.
 * Hanya catatan TERBARU per pasien per jenis yang dihitung.
 */
export async function getKontrolTerjadwal(options?: {
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}): Promise<KontrolTerjadwalResult> {
  const page = Math.max(1, options?.page || 1);
  const limit = Math.max(1, options?.limit || 10);
  const offset = (page - 1) * limit;

  const todayStr = getTodayJakartaYmd();
  const dStart = parsePureUtcDate(options?.startDate || todayStr);

  const defaultEnd = new Date(dStart.getTime() + 7 * 24 * 60 * 60 * 1000);
  const dEnd = parsePureUtcDate(options?.endDate || formatUtcToYmd(defaultEnd));

  const countQuery = Prisma.sql`
    WITH latest_records AS (
      SELECT DISTINCT ON (mr."patientId", mr."jenis")
        mr."id" AS "recordId",
        mr."patientId",
        mr."jenis",
        kb."tanggalKembali" AS "tanggalKembaliKb",
        im."tanggalBerikutnya" AS "tanggalBerikutnyaImunisasi"
      FROM "medical_records" mr
      LEFT JOIN "kb_records" kb ON kb."recordId" = mr."id"
      LEFT JOIN "immunization_records" im ON im."recordId" = mr."id"
      WHERE mr."jenis" IN ('KB', 'IMUNISASI')
      ORDER BY mr."patientId", mr."jenis", mr."tanggal" DESC, mr."createdAt" DESC
    )
    SELECT COUNT(*)::int AS "total"
    FROM latest_records lr
    JOIN "patients" p ON p."id" = lr."patientId"
    WHERE p."aktif" = true
      AND (
        (lr."jenis" = 'KB' AND lr."tanggalKembaliKb" >= ${dStart} AND lr."tanggalKembaliKb" <= ${dEnd})
        OR
        (lr."jenis" = 'IMUNISASI' AND lr."tanggalBerikutnyaImunisasi" >= ${dStart} AND lr."tanggalBerikutnyaImunisasi" <= ${dEnd})
      );
  `;

  const dataQuery = Prisma.sql`
    WITH latest_records AS (
      SELECT DISTINCT ON (mr."patientId", mr."jenis")
        mr."id" AS "recordId",
        mr."patientId",
        mr."jenis",
        kb."tanggalKembali" AS "tanggalKembaliKb",
        im."tanggalBerikutnya" AS "tanggalBerikutnyaImunisasi"
      FROM "medical_records" mr
      LEFT JOIN "kb_records" kb ON kb."recordId" = mr."id"
      LEFT JOIN "immunization_records" im ON im."recordId" = mr."id"
      WHERE mr."jenis" IN ('KB', 'IMUNISASI')
      ORDER BY mr."patientId", mr."jenis", mr."tanggal" DESC, mr."createdAt" DESC
    )
    SELECT 
      lr."recordId",
      lr."patientId",
      p."nama" AS "patientNama",
      p."rmSeq" AS "patientRmSeq",
      p."telepon" AS "patientTelepon",
      lr."jenis",
      COALESCE(lr."tanggalKembaliKb", lr."tanggalBerikutnyaImunisasi") AS "tanggalKontrol"
    FROM latest_records lr
    JOIN "patients" p ON p."id" = lr."patientId"
    WHERE p."aktif" = true
      AND (
        (lr."jenis" = 'KB' AND lr."tanggalKembaliKb" >= ${dStart} AND lr."tanggalKembaliKb" <= ${dEnd})
        OR
        (lr."jenis" = 'IMUNISASI' AND lr."tanggalBerikutnyaImunisasi" >= ${dStart} AND lr."tanggalBerikutnyaImunisasi" <= ${dEnd})
      )
    ORDER BY "tanggalKontrol" ASC, p."nama" ASC
    LIMIT ${limit} OFFSET ${offset};
  `;

  const [countRes, dataRes] = await Promise.all([
    prisma.$queryRaw<[{ total: number }]>(countQuery),
    prisma.$queryRaw<KontrolTerjadwalItem[]>(dataQuery),
  ]);

  const total = Number(countRes[0]?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    items: dataRes,
    total,
    page,
    totalPages,
  };
}
