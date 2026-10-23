import { describe, it, expect } from "vitest";
import { hitungImt, kategoriImt, isRisikoKek } from "../anthropometry";

describe("Logika Antropometri PMB Ruswati", () => {
  describe("hitungImt", () => {
    it("menghitung IMT dengan pembulatan 1 desimal sesuai spesifikasi", () => {
      expect(hitungImt(60, 160)).toBe(23.4);
      expect(hitungImt(52, 155)).toBe(21.6);
      expect(hitungImt(70, 150)).toBe(31.1);
      expect(hitungImt(45, 158)).toBe(18.0);
    });

    it("mengembalikan null bila input kosong atau tidak valid", () => {
      expect(hitungImt("", 160)).toBeNull();
      expect(hitungImt(60, "")).toBeNull();
      expect(hitungImt(null, 160)).toBeNull();
      expect(hitungImt(60, undefined)).toBeNull();
      expect(hitungImt(0, 160)).toBeNull();
      expect(hitungImt(60, 0)).toBeNull();
      expect(hitungImt(-50, 160)).toBeNull();
      expect(hitungImt("abc", 160)).toBeNull();
    });
  });

  describe("kategoriImt", () => {
    it("mengelompokkan kategori IMT sesuai batas batas tepat yang ditentukan", () => {
      expect(kategoriImt(18.4)).toBe("Kurus");
      expect(kategoriImt(18.5)).toBe("Normal");
      expect(kategoriImt(25.0)).toBe("Normal");
      expect(kategoriImt(25.1)).toBe("Gemuk");
      expect(kategoriImt(27.0)).toBe("Gemuk");
      expect(kategoriImt(27.1)).toBe("Obesitas");
    });
  });

  describe("isRisikoKek", () => {
    it("memicu risiko KEK bila LILA < 23,5 cm dan tidak memicu bila tepat 23,5 cm", () => {
      expect(isRisikoKek(23.4)).toBe(true);
      expect(isRisikoKek(22.0)).toBe(true);
      expect(isRisikoKek(23.5)).toBe(false);
      expect(isRisikoKek(25.0)).toBe(false);
      expect(isRisikoKek("")).toBe(false);
      expect(isRisikoKek(null)).toBe(false);
    });
  });
});
