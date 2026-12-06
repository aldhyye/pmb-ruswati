import { Prisma, type JenisKunjungan } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import {
  parsePureUtcDate,
  formatUtcToYmd,
  getTodayJakartaYmd,
} from "@/lib/pregnancy";
import {
  bisaBooking,
  transisiStatus,
  PESAN_KUOTA_KONFIRMASI_PENUH,
  type StatusBooking,
  type PeranUser,
} from "@/lib/booking/aturan";
import { bolehAnc, bolehImunisasi, bolehKb } from "@/lib/kelayakan";
import { tutupJanjiLampau } from "./booking-penutupan";
import type {
  BookingInput,
  KetersediaanTanggalResult,
} from "@/lib/booking/types";

export type { BookingInput, KetersediaanTanggalResult };
export {
  tandaiJanjiSelesaiOtomatis,
  tutupJanjiLampau,
  formatDateToJakartaYmd,
  ALASAN_TIDAK_HADIR_OTOMATIS,
  ALASAN_TIDAK_DIPROSES_OTOMATIS,
  type TutupJanjiLampauResult,
} from "./booking-penutupan";

/**
 * Membuat janji temu baru dalam satu transaksi database dengan pg_advisory_xact_lock.
 * Mengembalikan data janji yang dibuat beserta flag daftarTunggu.
 */
export async function buatBooking(
  patientId: string,
  jenis: JenisKunjungan,
  tanggal: string | Date,
  keluhan?: string | null,
) {
  const dTanggal = parsePureUtcDate(tanggal);
  const ymd = formatUtcToYmd(dTanggal);
  const dateInt = parseInt(ymd.replace(/-/g, ""), 10);

  if (keluhan && keluhan.trim().length > 200) {
    throw new Error("Keluhan maksimal 200 karakter.");
  }

  // Tutup janji lampau secara idempotent sebelum memproses permintaan baru
  await tutupJanjiLampau();

  return await prisma.$transaction(async (tx) => {
    // 0. Ambil data pasien dan validasi kelayakan jenis kunjungan pada hari booking
    const patient = await tx.patient.findUnique({
      where: { id: patientId },
      select: { id: true, jenisKelamin: true, tanggalLahir: true },
    });

    if (!patient) {
      throw new Error("Data pasien tidak ditemukan.");
    }

    if (jenis === "ANC") {
      if (!bolehAnc(patient, ymd)) {
        throw new Error("Pasien tidak memenuhi kriteria untuk pelayanan ANC.");
      }
    } else if (jenis === "KB") {
      if (!bolehKb(patient, ymd)) {
        throw new Error("Pasien tidak memenuhi kriteria untuk pelayanan KB.");
      }
    } else if (jenis === "IMUNISASI") {
      if (!bolehImunisasi(patient, ymd)) {
        throw new Error("Pasien tidak memenuhi kriteria untuk pelayanan Imunisasi.");
      }
    } else if (jenis === "UMUM") {
      // UMUM berlaku untuk semua pasien
    } else {
      throw new Error("Jenis kunjungan tidak valid.");
    }

    // 1. Kunci advisory terparameter untuk mencegah race condition kuota pada tanggal yang sama
    await tx.$executeRaw(Prisma.sql`SELECT pg_advisory_xact_lock(${dateInt});`);

    // 2. Ambil pengaturan klinik dan cek tanggal tutup
    const setting = (await tx.clinicSetting.findFirst({ where: { id: 1 } })) || {
      kuotaHarian: 10,
      hariBuka: "1,2,3,4,5,6",
      maksHariBooking: 14,
    };
    const closure = tx.clinicClosure?.findUnique
      ? await tx.clinicClosure.findUnique({
          where: { tanggal: dTanggal },
        })
      : null;

    // 3. Hitung kursi pasti (DIKONFIRMASI + SELESAI) dan permintaan masuk (MENUNGGU)
    const [terkonfirmasi, menunggu] = await Promise.all([
      tx.appointment.count({
        where: {
          tanggal: dTanggal,
          status: { in: ["DIKONFIRMASI", "SELESAI"] },
        },
      }),
      tx.appointment.count({
        where: {
          tanggal: dTanggal,
          status: "MENUNGGU",
        },
      }),
    ]);

    // 4. Validasi aturan booking dengan kuota pasti & daftar tunggu
    const todayJakarta = getTodayJakartaYmd();
    const cekBisa = bisaBooking({
      tanggal: dTanggal,
      hariIni: todayJakarta,
      hariBuka: setting.hariBuka,
      maksHari: setting.maksHariBooking,
      tutup: Boolean(closure),
      terkonfirmasi,
      menunggu,
      kuota: setting.kuotaHarian,
    });

    if (!cekBisa.ok) {
      throw new Error(cekBisa.pesan);
    }

    // 5. Batasi satu janji aktif per pasien per tanggal
    const existingOnDate = await tx.appointment.findFirst({
      where: {
        patientId,
        tanggal: dTanggal,
        status: { in: ["MENUNGGU", "DIKONFIRMASI"] },
      },
    });

    if (existingOnDate) {
      throw new Error("Pasien sudah memiliki janji temu aktif pada tanggal ini.");
    }

    // 6. Batasi maksimal 3 janji aktif mendatang per pasien
    const dToday = parsePureUtcDate(todayJakarta);
    const activeCount = await tx.appointment.count({
      where: {
        patientId,
        tanggal: { gte: dToday },
        status: { in: ["MENUNGGU", "DIKONFIRMASI"] },
      },
    });

    if (activeCount >= 3) {
      throw new Error(
        "Pasien sudah memiliki batas maksimal 3 janji temu aktif mendatang.",
      );
    }

    // 7. Buat Appointment berstatus MENUNGGU
    const created = await tx.appointment.create({
      data: {
        patientId,
        jenis,
        tanggal: dTanggal,
        keluhan: keluhan?.trim() || null,
        status: "MENUNGGU",
      },
      include: {
        patient: {
          select: {
            id: true,
            nama: true,
            rmSeq: true,
          },
        },
      },
    });

    return {
      ...created,
      daftarTunggu: cekBisa.daftarTunggu,
    };
  });
}

