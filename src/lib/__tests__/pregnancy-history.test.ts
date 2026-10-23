import { describe, it, expect } from "vitest";
import { pregnancyHistorySchema } from "../validation/riwayat-kehamilan";

describe("Validasi Riwayat Kehamilan & Persalinan", () => {
  it("menerima data riwayat lahir hidup yang valid", () => {
    const res = pregnancyHistorySchema.safeParse({
      tahun: "2022",
      hasil: "LAHIR_HIDUP",
      usiaKehamilanMinggu: "39",
      kembar: false,
      beratLahirGram: "3200",
      caraPersalinan: "NORMAL",
      penolong: "BIDAN",
      masalah: "Tidak ada penyulit",
      tahunLahirPasien: 1995,
    });

    expect(res.success).toBe(true);
  });

  it("menolak tahun yang melebihi tahun berjalan", () => {
    const nextYear = new Date().getFullYear() + 1;
    const res = pregnancyHistorySchema.safeParse({
      tahun: String(nextYear),
      hasil: "LAHIR_HIDUP",
      tahunLahirPasien: 1995,
    });

    expect(res.success).toBe(false);
    if (!res.success) {
      const issue = res.error.issues.find((i) => i.path.includes("tahun"));
      expect(issue).toBeDefined();
      expect(issue?.message).toContain("tidak boleh melewati tahun berjalan");
    }
  });

  it("menolak tahun yang lebih awal dari tahun lahir pasien", () => {
    const res = pregnancyHistorySchema.safeParse({
      tahun: "1990",
      hasil: "LAHIR_HIDUP",
      tahunLahirPasien: 1995,
    });

    expect(res.success).toBe(false);
    if (!res.success) {
      const issue = res.error.issues.find((i) => i.path.includes("tahun"));
      expect(issue).toBeDefined();
      expect(issue?.message).toContain("tidak boleh lebih awal dari tahun lahir pasien");
    }
  });

  it("menolak berat lahir di luar rentang 200 - 7000 gram", () => {
    const res = pregnancyHistorySchema.safeParse({
      tahun: "2020",
      hasil: "LAHIR_HIDUP",
      beratLahirGram: "150",
      tahunLahirPasien: 1995,
    });

    expect(res.success).toBe(false);
    if (!res.success) {
      const issue = res.error.issues.find((i) => i.path.includes("beratLahirGram"));
      expect(issue).toBeDefined();
      expect(issue?.message).toContain("antara 200 - 7000 gram");
    }
  });

  it("menerima keguguran tanpa data berat lahir dan persalinan", () => {
    const res = pregnancyHistorySchema.safeParse({
      tahun: "2021",
      hasil: "KEGUGURAN",
      usiaKehamilanMinggu: "10",
      tahunLahirPasien: 1995,
    });

    expect(res.success).toBe(true);
  });
});
