import { describe, it, expect } from "vitest";
import {
  bolehAnc,
  bolehImunisasi,
  bolehKb,
  MIN_UMUR_ANC,
  MAX_BULAN_IMUNISASI,
  MIN_UMUR_KB,
} from "../kelayakan";

describe("bolehAnc", () => {
  const refToday = "2026-10-24";

  it("menghasilkan false untuk (PEREMPUAN, 9 tahun)", () => {
    // 9 tahun dari 2026-10-24 adalah lahir pada 2017-10-24
    const res = bolehAnc(
      { jenisKelamin: "PEREMPUAN", tanggalLahir: "2017-10-24" },
      refToday,
    );
    expect(res).toBe(false);
  });

  it("menghasilkan true untuk (PEREMPUAN, tepat 10 tahun)", () => {
    // Tepat 10 tahun dari 2026-10-24 adalah lahir pada 2016-10-24
    const res = bolehAnc(
      { jenisKelamin: "PEREMPUAN", tanggalLahir: "2016-10-24" },
      refToday,
    );
    expect(res).toBe(true);
  });

  it("menghasilkan false untuk (PEREMPUAN, kurang 1 hari dari 10 tahun)", () => {
    // Lahir 2016-10-25 -> umur masih 9 tahun
    const res = bolehAnc(
      { jenisKelamin: "PEREMPUAN", tanggalLahir: "2016-10-25" },
      refToday,
    );
    expect(res).toBe(false);
  });

  it("menghasilkan false untuk (LAKI_LAKI, 30 tahun)", () => {
    const res = bolehAnc(
      { jenisKelamin: "LAKI_LAKI", tanggalLahir: "1996-10-24" },
      refToday,
    );
    expect(res).toBe(false);
  });

  it("menghasilkan true untuk (PEREMPUAN, 28 tahun)", () => {
    const res = bolehAnc(
      { jenisKelamin: "PEREMPUAN", tanggalLahir: "1998-05-15" },
      refToday,
    );
    expect(res).toBe(true);
  });

  it("memiliki konstanta bernama MIN_UMUR_ANC bernilai 10", () => {
    expect(MIN_UMUR_ANC).toBe(10);
  });
});

describe("bolehImunisasi", () => {
  const refToday = "2026-10-24";

  it("memiliki konstanta bernama MAX_BULAN_IMUNISASI bernilai 18", () => {
    expect(MAX_BULAN_IMUNISASI).toBe(18);
  });

  it("bayi 17 bulan true", () => {
    // Lahir 2025-05-24 -> 17 bulan pada 2026-10-24
    const res = bolehImunisasi({ tanggalLahir: "2025-05-24" }, refToday);
    expect(res).toBe(true);
  });

  it("18 bulan 0 hari true", () => {
    // Lahir 2025-04-24 -> tepat 18 bulan 0 hari pada 2026-10-24
    const res = bolehImunisasi({ tanggalLahir: "2025-04-24" }, refToday);
    expect(res).toBe(true);
  });

  it("18 bulan 29 hari true", () => {
    // Lahir 2025-03-25 -> 18 bulan 29 hari pada 2026-10-24
    const res = bolehImunisasi({ tanggalLahir: "2025-03-25" }, refToday);
    expect(res).toBe(true);
  });

  it("19 bulan 0 hari false", () => {
    // Lahir 2025-03-24 -> tepat 19 bulan 0 hari pada 2026-10-24
    const res = bolehImunisasi({ tanggalLahir: "2025-03-24" }, refToday);
    expect(res).toBe(false);
  });

  it("anak 3 tahun false", () => {
    // Lahir 2023-10-24 -> 3 tahun pada 2026-10-24
    const res = bolehImunisasi({ tanggalLahir: "2023-10-24" }, refToday);
    expect(res).toBe(false);
  });
});

describe("bolehKb", () => {
  const refToday = "2026-10-24";

  it("memiliki konstanta bernama MIN_UMUR_KB bernilai 15", () => {
    expect(MIN_UMUR_KB).toBe(15);
  });

  it("perempuan 14 KB false", () => {
    // Lahir 2012-10-24 -> umur 14 tahun pada 2026-10-24
    const res = bolehKb(
      { jenisKelamin: "PEREMPUAN", tanggalLahir: "2012-10-24" },
      refToday,
    );
    expect(res).toBe(false);
  });

  it("perempuan 15 KB true", () => {
    // Lahir 2011-10-24 -> umur tepat 15 tahun pada 2026-10-24
    const res = bolehKb(
      { jenisKelamin: "PEREMPUAN", tanggalLahir: "2011-10-24" },
      refToday,
    );
    expect(res).toBe(true);
  });

  it("laki-laki KB false", () => {
    // Laki-laki berapa pun usianya tidak boleh KB
    const res = bolehKb(
      { jenisKelamin: "LAKI_LAKI", tanggalLahir: "2000-01-01" },
      refToday,
    );
    expect(res).toBe(false);
  });
});
