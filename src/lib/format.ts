/**
 * Utilitas pemformatan data untuk PMB Ruswati.
 * Mengikuti pedoman bahasa Indonesia dan angka tabular.
 */

import { formatNomorRm } from "./nomor-rm";

export { formatNomorRm };

/**
 * Hitung dan format umur dari tanggal lahir.
 * - Bila >= 1 tahun: "X tahun"
 * - Bila < 1 tahun: "X bulan" atau "X hari"
 */
export function formatUmur(tanggalLahir: Date | string): string {
  const birth = typeof tanggalLahir === "string" ? new Date(tanggalLahir) : tanggalLahir;
  const now = new Date();

  let years = now.getFullYear() - birth.getFullYear();
  let months = now.getMonth() - birth.getMonth();
  const days = now.getDate() - birth.getDate();

  if (days < 0) {
    months -= 1;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  if (years >= 1) {
    return `${years} tahun`;
  }
  if (months >= 1) {
    return `${months} bulan`;
  }
  return "Kurang dari 1 bulan";
}

/**
 * Hitung umur dalam tahun bulat berdasarkan tanggal lahir dan tanggal acuan (format YYYY-MM-DD).
 */
export function hitungUsiaTahun(
  tanggalLahir: Date | string,
  referenceDateYmd?: string,
): number {
  let refY: number;
  let refM: number;
  let refD: number;

  if (referenceDateYmd) {
    const parts = referenceDateYmd.split("-").map(Number);
    refY = parts[0];
    refM = parts[1];
    refD = parts[2];
  } else {
    const now = new Date();
    refY = now.getFullYear();
    refM = now.getMonth() + 1;
    refD = now.getDate();
  }

  let birthY: number;
  let birthM: number;
  let birthD: number;

  if (typeof tanggalLahir === "string") {
    const clean = tanggalLahir.split("T")[0].trim();
    const parts = clean.split("-").map(Number);
    birthY = parts[0];
    birthM = parts[1];
    birthD = parts[2];
  } else {
    birthY = tanggalLahir.getFullYear();
    birthM = tanggalLahir.getMonth() + 1;
    birthD = tanggalLahir.getDate();
  }

  if (isNaN(birthY) || isNaN(birthM) || isNaN(birthD)) {
    return 0;
  }

  let age = refY - birthY;
  if (refM < birthM || (refM === birthM && refD < birthD)) {
    age -= 1;
  }
  return age;
}

/**
 * Format tanggal format Indonesia panjang: "12 Januari 2024"
 */
export function formatTanggal(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
}

export const formatTanggalIndo = formatTanggal;

/**
 * Format tanggal untuk value input HTML type="date": "YYYY-MM-DD"
 */
export function formatDateForInput(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Format jam dan menit dalam zona waktu Asia/Jakarta (WIB): "14:30 WIB"
 */
export function formatJamWib(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const formatted = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  }).format(d).replace(".", ":");
  return `${formatted} WIB`;
}

/**
 * Menyamarkan alamat email untuk tampilan administratif (mis. "andi@gmail.com" -> "a***@gmail.com").
 */
export function samarkanEmail(email: string | null | undefined): string {
  if (!email) return "—";
  const trimmed = email.trim();
  const atIndex = trimmed.indexOf("@");
  if (atIndex <= 0 || atIndex === trimmed.length - 1) {
    return "***";
  }
  const local = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1);
  return `${local[0]}***@${domain}`;
}
