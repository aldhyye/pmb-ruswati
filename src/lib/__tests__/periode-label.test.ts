import { describe, it, expect } from "vitest";
import { formatLabelPeriode } from "../periode-label";
import { presetPeriode } from "../periode";

describe("formatLabelPeriode", () => {
  it("mengembalikan label preset bawaan jika tidak ada parameter", () => {
    expect(formatLabelPeriode(null, null, "hari-ini")).toBe("Hari ini");
    expect(formatLabelPeriode(undefined, undefined, "30-hari")).toBe("30 hari terakhir");
    expect(formatLabelPeriode(undefined, undefined)).toBe("Semua periode");
  });

  it("mengenali tanggal yang cocok dengan preset periode", () => {
    const hariIni = presetPeriode("hari-ini");
    expect(formatLabelPeriode(hariIni.dari, hariIni.sampai)).toBe("Hari ini");

    const tujuhHari = presetPeriode("7-hari");
    expect(formatLabelPeriode(tujuhHari.dari, tujuhHari.sampai)).toBe("7 hari terakhir");

    const tigaPuluhHari = presetPeriode("30-hari");
    expect(formatLabelPeriode(tigaPuluhHari.dari, tigaPuluhHari.sampai)).toBe("30 hari terakhir");

    const tigaBulan = presetPeriode("3-bulan");
    expect(formatLabelPeriode(tigaBulan.dari, tigaBulan.sampai)).toBe("3 bulan terakhir");
  });

  it("memformat rentang kustom dengan tanggal pendek dan ringkas", () => {
    expect(formatLabelPeriode("2026-10-01", "2026-10-24")).toBe("1-24 Okt 2026");
    expect(formatLabelPeriode("2026-09-25", "2026-10-05")).toBe("25 Sep - 5 Okt 2026");
    expect(formatLabelPeriode("2025-12-25", "2026-01-05")).toBe("25 Des 2025 - 5 Jan 2026");
    expect(formatLabelPeriode("2026-05-15", "2026-05-15")).toBe("15 Mei 2026");
    expect(formatLabelPeriode("2026-01-01", null)).toBe("Mulai 1 Jan 2026");
    expect(formatLabelPeriode(null, "2026-12-31")).toBe("Sampai 31 Des 2026");
  });
});
