// isi klinis: dikonfirmasi bidan

export type StatusTdCode = "BELUM" | "T1" | "T2" | "T3" | "T4" | "T5" | "TIDAK_TAHU";

export interface StatusTdInfo {
  code: StatusTdCode;
  label: string;
  selangMinimal: string;
  lamaPerlindungan: string;
  keterangan: string;
}

export const STATUS_TD_LIST: Record<StatusTdCode, StatusTdInfo> = {
  BELUM: {
    code: "BELUM",
    label: "Belum pernah imunisasi",
    selangMinimal: "",
    lamaPerlindungan: "",
    keterangan: "Belum memiliki kekebalan terhadap tetanus.",
  },
  T1: {
    code: "T1",
    label: "T1",
    selangMinimal: "Awal pembentukan kekebalan",
    lamaPerlindungan: "Awal pembentukan kekebalan",
    keterangan: "Langkah awal pembentukan kekebalan tubuh terhadap tetanus.",
  },
  T2: {
    code: "T2",
    label: "T2",
    selangMinimal: "4 minggu setelah T1",
    lamaPerlindungan: "3 tahun",
    keterangan: "Memberikan perlindungan selama 3 tahun (diberikan minimal 4 minggu setelah T1).",
  },
  T3: {
    code: "T3",
    label: "T3",
    selangMinimal: "6 bulan setelah T2",
    lamaPerlindungan: "5 tahun",
    keterangan: "Memberikan perlindungan selama 5 tahun (diberikan minimal 6 bulan setelah T2).",
  },
  T4: {
    code: "T4",
    label: "T4",
    selangMinimal: "1 tahun setelah T3",
    lamaPerlindungan: "10 tahun",
    keterangan: "Memberikan perlindungan selama 10 tahun (diberikan minimal 1 tahun setelah T3).",
  },
  T5: {
    code: "T5",
    label: "T5",
    selangMinimal: "1 tahun setelah T4",
    lamaPerlindungan: "25 tahun atau lebih",
    keterangan: "Memberikan perlindungan seumur hidup (25 tahun atau lebih, diberikan minimal 1 tahun setelah T4).",
  },
  TIDAK_TAHU: {
    code: "TIDAK_TAHU",
    label: "Tidak tahu / Tidak ingat",
    selangMinimal: "",
    lamaPerlindungan: "",
    keterangan: "Status imunisasi sebelumnya belum diketahui secara pasti.",
  },
};

export const STATUS_TD_OPTIONS: { value: StatusTdCode; label: string }[] = [
  { value: "BELUM", label: "Belum imunisasi" },
  { value: "T1", label: "T1" },
  { value: "T2", label: "T2" },
  { value: "T3", label: "T3" },
  { value: "T4", label: "T4" },
  { value: "T5", label: "T5" },
  { value: "TIDAK_TAHU", label: "Tidak tahu" },
];

/**
 * Format label status Td untuk tampilan ringkasan dan detail
 */
export function formatStatusTd(code?: StatusTdCode | string | null): string {
  if (!code) return "—";
  const item = STATUS_TD_LIST[code as StatusTdCode];
  return item ? item.label : code;
}
