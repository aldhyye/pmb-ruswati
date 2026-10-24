// isi klinis: dikonfirmasi bidan

export type StatusTdCode = "BELUM" | "T1" | "T2" | "T3" | "T4" | "T5" | "TIDAK_TAHU";

export interface StatusTdInfo {
  code: StatusTdCode | "T0";
  label: string;
  selangMinimal: string;
  lamaPerlindungan: string;
  keterangan: string;
}

export const STATUS_TD_LIST: Record<string, StatusTdInfo> = {
  BELUM: {
    code: "BELUM",
    label: "T0",
    selangMinimal: "-",
    lamaPerlindungan: "Belum ada perlindungan",
    keterangan: "Belum pernah imunisasi Td. Belum ada perlindungan.",
  },
  T0: {
    code: "T0",
    label: "T0",
    selangMinimal: "-",
    lamaPerlindungan: "Belum ada perlindungan",
    keterangan: "Belum pernah imunisasi Td. Belum ada perlindungan.",
  },
  T1: {
    code: "T1",
    label: "T1",
    selangMinimal: "Awal pembentukan kekebalan",
    lamaPerlindungan: "Awal pembentukan kekebalan",
    keterangan: "Awal pembentukan kekebalan.",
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
    label: "Tidak tercatat",
    selangMinimal: "-",
    lamaPerlindungan: "-",
    keterangan: "Tidak tercatat.",
  },
};

export const STATUS_TD_OPTIONS: { value: StatusTdCode; label: string }[] = [
  { value: "BELUM", label: "T0" },
  { value: "T1", label: "T1" },
  { value: "T2", label: "T2" },
  { value: "T3", label: "T3" },
  { value: "T4", label: "T4" },
  { value: "T5", label: "T5" },
];

/**
 * Format label status Td untuk tampilan form, ringkasan, detail, dan riwayat.
 * Nilai BELUM dipetakan ke "T0", TIDAK_TAHU ke "Tidak tercatat".
 */
export function formatStatusTd(code?: StatusTdCode | string | null): string {
  if (!code) return "-";
  if (code === "BELUM" || code === "T0") return "T0";
  if (code === "TIDAK_TAHU") return "Tidak tercatat";
  const item = STATUS_TD_LIST[code];
  return item ? item.label : String(code);
}

/**
 * Keterangan status Td untuk form dan ringkasan.
 */
export function getStatusTdKeterangan(code?: StatusTdCode | string | null): string {
  if (!code) return "-";
  if (code === "BELUM" || code === "T0") return "Belum pernah imunisasi Td. Belum ada perlindungan.";
  if (code === "T1") return "Awal pembentukan kekebalan.";
  const item = STATUS_TD_LIST[code];
  return item ? item.keterangan : "-";
}
