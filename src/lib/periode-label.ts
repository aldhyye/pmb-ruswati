import { isValidYmd, presetPeriode, type PresetPeriode } from "./periode";

const BULAN_PENDEK = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

function formatTglPendek(ymd: string): string {
  if (!isValidYmd(ymd)) return ymd;
  const [y, m, d] = ymd.split("-").map(Number);
  const bulan = BULAN_PENDEK[m - 1] ?? "";
  return `${d} ${bulan} ${y}`;
}

/**
 * Menghasilkan label teks ringkas untuk tombol Periode.
 * Contoh: "Hari ini", "30 hari terakhir", "1 Okt - 24 Okt 2026".
 */
export function formatLabelPeriode(
  dari?: string | null,
  sampai?: string | null,
  defaultPreset?: PresetPeriode,
): string {
  if (!dari && !sampai) {
    if (defaultPreset === "hari-ini") return "Hari ini";
    if (defaultPreset === "30-hari") return "30 hari terakhir";
    if (defaultPreset === "7-hari") return "7 hari terakhir";
    if (defaultPreset === "bulan-ini") return "Bulan ini";
    if (defaultPreset === "bulan-lalu") return "Bulan lalu";
    if (defaultPreset === "3-bulan") return "3 bulan terakhir";
    if (defaultPreset === "tahun-ini") return "Tahun ini";
    return "Semua periode";
  }

  // Cek apakah cocok dengan salah satu preset
  const presets: { id: PresetPeriode; label: string }[] = [
    { id: "hari-ini", label: "Hari ini" },
    { id: "7-hari", label: "7 hari terakhir" },
    { id: "30-hari", label: "30 hari terakhir" },
    { id: "bulan-ini", label: "Bulan ini" },
    { id: "bulan-lalu", label: "Bulan lalu" },
    { id: "3-bulan", label: "3 bulan terakhir" },
    { id: "tahun-ini", label: "Tahun ini" },
  ];

  for (const p of presets) {
    const range = presetPeriode(p.id);
    if (dari === range.dari && sampai === range.sampai) {
      return p.label;
    }
  }

  // Rentang kustom
  if (dari && sampai) {
    if (dari === sampai) {
      return formatTglPendek(dari);
    }
    if (isValidYmd(dari) && isValidYmd(sampai)) {
      const [y1, m1, d1] = dari.split("-").map(Number);
      const [y2, m2, d2] = sampai.split("-").map(Number);
      const b1 = BULAN_PENDEK[m1 - 1] ?? "";
      const b2 = BULAN_PENDEK[m2 - 1] ?? "";
      if (y1 === y2 && m1 === m2) {
        return `${d1}-${d2} ${b1} ${y1}`;
      }
      if (y1 === y2) {
        return `${d1} ${b1} - ${d2} ${b2} ${y1}`;
      }
      return `${d1} ${b1} ${y1} - ${d2} ${b2} ${y2}`;
    }
    return `${formatTglPendek(dari)} - ${formatTglPendek(sampai)}`;
  }

  if (dari) {
    return `Mulai ${formatTglPendek(dari)}`;
  }

  if (sampai) {
    return `Sampai ${formatTglPendek(sampai)}`;
  }

  return "Semua periode";
}
