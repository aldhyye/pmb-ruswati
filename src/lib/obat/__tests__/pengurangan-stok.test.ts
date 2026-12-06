import { describe, it, expect } from "vitest";
import {
  hitungPenguranganStok,
  normalisasiSatuan,
  normalisasiJumlahInput,
  apakahSatuanSama,
  isBilanganBulatPositif,
  isValidJumlahFormat,
} from "../pengurangan-stok";

describe("hitungPenguranganStok (Logika Pengurangan Stok Obat)", () => {
  it("stok 'tablet', ketik 10 'tablet' -> otomatis 10", () => {
    const res = hitungPenguranganStok({
      isCustom: false,
      satuanStok: "tablet",
      stokTersedia: 100,
      jumlahInput: "10",
      satuanInput: "tablet",
    });

    expect(res.otomatis).toBe(true);
    expect(res.butuhManual).toBe(false);
    expect(res.jumlahKeluar).toBe(10);
    expect(res.galat).toBeUndefined();
    expect(res.ringkasanEfek).toBe("Stok -10 tablet");
  });

  it("'Tablet ' (huruf besar dan spasi) -> otomatis", () => {
    const res = hitungPenguranganStok({
      isCustom: false,
      satuanStok: "tablet",
      stokTersedia: 50,
      jumlahInput: "5",
      satuanInput: "  Tablet  ",
    });

    expect(res.otomatis).toBe(true);
    expect(res.butuhManual).toBe(false);
    expect(res.jumlahKeluar).toBe(5);
    expect(res.ringkasanEfek).toBe("Stok -5 tablet");
  });

  it("stok 'strip', ketik 10 'tablet' -> butuh isian manual", () => {
    // Tanpa isian manual -> minta diisi
    const res1 = hitungPenguranganStok({
      isCustom: false,
      satuanStok: "strip",
      stokTersedia: 20,
      jumlahInput: "10",
      satuanInput: "tablet",
    });

    expect(res1.otomatis).toBe(false);
    expect(res1.butuhManual).toBe(true);
    expect(res1.galat).toBeDefined();

    // Dengan isian manual valid (misal 1 strip)
    const res2 = hitungPenguranganStok({
      isCustom: false,
      satuanStok: "strip",
      stokTersedia: 20,
      jumlahInput: "10",
      satuanInput: "tablet",
      kurangiStokManual: 1,
    });

    expect(res2.otomatis).toBe(false);
    expect(res2.butuhManual).toBe(true);
    expect(res2.jumlahKeluar).toBe(1);
    expect(res2.galat).toBeUndefined();
    expect(res2.ringkasanEfek).toBe("Stok -1 strip");
  });

  it("ketik 1/2 'tablet' dengan stok 'tablet' -> butuh isian manual", () => {
    const res = hitungPenguranganStok({
      isCustom: false,
      satuanStok: "tablet",
      stokTersedia: 50,
      jumlahInput: "1/2",
      satuanInput: "tablet",
    });

    expect(res.otomatis).toBe(false);
    expect(res.butuhManual).toBe(true);
    expect(res.galat).toBeDefined();

    const resWithManual = hitungPenguranganStok({
      isCustom: false,
      satuanStok: "tablet",
      stokTersedia: 50,
      jumlahInput: "1/2",
      satuanInput: "tablet",
      kurangiStokManual: 1,
    });

    expect(resWithManual.jumlahKeluar).toBe(1);
    expect(resWithManual.galat).toBeUndefined();
    expect(resWithManual.ringkasanEfek).toBe("Stok -1 tablet");
  });

  it("stok 'botol', ketik 1 'botol' -> otomatis 1", () => {
    const res = hitungPenguranganStok({
      isCustom: false,
      satuanStok: "botol",
      stokTersedia: 10,
      jumlahInput: "1",
      satuanInput: "botol",
    });

    expect(res.otomatis).toBe(true);
    expect(res.butuhManual).toBe(false);
    expect(res.jumlahKeluar).toBe(1);
    expect(res.ringkasanEfek).toBe("Stok -1 botol");
  });

  it("isian manual melebihi stok tersedia ditolak", () => {
    const res = hitungPenguranganStok({
      isCustom: false,
      satuanStok: "strip",
      stokTersedia: 5,
      jumlahInput: "60",
      satuanInput: "tablet",
      kurangiStokManual: 10,
    });

    expect(res.butuhManual).toBe(true);
    expect(res.galat).toContain("melebihi stok tersedia");
  });

  it("isian manual kosong ditolak", () => {
    const res = hitungPenguranganStok({
      isCustom: false,
      satuanStok: "strip",
      stokTersedia: 10,
      jumlahInput: "10",
      satuanInput: "tablet",
      kurangiStokManual: "",
    });

    expect(res.butuhManual).toBe(true);
    expect(res.galat).toContain("wajib diisi");
  });

  it("isian manual 0 lolos tanpa pergerakan", () => {
    const res = hitungPenguranganStok({
      isCustom: false,
      satuanStok: "strip",
      stokTersedia: 10,
      jumlahInput: "2",
      satuanInput: "tablet",
      kurangiStokManual: 0,
    });

    expect(res.butuhManual).toBe(true);
    expect(res.jumlahKeluar).toBe(0);
    expect(res.galat).toBeUndefined();
    expect(res.ringkasanEfek).toBe("Tidak mengurangi stok");
  });

  it("obat lain (isCustom: true) selalu tidak mengurangi stok", () => {
    const res = hitungPenguranganStok({
      isCustom: true,
      jumlahInput: "1",
      satuanInput: "botol",
    });

    expect(res.otomatis).toBe(false);
    expect(res.butuhManual).toBe(false);
    expect(res.jumlahKeluar).toBeNull();
    expect(res.ringkasanEfek).toBe("Tidak mengurangi stok");
  });

  it("jumlah dengan nol di depan ('09') otomatis tanpa memicu kolom manual", () => {
    const res = hitungPenguranganStok({
      isCustom: false,
      satuanStok: "tablet",
      stokTersedia: 50,
      jumlahInput: "09",
      satuanInput: "tablet",
    });

    expect(res.otomatis).toBe(true);
    expect(res.butuhManual).toBe(false);
    expect(res.jumlahKeluar).toBe(9);
    expect(res.galat).toBeUndefined();
    expect(res.ringkasanEfek).toBe("Stok -9 tablet");
  });

  it("jumlah kosong atau tidak valid ('', '0', '00', 'abc') tidak memicu butuhManual", () => {
    const resKosong = hitungPenguranganStok({
      isCustom: false,
      satuanStok: "tablet",
      stokTersedia: 50,
      jumlahInput: "",
      satuanInput: "tablet",
    });
    expect(resKosong.butuhManual).toBe(false);
    expect(resKosong.otomatis).toBe(false);
    expect(resKosong.galat).toBe("Jumlah wajib diisi");

    for (const invalid of ["0", "00", "abc"]) {
      const res = hitungPenguranganStok({
        isCustom: false,
        satuanStok: "tablet",
        stokTersedia: 50,
        jumlahInput: invalid,
        satuanInput: "tablet",
      });
      expect(res.butuhManual).toBe(false);
      expect(res.otomatis).toBe(false);
      expect(res.galat).toBe("Isi angka lebih dari 0.");
    }
  });
});

