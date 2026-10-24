import { describe, it, expect } from "vitest";
import {
  dapatkanSapaanWib,
  formatTanggalLengkapWib,
  dapatkanTujuhHariTerakhirWib,
} from "../waktu-wib";

describe("waktu-wib", () => {
  it("menentukan sapaan dengan tepat berdasarkan jam WIB", () => {
    // 08:00 WIB = 01:00 UTC
    const pagi = new Date("2026-10-24T01:00:00Z");
    expect(dapatkanSapaanWib(pagi)).toBe("Selamat pagi");

    // 13:00 WIB = 06:00 UTC
    const siang = new Date("2026-10-24T06:00:00Z");
    expect(dapatkanSapaanWib(siang)).toBe("Selamat siang");

    // 16:00 WIB = 09:00 UTC
    const sore = new Date("2026-10-24T09:00:00Z");
    expect(dapatkanSapaanWib(sore)).toBe("Selamat sore");

    // 21:00 WIB = 14:00 UTC
    const malam = new Date("2026-10-24T14:00:00Z");
    expect(dapatkanSapaanWib(malam)).toBe("Selamat malam");

    // 02:00 WIB = 19:00 UTC kemarin
    const diniHari = new Date("2026-10-23T19:00:00Z");
    expect(dapatkanSapaanWib(diniHari)).toBe("Selamat malam");
  });

  it("memformat tanggal lengkap bahasa Indonesia", () => {
    // 24 Oktober 2026 pukul 10:00 WIB (03:00 UTC)
    const tgl = new Date("2026-10-24T03:00:00Z");
    const formatted = formatTanggalLengkapWib(tgl);
    expect(formatted).toContain("24 Oktober 2026");
    expect(formatted.toLowerCase()).toContain("sabtu");
  });

  it("menghasilkan 7 hari berurutan dengan penanda hari ini", () => {
    const list = dapatkanTujuhHariTerakhirWib("2026-10-24");
    expect(list).toHaveLength(7);
    expect(list[0].ymd).toBe("2026-10-18");
    expect(list[6].ymd).toBe("2026-10-24");
    expect(list[6].isHariIni).toBe(true);
    expect(list[0].isHariIni).toBe(false);
  });
});
