import { parsePureUtcDate, getTodayJakartaYmd } from "@/lib/pregnancy";

export const BATAS_DAFTAR_TUNGGU = 3;

export const PESAN_DAFTAR_TUNGGU =
  "Kuota hari ini terisi oleh permintaan yang menunggu konfirmasi. Permintaan Anda masuk daftar tunggu dan akan dikonfirmasi bila ada kursi.";

export const PESAN_KUOTA_KONFIRMASI_PENUH =
  "Kuota hari ini sudah terisi penuh oleh janji yang dikonfirmasi";

export type AlasanTidakBisaBooking =
  | "LAMPAU"
  | "HARI_INI"
  | "TERLALU_JAUH"
  | "LIBUR_MINGGUAN"
  | "TUTUP"
  | "PENUH";

export interface BisaBookingParams {
  tanggal: string | Date;
  hariIni?: string | Date;
  hariBuka?: string | number[];
  maksHari?: number;
  tutup?: boolean;
  /** Kursi pasti = jumlah janji DIKONFIRMASI + SELESAI */
  terkonfirmasi?: number;
  /** Permintaan masuk = jumlah janji MENUNGGU */
  menunggu?: number;
  kuota?: number;
  batasDaftarTunggu?: number;
}

export type HasilBisaBooking =
  | { ok: true; daftarTunggu: boolean; pesan?: string }
  | { ok: false; alasan: AlasanTidakBisaBooking; pesan: string };

const PESAN_ALASAN_BOOKING: Record<AlasanTidakBisaBooking, (maks?: number) => string> = {
  LAMPAU: () => "Tanggal janji temu sudah terlewat.",
  HARI_INI: () =>
    "Janji temu tidak dapat dibuat untuk hari ini. Pendaftaran dibuka mulai besok (H+1).",
  TERLALU_JAUH: (maks = 14) =>
    `Pendaftaran janji temu maksimal ${maks} hari ke depan.`,
  LIBUR_MINGGUAN: () =>
    "Praktik mandiri bidan libur pada hari yang dipilih.",
  TUTUP: () =>
    "Praktik mandiri bidan tutup pada tanggal yang dipilih.",
  PENUH: () =>
    "Kuota janji temu untuk tanggal yang dipilih sudah penuh.",
};

/**
 * Parsing string hariBuka (mis. "1,2,3,4,5,6" di mana 1=Senin..7=Minggu)
 * menjadi Set<number>.
 */
export function parseHariBukaSet(hariBuka: string | number[] = "1,2,3,4,5,6"): Set<number> {
  if (Array.isArray(hariBuka)) {
    return new Set(hariBuka.map(Number));
  }
  const parts = String(hariBuka)
    .split(",")
    .map((s) => parseInt(s.trim(), 10))
    .filter((n) => !isNaN(n) && n >= 1 && n <= 7);
  return new Set(parts);
}

/**
 * Validasi apakah suatu tanggal memenuhi syarat untuk booking janji temu.
 * Booking dibuka mulai H+1 hingga H+maksHari.
 */
export function bisaBooking({
  tanggal,
  hariIni,
  hariBuka = "1,2,3,4,5,6",
  maksHari = 14,
  tutup = false,
  terkonfirmasi = 0,
  menunggu = 0,
  kuota = 10,
  batasDaftarTunggu = BATAS_DAFTAR_TUNGGU,
}: BisaBookingParams): HasilBisaBooking {
  const dTarget = parsePureUtcDate(tanggal);
  const refHariIni = hariIni ? parsePureUtcDate(hariIni) : parsePureUtcDate(getTodayJakartaYmd());

  const MS_PER_DAY = 24 * 60 * 60 * 1000;
  const diffDays = Math.round((dTarget.getTime() - refHariIni.getTime()) / MS_PER_DAY);

  if (diffDays < 0) {
    return { ok: false, alasan: "LAMPAU", pesan: PESAN_ALASAN_BOOKING.LAMPAU() };
  }
  if (diffDays === 0) {
    return { ok: false, alasan: "HARI_INI", pesan: PESAN_ALASAN_BOOKING.HARI_INI() };
  }
  if (diffDays > maksHari) {
    return {
      ok: false,
      alasan: "TERLALU_JAUH",
      pesan: PESAN_ALASAN_BOOKING.TERLALU_JAUH(maksHari),
    };
  }

  // 1=Senin .. 7=Minggu
  const rawDay = dTarget.getUTCDay();
  const isoDay = rawDay === 0 ? 7 : rawDay;
  const hariBukaSet = parseHariBukaSet(hariBuka);

  if (!hariBukaSet.has(isoDay)) {
    return { ok: false, alasan: "LIBUR_MINGGUAN", pesan: PESAN_ALASAN_BOOKING.LIBUR_MINGGUAN() };
  }

  if (tutup) {
    return { ok: false, alasan: "TUTUP", pesan: PESAN_ALASAN_BOOKING.TUTUP() };
  }

  const totalMasuk = terkonfirmasi + menunggu;
  if (terkonfirmasi >= kuota || totalMasuk >= kuota + batasDaftarTunggu) {
    return { ok: false, alasan: "PENUH", pesan: PESAN_ALASAN_BOOKING.PENUH() };
  }

  if (totalMasuk >= kuota) {
    return {
      ok: true,
      daftarTunggu: true,
      pesan: PESAN_DAFTAR_TUNGGU,
    };
  }

  return { ok: true, daftarTunggu: false };
}

