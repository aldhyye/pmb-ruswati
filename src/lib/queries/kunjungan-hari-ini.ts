import { prisma } from "@/lib/prisma";
import { rentangTanggalMurni, getTodayJakartaYmd } from "@/lib/periode";
import { buatRingkasanKunjungan } from "@/lib/kunjungan-summary";

/**
 * Ambil daftar kunjungan hari ini untuk beranda bidan (maksimal limit baris).
 */
export async function getKunjunganHariIni(limit = 5) {
  const todayYmd = getTodayJakartaYmd();
  const where = {
    tanggal: rentangTanggalMurni(todayYmd, todayYmd),
  };

  const [totalHariIni, records] = await Promise.all([
    prisma.medicalRecord.count({ where }),
    prisma.medicalRecord.findMany({
      where,
      take: limit,
      orderBy: [{ createdAt: "desc" }],
      select: {
        id: true,
        patientId: true,
        tanggal: true,
        createdAt: true,
        jenis: true,
        keluhan: true,
        tindakan: true,
        patient: {
          select: {
            id: true,
            nama: true,
            rmSeq: true,
          },
        },
        anc: {
          select: {
            usiaKehamilanMinggu: true,
            sistolik: true,
            diastolik: true,
          },
        },
        imunisasi: {
          select: {
            doses: {
              select: {
                jenisVaksin: true,
                dosisKe: true,
              },
            },
          },
        },
        kb: {
          select: {
            metode: true,
            statusAkseptor: true,
          },
        },
        umum: {
          select: {
            diagnosis: true,
          },
        },
      },
    }),
  ]);

  return {
    totalHariIni,
    items: records.map((r) => ({
      id: r.id,
      patientId: r.patientId,
      tanggal: r.tanggal,
      createdAt: r.createdAt,
      jenis: r.jenis,
      ringkasan: buatRingkasanKunjungan(r),
      patient: r.patient,
    })),
  };
}
