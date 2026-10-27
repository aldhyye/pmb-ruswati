import { describe, it, expect } from "vitest";
import {
  selesaikanPeriodeLaporan,
  dapatkanBulanBerjalanWib,
  formatLabelBulan,
} from "../periode";

describe("Periode Laporan Helper", () => {
  it("harus memformat label bulan Indonesia dengan benar", () => {
    expect(formatLabelBulan("2026-10")).toBe("Oktober 2026");
    expect(formatLabelBulan("2026-01")).toBe("Januari 2026");
    expect(formatLabelBulan("2026-12")).toBe("Desember 2026");
  });

  it("harus menyelesaikan periode bulan berjalan default jika parameter kosong", () => {
    const res = selesaikanPeriodeLaporan({}, "2026-10-27");
    expect(res.dari).toBe("2026-10-01");
    expect(res.sampai).toBe("2026-10-31");
    expect(res.label).toBe("Oktober 2026");
    expect(res.slug).toBe("2026-10");
    // 00:00:00 WIB pada 1 Oktober 2026 = 30 September 2026 17:00:00 UTC
    expect(res.awalUtc.toISOString()).toBe("2026-09-30T17:00:00.000Z");
  });

  it("harus menyelesaikan periode bulan spesifik", () => {
    const res = selesaikanPeriodeLaporan(
      { periodeTipe: "bulan", bulan: "2026-02" },
      "2026-10-27",
    );
    expect(res.dari).toBe("2026-02-01");
    expect(res.sampai).toBe("2026-02-28");
    expect(res.label).toBe("Februari 2026");
    expect(res.slug).toBe("2026-02");
  });

  it("harus menyelesaikan periode rentang tanggal bebas", () => {
    const res = selesaikanPeriodeLaporan(
      {
        periodeTipe: "rentang",
        dari: "2026-10-05",
        sampai: "2026-10-20",
      },
      "2026-10-27",
    );
    expect(res.dari).toBe("2026-10-05");
    expect(res.sampai).toBe("2026-10-20");
    expect(res.label).toBe("2026-10-05 s/d 2026-10-20");
    expect(res.slug).toBe("2026-10-05_sd_2026-10-20");
    expect(res.awalUtc.toISOString()).toBe("2026-10-04T17:00:00.000Z");
  });

  it("harus menyelesaikan periode tahunan", () => {
    const res = selesaikanPeriodeLaporan(
      { periodeTipe: "tahun", tahun: 2026 },
      "2026-10-27",
    );
    expect(res.dari).toBe("2026-01-01");
    expect(res.sampai).toBe("2026-12-31");
    expect(res.label).toBe("Tahun 2026");
    expect(res.slug).toBe("2026");
  });

  it("dapatkanBulanBerjalanWib mengembalikan format YYYY-MM", () => {
    const ym = dapatkanBulanBerjalanWib("2026-10-27");
    expect(ym).toBe("2026-10");
  });

  it("harus menyelesaikan dari & sampai langsung dari FilterPeriodePopover", () => {
    // 1 bulan kalender penuh -> label bulan
    const bulanFull = selesaikanPeriodeLaporan({
      dari: "2026-10-01",
      sampai: "2026-10-31",
    });
    expect(bulanFull.label).toBe("Oktober 2026");
    expect(bulanFull.slug).toBe("2026-10");

    // Rentang kustom bebas
    const custom = selesaikanPeriodeLaporan({
      dari: "2026-10-05",
      sampai: "2026-10-15",
    });
    expect(custom.label).toBe("2026-10-05 s/d 2026-10-15");
    expect(custom.slug).toBe("2026-10-05_sd_2026-10-15");
  });
});