describe("isBilanganBulatPositif & normalisasiJumlahInput", () => {
  it("menerima nol di depan dan menormalisasi '09' -> '9', menolak '0' dan '00'", () => {
    expect(isBilanganBulatPositif("09")).toBe(true);
    expect(isBilanganBulatPositif("007")).toBe(true);
    expect(isBilanganBulatPositif("0")).toBe(false);
    expect(isBilanganBulatPositif("00")).toBe(false);
    expect(isBilanganBulatPositif("")).toBe(false);

    expect(normalisasiJumlahInput("09")).toBe("9");
    expect(normalisasiJumlahInput(" 007 ")).toBe("7");
    expect(normalisasiJumlahInput("0")).toBe("0");
    expect(normalisasiJumlahInput("00")).toBe("00");
    expect(normalisasiJumlahInput("0.5")).toBe("0.5");
  });
});

describe("isValidJumlahFormat", () => {
  it("menerima bilangan bulat positif", () => {
    expect(isValidJumlahFormat("1")).toBe(true);
    expect(isValidJumlahFormat("10")).toBe(true);
  });

  it("menerima desimal dengan titik atau koma", () => {
    expect(isValidJumlahFormat("0.5")).toBe(true);
    expect(isValidJumlahFormat("0,5")).toBe(true);
    expect(isValidJumlahFormat("1.25")).toBe(true);
  });

  it("menerima pecahan sederhana", () => {
    expect(isValidJumlahFormat("1/2")).toBe(true);
    expect(isValidJumlahFormat("3/4")).toBe(true);
  });

  it("menolak 0, angka negatif, atau teks acak", () => {
    expect(isValidJumlahFormat("0")).toBe(false);
    expect(isValidJumlahFormat("-1")).toBe(false);
    expect(isValidJumlahFormat("abc")).toBe(false);
    expect(isValidJumlahFormat("")).toBe(false);
  });
});

describe("normalisasiSatuan", () => {
  it("membersihkan spasi dan mengubah ke huruf kecil", () => {
    expect(normalisasiSatuan("  Tablet  ")).toBe("tablet");
    expect(normalisasiSatuan("Kapsul   Kecil")).toBe("kapsul kecil");
  });
});

describe("apakahSatuanSama", () => {
  it("membandingkan kesetaraan satuan secara konsisten", () => {
    expect(apakahSatuanSama("Tablet", " tablet ")).toBe(true);
    expect(apakahSatuanSama("STRIP", "strip")).toBe(true);
    expect(apakahSatuanSama("tablet", "strip")).toBe(false);
    expect(apakahSatuanSama("", "tablet")).toBe(false);
    expect(apakahSatuanSama(null, undefined)).toBe(false);
  });
});


