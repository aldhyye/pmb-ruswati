import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import {
  MAKS_GAGAL_AKUN,
  MAKS_GAGAL_IP,
  apakahTerkunci,
  hitungStatusKegagalan,
} from "@/lib/auth-throttle";

/**
 * Memeriksa apakah akun atau IP saat ini sedang terkunci.
 */
export async function cekKunciLogin(
  kunciAkun: string,
  kunciIp: string | null,
  sekarang: Date = new Date(),
): Promise<boolean> {
  if (!prisma.loginThrottle?.findMany) {
    return false;
  }

  const daftarKunci = kunciIp ? [kunciAkun, kunciIp] : [kunciAkun];
  const catatan = await prisma.loginThrottle.findMany({
    where: {
      kunci: { in: daftarKunci },
    },
  });

  if (!Array.isArray(catatan)) {
    return false;
  }

  return catatan.some((c) => apakahTerkunci(c, sekarang));
}

/**
 * Mencatat satu kegagalan kredensial secara aman dari kondisi balapan
 * menggunakan transaksi Prisma + kunci advisory terparameter + upsert.
 */
export async function catatKegagalanLogin(
  kunciAkun: string,
  kunciIp: string | null,
  sekarang: Date = new Date(),
): Promise<{ terkunci: boolean }> {
  if (!prisma.$transaction || !prisma.loginThrottle) {
    return { terkunci: false };
  }

  const targetList: Array<{ kunci: string; batas: number }> = [
    { kunci: kunciAkun, batas: MAKS_GAGAL_AKUN },
  ];
  if (kunciIp) {
    targetList.push({ kunci: kunciIp, batas: MAKS_GAGAL_IP });
  }

  return await prisma.$transaction(async (tx) => {
    if (!tx.loginThrottle?.findUnique || !tx.loginThrottle?.upsert) {
      return { terkunci: false };
    }

    let terkunci = false;

    for (const target of targetList) {
      if (tx.$executeRaw) {
        await tx.$executeRaw(
          Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${target.kunci}));`,
        );
      }

      const sebelum = await tx.loginThrottle.findUnique({
        where: { kunci: target.kunci },
      });

      const berikut = hitungStatusKegagalan(sebelum, target.batas, sekarang);

      await tx.loginThrottle.upsert({
        where: { kunci: target.kunci },
        create: {
          kunci: target.kunci,
          gagal: berikut.gagal,
          jendelaMulai: berikut.jendelaMulai,
          terkunciHingga: berikut.terkunciHingga,
        },
        update: {
          gagal: berikut.gagal,
          jendelaMulai: berikut.jendelaMulai,
          terkunciHingga: berikut.terkunciHingga,
        },
      });

      if (apakahTerkunci(berikut, sekarang)) {
        terkunci = true;
      }
    }

    return { terkunci };
  });
}

/**
 * Mereset hitungan percobaan gagal akun saat pengguna berhasil masuk.
 */
export async function resetThrottleAkun(kunciAkun: string): Promise<void> {
  if (!prisma.loginThrottle?.deleteMany) {
    return;
  }

  await prisma.loginThrottle.deleteMany({
    where: { kunci: kunciAkun },
  });
}