export type StatusBooking =
  | "MENUNGGU"
  | "DIKONFIRMASI"
  | "DITOLAK"
  | "SELESAI"
  | "BATAL";

export type PeranUser = "BIDAN" | "PASIEN";

export interface TransisiStatusOptions {
  tanggal?: string | Date;
  hariIni?: string | Date;
}

export type HasilTransisiStatus =
  | { ok: true }
  | { ok: false; alasan: string; pesan: string };

/**
 * Validasi transisi status janji temu berdasarkan peran pengguna dan tanggal kunjungan.
 */
export function transisiStatus(
  dari: StatusBooking,
  ke: StatusBooking,
  peran: PeranUser,
  options?: TransisiStatusOptions,
): HasilTransisiStatus {
  // Status terminal tidak bisa diubah lagi
  if (dari === "DITOLAK" || dari === "SELESAI" || dari === "BATAL") {
    return {
      ok: false,
      alasan: "STATUS_TERMINAL",
      pesan: `Janji temu berstatus ${dari} sudah tidak dapat diubah lagi.`,
    };
  }

  if (dari === ke) {
    return {
      ok: false,
      alasan: "STATUS_SAMA",
      pesan: "Status tujuan sama dengan status saat ini.",
    };
  }

  // 1. Dari MENUNGGU
  if (dari === "MENUNGGU") {
    if (ke === "DIKONFIRMASI" || ke === "DITOLAK") {
      if (peran !== "BIDAN") {
        return {
          ok: false,
          alasan: "HAK_AKSES",
          pesan: "Hanya bidan yang berhak mengonfirmasi atau menolak janji temu.",
        };
      }
      return { ok: true };
    }

    if (ke === "BATAL") {
      if (peran === "BIDAN") {
        return { ok: true };
      }
      // Pasien hanya boleh membatalkan jika tanggal > hariIni
      return validasiBatalPasien(options);
    }

    return {
      ok: false,
      alasan: "TRANSISI_TIDAK_SAH",
      pesan: `Janji temu MENUNGGU tidak dapat diubah menjadi ${ke}.`,
    };
  }

  // 2. Dari DIKONFIRMASI
  if (dari === "DIKONFIRMASI") {
    if (ke === "SELESAI") {
      if (peran !== "BIDAN") {
        return {
          ok: false,
          alasan: "HAK_AKSES",
          pesan: "Hanya bidan yang dapat menandai janji temu selesai.",
        };
      }
      return { ok: true };
    }

    if (ke === "BATAL") {
      if (peran === "BIDAN") {
        return { ok: true };
      }
      // Pasien hanya boleh membatalkan jika tanggal > hariIni
      return validasiBatalPasien(options);
    }

    return {
      ok: false,
      alasan: "TRANSISI_TIDAK_SAH",
      pesan: `Janji temu DIKONFIRMASI tidak dapat diubah menjadi ${ke}.`,
    };
  }

  return {
    ok: false,
    alasan: "TRANSISI_TIDAK_SAH",
    pesan: `Transisi dari ${dari} ke ${ke} tidak diizinkan.`,
  };
}

function validasiBatalPasien(options?: TransisiStatusOptions): HasilTransisiStatus {
  if (!options?.tanggal) {
    return { ok: true };
  }
  const dTarget = parsePureUtcDate(options.tanggal);
  const refHariIni = options.hariIni
    ? parsePureUtcDate(options.hariIni)
    : parsePureUtcDate(getTodayJakartaYmd());

  const MS_PER_DAY = 24 * 60 * 60 * 1000;
  const diffDays = Math.round((dTarget.getTime() - refHariIni.getTime()) / MS_PER_DAY);

  if (diffDays <= 0) {
    return {
      ok: false,
      alasan: "BATAL_HARI_H",
      pesan:
        "Pasien hanya dapat membatalkan janji temu paling lambat H-1 sebelum hari kunjungan.",
    };
  }
  return { ok: true };
}
