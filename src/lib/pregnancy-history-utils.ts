export type HasilKehamilan = "LAHIR_HIDUP" | "LAHIR_MATI" | "KEGUGURAN";
export type CaraPersalinan = "NORMAL" | "SECTIO_CAESAREA" | "VAKUM" | "FORCEPS" | "LAINNYA";
export type PenolongPersalinan = "BIDAN" | "DOKTER" | "DUKUN" | "LAINNYA";

export const HASIL_KEHAMILAN_LABELS: Record<HasilKehamilan, string> = {
  LAHIR_HIDUP: "Lahir hidup",
  LAHIR_MATI: "Lahir mati",
  KEGUGURAN: "Keguguran",
};

export const CARA_PERSALINAN_LABELS: Record<CaraPersalinan, string> = {
  NORMAL: "Normal",
  SECTIO_CAESAREA: "Sectio caesarea",
  VAKUM: "Vakum",
  FORCEPS: "Forceps",
  LAINNYA: "Lainnya",
};

export const PENOLONG_PERSALINAN_LABELS: Record<PenolongPersalinan, string> = {
  BIDAN: "Bidan",
  DOKTER: "Dokter",
  DUKUN: "Dukun",
  LAINNYA: "Lainnya",
};

export function formatHasilKehamilan(hasil: HasilKehamilan | string): string {
  return HASIL_KEHAMILAN_LABELS[hasil as HasilKehamilan] || hasil;
}

export function formatCaraPersalinan(cara?: CaraPersalinan | string | null): string {
  if (!cara) return "—";
  return CARA_PERSALINAN_LABELS[cara as CaraPersalinan] || cara;
}

export function formatPenolongPersalinan(penolong?: PenolongPersalinan | string | null): string {
  if (!penolong) return "—";
  return PENOLONG_PERSALINAN_LABELS[penolong as PenolongPersalinan] || penolong;
}
