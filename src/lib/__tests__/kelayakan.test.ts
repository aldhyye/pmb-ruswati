import { describe, it, expect } from "vitest";
import {
  bolehAnc,
  bolehImunisasi,
  bolehKb,
  MIN_UMUR_ANC,
  MAX_UMUR_IMUNISASI,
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

  it("memiliki konstanta bernama MAX_UMUR_IMUNISASI bernilai 12", () => {
    expect(MAX_UMUR_IMUNISASI).toBe(12);
  });

  it("anak 11 tahun imunisasi true", () => {
    // Lahir 2015-10-24 -> umur 11 tahun pada 2026-10-24
    const resLaki = bolehImunisasi(
      { tanggalLahir: "2015-10-24" },
      refToday,
    );
    expect(resLaki).toBe(true);

    const resPerempuan = bolehImunisasi(
      { tanggalLahir: "2015-10-24" },
      refToday,
    );
    expect(resPerempuan).toBe(true);
  });

  it("tepat 12 tahun false", () => {
    // Lahir 2014-10-24 -> umur tepat 12 tahun pada 2026-10-24
    const res = bolehImunisasi(
      { tanggalLahir: "2014-10-24" },
      refToday,
    );
    expect(res).toBe(false);
  });

  it("di atas 12 tahun false", () => {
    const res = bolehImunisasi(
      { tanggalLahir: "2010-01-01" },
      refToday,
    );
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
