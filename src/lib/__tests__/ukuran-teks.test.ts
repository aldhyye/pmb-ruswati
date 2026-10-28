import { describe, it, expect } from "vitest";
import {
  bacaUkuranTeks,
  bacaUkuranTeksDariCookie,
  buatTeksCookieUkuranTeks,
  KUNCI_UKURAN_TEKS,
} from "../ukuran-teks";

describe("Preferensi ukuran teks (pembaca aman)", () => {
  it("hanya 'besar' yang menghasilkan Besar; semua nilai lain jatuh ke Normal", () => {
    expect(bacaUkuranTeks("besar")).toBe("besar");
    for (const rusak of [undefined, null, "", "BESAR", "Besar ", "huge", 1, {}, [], true]) {
      expect(bacaUkuranTeks(rusak)).toBe("normal");
    }
  });

  it("membaca nilai dari string cookie, termasuk di antara cookie lain", () => {
    expect(bacaUkuranTeksDariCookie(`a=1; ${KUNCI_UKURAN_TEKS}=besar; b=2`)).toBe("besar");
    expect(bacaUkuranTeksDariCookie(`${KUNCI_UKURAN_TEKS}=normal`)).toBe("normal");
  });

  it("cookie kosong, tidak ada, atau rusak menghasilkan Normal tanpa galat", () => {
    expect(bacaUkuranTeksDariCookie(undefined)).toBe("normal");
    expect(bacaUkuranTeksDariCookie(null)).toBe("normal");
    expect(bacaUkuranTeksDariCookie("")).toBe("normal");
    expect(bacaUkuranTeksDariCookie("a=1; b=2")).toBe("normal");
    expect(bacaUkuranTeksDariCookie(`${KUNCI_UKURAN_TEKS}=%E0%A4%A`)).toBe("normal");
    expect(bacaUkuranTeksDariCookie(`${KUNCI_UKURAN_TEKS}`)).toBe("normal");
  });

  it("teks cookie yang dibuat memakai path=/, masa berlaku, dan nilai tervalidasi", () => {
    const teks = buatTeksCookieUkuranTeks("besar");
    expect(teks).toContain(`${KUNCI_UKURAN_TEKS}=besar`);
    expect(teks).toContain("path=/");
    expect(teks).toContain("max-age=");
    expect(teks).toContain("SameSite=Lax");
    // nilai di luar tipe dinormalkan, bukan ditulis mentah
    expect(buatTeksCookieUkuranTeks("x" as never)).toContain(`${KUNCI_UKURAN_TEKS}=normal`);
  });
});
