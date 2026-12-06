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
  /** Kota resmi untuk baris tempat dan tanggal pada blok tanda tangan */
  kotaTandaTangan: "Purbalingga",
  /** Alamat bawaan jika ClinicSetting.alamatPraktik belum dikonfigurasi */
  alamatBawaan:
    "Desa Sumilir RT 05 RW 02, Kec. Kemangkon, Kab. Purbalingga, Jawa Tengah",
} as const;
