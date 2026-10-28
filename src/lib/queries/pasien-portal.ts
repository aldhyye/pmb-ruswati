import { prisma } from "@/lib/prisma";
import {
  parsePureUtcDate,
  getTodayJakartaYmd,
  hitungUsiaKehamilan,
  formatStatusKehamilan,
} from "@/lib/pregnancy";
import type { StatusBooking } from "@/lib/booking/aturan";
import type { JenisKunjungan } from "@/generated/prisma/client";

export interface JanjiBerikutnyaData {
  id: string;
  tanggal: Date;
  status: StatusBooking;
  keluhan: string | null;
}

export interface JadwalKontrolData {
  kb?: {
    metode: string;
    tanggalKembali: Date;
  } | null;
  imunisasi?: {
    jenisVaksin: string | null;
    tanggalBerikutnya: Date;
  } | null;
  kehamilan?: {
    statusTeks: string;
    hpl: Date;
  } | null;
}

export interface RiwayatSingkatItem {
  id: string;
  tanggal: Date;
  jenis: JenisKunjungan;
  ringkasan: string;
}

export interface BerandaPasienData {
  janjiBerikutnya: JanjiBerikutnyaData | null;
  jadwalKontrol: JadwalKontrolData;
  riwayatTerakhir: RiwayatSingkatItem[];
}

export async function getBerandaPasienData(
  patientId: string,
): Promise<BerandaPasienData> {
  const todayJakarta = getTodayJakartaYmd();
  const dToday = parsePureUtcDate(todayJakarta);

  // Jalankan kelima kueri independen secara paralel dalam satu Promise.all
  const [janji, kbRecord, imunisasiRecord, latestAnc, records] =
    await Promise.all([
      prisma.appointment.findFirst({
        where: {
          patientId,
          tanggal: { gte: dToday },
          status: { in: ["MENUNGGU", "DIKONFIRMASI"] },
        },
        orderBy: { tanggal: "asc" },
        select: {
          id: true,
          tanggal: true,
          status: true,
          keluhan: true,
        },
      }),
      prisma.kbRecord.findFirst({
        where: {
          record: { patientId },
          tanggalKembali: { gte: dToday },
        },
        orderBy: { tanggalKembali: "asc" },
        select: {
          metode: true,
          tanggalKembali: true,
        },
      }),
      prisma.immunizationRecord.findFirst({
        where: {
          record: { patientId },
          tanggalBerikutnya: { gte: dToday },
        },
        orderBy: { tanggalBerikutnya: "asc" },
        select: {
          jenisVaksin: true,
          tanggalBerikutnya: true,
        },
      }),
      prisma.ancRecord.findFirst({
        where: { record: { patientId } },
        orderBy: { record: { tanggal: "desc" } },
        select: {
          hpht: true,
          hpl: true,
        },
      }),
      prisma.medicalRecord.findMany({
        where: { patientId },
        orderBy: { tanggal: "desc" },
        take: 3,
        select: {
          id: true,
          tanggal: true,
          jenis: true,
          tindakan: true,
          anc: { select: { usiaKehamilanMinggu: true } },
          imunisasi: { select: { jenisVaksin: true } },
          kb: { select: { metode: true } },
          umum: { select: { diagnosis: true } },
        },
      }),
    ]);

  let kehamilanData: JadwalKontrolData["kehamilan"] = null;
  if (latestAnc?.hpht) {
    const usia = hitungUsiaKehamilan(latestAnc.hpht, todayJakarta);
    // Kehamilan dianggap sedang berjalan bila usia 0 s/d 42 minggu
    if (usia.minggu >= 0 && usia.minggu <= 42) {
      kehamilanData = {
        statusTeks: formatStatusKehamilan(latestAnc.hpht, todayJakarta),
        hpl: latestAnc.hpl,
      };
    }
  }

  const riwayatTerakhir: RiwayatSingkatItem[] = records.map((rec) => {
    let ringkasan = "-";
    if (rec.jenis === "ANC" && rec.anc) {
      ringkasan = `Pemeriksaan Kehamilan (${rec.anc.usiaKehamilanMinggu} minggu)`;
    } else if (rec.jenis === "IMUNISASI" && rec.imunisasi) {
      ringkasan = `Imunisasi ${rec.imunisasi.jenisVaksin || "Anak"}`;
    } else if (rec.jenis === "KB" && rec.kb) {
      ringkasan = `Pelayanan KB ${rec.kb.metode}`;
    } else if (rec.jenis === "UMUM" && rec.umum) {
      ringkasan = rec.umum.diagnosis
        ? `Diagnosis: ${rec.umum.diagnosis}`
        : rec.tindakan || "Pemeriksaan Umum";
    }

    return {
      id: rec.id,
      tanggal: rec.tanggal,
      jenis: rec.jenis,
      ringkasan,
    };
  });

  return {
    janjiBerikutnya: janji
      ? {
          id: janji.id,
          tanggal: janji.tanggal,
          status: janji.status as StatusBooking,
          keluhan: janji.keluhan,
        }
      : null,
    jadwalKontrol: {
      kb: kbRecord?.tanggalKembali
        ? {
            metode: kbRecord.metode,
            tanggalKembali: kbRecord.tanggalKembali,
          }
        : null,
      imunisasi: imunisasiRecord?.tanggalBerikutnya
        ? {
            jenisVaksin: imunisasiRecord.jenisVaksin,
            tanggalBerikutnya: imunisasiRecord.tanggalBerikutnya,
          }
        : null,
      kehamilan: kehamilanData,
    },
    riwayatTerakhir,
  };
}
