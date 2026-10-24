import { describe, it, expect } from "vitest";
import { bolehAnc, MIN_UMUR_ANC } from "../kelayakan";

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
