import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { hitungPaginasi, UKURAN_HALAMAN_KARTU } from "@/lib/paginasi";

const SELECT_PATIENT_DETAIL = {
  id: true,
  rmSeq: true,
  nama: true,
  tanggalLahir: true,
  jenisKelamin: true,
  alamat: true,
  telepon: true,
  namaOrangTua: true,
  aktif: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
  profile: {
    select: {
      id: true,
      email: true,
      patients: {
        select: {
          id: true,
          nama: true,
          rmSeq: true,
          tanggalLahir: true,
          telepon: true,
          aktif: true,
        },
        orderBy: { createdAt: "asc" as const },
      },
    },
  },
} as const;

const turnDetailPasienMap = new Map<
  string,
  Promise<Awaited<ReturnType<typeof fetchDetailPasien>>>
>();

function fetchDetailPasien(id: string) {
  return prisma.patient.findUnique({
    where: { id },
    select: SELECT_PATIENT_DETAIL,
  });
}

/**
 * Mengambil detail pasien beserta profil keluarga (dibungkus React cache() agar
 * generateMetadata dan DetailPasienPage berbagi satu kueri).
 */
export const getDetailPasienById = cache(async (id: string) => {
  const existing = turnDetailPasienMap.get(id);
  if (existing) return existing;
  const promise = fetchDetailPasien(id).finally(() => {
    turnDetailPasienMap.delete(id);
  });
  turnDetailPasienMap.set(id, promise);
  return promise;
});

/**
 * Kueri riwayat kehamilan pasien dalam satu kueri findMany:
 * Tampilkan semua bila <= 5; bila > 5, paginasi UKURAN_HALAMAN_KARTU per halaman.
 */
export async function getPatientPregnancyHistory(
  patientId: string,
  halaman = 1,
) {
  const allHistories = await prisma.pregnancyHistory.findMany({
    where: { patientId },
    orderBy: { tahun: "asc" },
  });

  const total = allHistories.length;
  const shouldPaginate = total > UKURAN_HALAMAN_KARTU;
  const ukuran = UKURAN_HALAMAN_KARTU;
  const paginasi = hitungPaginasi({ total, halaman, ukuran });

  const histories = shouldPaginate
    ? allHistories.slice(paginasi.skip, paginasi.skip + paginasi.take)
    : allHistories;

  return {
    histories,
    allHistories,
    total,
    paginasi,
    shouldPaginate,
  };
}
