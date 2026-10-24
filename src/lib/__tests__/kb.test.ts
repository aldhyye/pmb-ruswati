import { describe, it, expect } from "vitest";
import { hitungSaranTanggalKembali } from "../kb";

describe("hitungSaranTanggalKembali (KB)", () => {
  const tglKunjungan = "2026-10-24";

  it("Suntik 1 bulan disarankan +28 hari", () => {
    // 2026-10-24 + 28 hari = 2026-11-21 (Oktober ada 31 hari: 24+7=31, sisa 21 di Nov)
    const res = hitungSaranTanggalKembali("Suntik 1 bulan", tglKunjungan, "ULANG");
    expect(res).toBe("2026-11-21");
  });

  it("Suntik 3 bulan disarankan +84 hari", () => {
    // 2026-10-24 + 84 hari = 2027-01-16
    const res = hitungSaranTanggalKembali("Suntik 3 bulan", tglKunjungan, "BARU");
    expect(res).toBe("2027-01-16");
  });

  it("Pil disarankan +28 hari", () => {
    const res = hitungSaranTanggalKembali("Pil", tglKunjungan, "ULANG");
    expect(res).toBe("2026-11-21");
  });

  it("Metode Implan, IUD, Kondom, dan Lainnya menghasilkan null", () => {
    expect(hitungSaranTanggalKembali("Implan", tglKunjungan)).toBeNull();
    expect(hitungSaranTanggalKembali("IUD", tglKunjungan)).toBeNull();
    expect(hitungSaranTanggalKembali("Kondom", tglKunjungan)).toBeNull();
    expect(hitungSaranTanggalKembali("Lainnya", tglKunjungan)).toBeNull();
  });

  it("Status akseptor CABUT menghasilkan null", () => {
    expect(
      hitungSaranTanggalKembali("Implan", tglKunjungan, "CABUT"),
    ).toBeNull();
    expect(
      hitungSaranTanggalKembali("Suntik 1 bulan", tglKunjungan, "CABUT"),
    ).toBeNull();
  });
});
