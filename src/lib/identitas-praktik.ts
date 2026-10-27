/**
 * Sumber tunggal identitas resmi Praktik Mandiri Bidan Ruswati.
 * Dipakai seragam di seluruh aplikasi, kop dokumen, ruang tanda tangan, dan laporan.
 */
export const IDENTITAS_PRAKTIK = {
  /** Nama faskes / tempat resmi untuk judul dan kop dokumen (tanpa gelar) */
  namaPraktik: "Praktik Mandiri Bidan Ruswati",
  /** Nama singkat / sebutan aplikasi umum */
  namaSingkat: "PMB Ruswati",
  /** Nama lengkap bidan dan gelar resmi untuk ruang tanda tangan dokumen */
  namaBidanDenganGelar: "Bdn. Ruswati, S.ST.",
  /** Sebutan bidan tanpa gelar */
  namaBidan: "Bidan Ruswati",
  /** Alamat bawaan jika ClinicSetting.alamatPraktik belum dikonfigurasi */
  alamatBawaan:
    "Desa Kedungwringin RT 02/01, Kec. Patikraja, Kab. Banyumas, Jawa Tengah",
} as const;