/**
 * Mengubah status janji temu sesuai peran dan aturan transisi status.
 * Konfirmasi ke DIKONFIRMASI dijalankan dalam transaksi dengan pg_advisory_xact_lock
 * per tanggal dan menolak bila kursi pasti (DIKONFIRMASI + SELESAI) >= kuotaHarian.
 */
export async function ubahStatusBooking(
  id: string,
  ke: StatusBooking,
  peran: PeranUser,
  alasan?: string | null,
) {
  if (ke === "DIKONFIRMASI") {
    return await prisma.$transaction(async (tx) => {
      const initialAppt = await tx.appointment.findUnique({ where: { id } });
      if (!initialAppt) {
        throw new Error("Janji temu tidak ditemukan.");
      }

      const ymd = formatUtcToYmd(initialAppt.tanggal);
      const dateInt = parseInt(ymd.replace(/-/g, ""), 10);
      await tx.$executeRaw(Prisma.sql`SELECT pg_advisory_xact_lock(${dateInt});`);

      // Baca ulang di dalam kunci advisory agar serial terhadap konfirmasi serentak
      const appt = await tx.appointment.findUnique({ where: { id } });
      if (!appt) {
        throw new Error("Janji temu tidak ditemukan.");
      }

      const cekTransisi = transisiStatus(appt.status as StatusBooking, ke, peran, {
        tanggal: appt.tanggal,
        hariIni: getTodayJakartaYmd(),
      });
      if (!cekTransisi.ok) {
        throw new Error(cekTransisi.pesan);
      }

      const setting = (await tx.clinicSetting.findFirst({ where: { id: 1 } })) || {
        kuotaHarian: 10,
      };
      const kursiPasti = await tx.appointment.count({
        where: {
          tanggal: appt.tanggal,
          status: { in: ["DIKONFIRMASI", "SELESAI"] },
        },
      });

      if (kursiPasti >= setting.kuotaHarian) {
        throw new Error(PESAN_KUOTA_KONFIRMASI_PENUH);
      }

      return await tx.appointment.update({
        where: { id },
        data: {
          status: ke,
          alasanTolak: null,
        },
        include: {
          patient: {
            select: {
              id: true,
              nama: true,
              rmSeq: true,
            },
          },
        },
      });
    });
  }

  const appt = await prisma.appointment.findUnique({
    where: { id },
  });

  if (!appt) {
    throw new Error("Janji temu tidak ditemukan.");
  }

  const cekTransisi = transisiStatus(appt.status as StatusBooking, ke, peran, {
    tanggal: appt.tanggal,
    hariIni: getTodayJakartaYmd(),
  });

  if (!cekTransisi.ok) {
    throw new Error(cekTransisi.pesan);
  }

  const needsAlasan = ke === "DITOLAK" || (ke === "BATAL" && peran === "BIDAN");
  if (needsAlasan) {
    const trimmed = alasan?.trim() || "";
    if (trimmed.length < 3 || trimmed.length > 200) {
      throw new Error(
        "Alasan wajib diisi (minimal 3 karakter, maksimal 200 karakter).",
      );
    }
  }

  return await prisma.appointment.update({
    where: { id },
    data: {
      status: ke,
      alasanTolak: alasan?.trim() || null,
    },
    include: {
      patient: {
        select: {
          id: true,
          nama: true,
          rmSeq: true,
        },
      },
    },
  });
}

export { ketersediaanTanggal } from "./booking-ketersediaan";
