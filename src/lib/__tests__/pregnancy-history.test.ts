import { describe, it, expect } from "vitest";
import { pregnancyHistorySchema } from "../validation/riwayat-kehamilan";

describe("Validasi Riwayat Kehamilan & Persalinan (Discriminated Union)", () => {
  it("Keguguran hanya dengan tahun LOLOS", () => {
    const res = pregnancyHistorySchema.safeParse({
      tahun: "2022",
      hasil: "KEGUGURAN",
    });

    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.hasil).toBe("KEGUGURAN");
      expect(res.data.tahun).toBe("2022");
    }
  });

  it("Keguguran dengan cara persalinan atau penolong terisi dibersihkan menjadi kosong", () => {
    const res = pregnancyHistorySchema.safeParse({
      tahun: "2021",
      hasil: "KEGUGURAN",
      caraPersalinan: "NORMAL",
      penolong: "BIDAN",
      beratLahirGram: "3000",
      kembar: true,
    });

    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.caraPersalinan).toBeUndefined();
      expect(res.data.penolong).toBeUndefined();
      expect(res.data.beratLahirGram).toBeUndefined();
      expect(res.data.kembar).toBeUndefined();
    }
  });

  it("string kosong \"\" pada field opsional LOLOS", () => {
    const res = pregnancyHistorySchema.safeParse({
      tahun: "2023",
      hasil: "LAHIR_MATI",
      usiaKehamilanMinggu: "",
      beratLahirGram: "",
      caraPersalinan: "NORMAL",
      penolong: "BIDAN",
      masalah: "",
    });

    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.usiaKehamilanMinggu).toBeUndefined();
      expect(res.data.beratLahirGram).toBeUndefined();
      expect(res.data.masalah).toBeUndefined();
    }
  });

  it("Lahir hidup tanpa cara persalinan DITOLAK", () => {
    const res = pregnancyHistorySchema.safeParse({
      tahun: "2023",
      hasil: "LAHIR_HIDUP",
      beratLahirGram: "3200",
      penolong: "BIDAN",
    });

    expect(res.success).toBe(false);
    if (!res.success) {
      const issue = res.error.issues.find((i) =>
        i.path.includes("caraPersalinan"),
      );
      expect(issue).toBeDefined();
    }
  });

  it("Lahir hidup tanpa berat lahir DITOLAK", () => {
    const res = pregnancyHistorySchema.safeParse({
      tahun: "2023",
      hasil: "LAHIR_HIDUP",
      caraPersalinan: "NORMAL",
      penolong: "BIDAN",
    });

    expect(res.success).toBe(false);
    if (!res.success) {
      const issue = res.error.issues.find((i) =>
        i.path.includes("beratLahirGram"),
      );
      expect(issue).toBeDefined();
    }
  });

  it("Lahir hidup tanpa penolong DITOLAK", () => {
    const res = pregnancyHistorySchema.safeParse({
      tahun: "2023",
      hasil: "LAHIR_HIDUP",
      beratLahirGram: "3200",
      caraPersalinan: "NORMAL",
    });

    expect(res.success).toBe(false);
    if (!res.success) {
      const issue = res.error.issues.find((i) => i.path.includes("penolong"));
      expect(issue).toBeDefined();
    }
  });

  it("Lahir mati tanpa berat lahir, cara persalinan, dan penolong LOLOS", () => {
    const res = pregnancyHistorySchema.safeParse({
      tahun: "2022",
      hasil: "LAHIR_MATI",
    });

    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.beratLahirGram).toBeUndefined();
      expect(res.data.caraPersalinan).toBeUndefined();
      expect(res.data.penolong).toBeUndefined();
    }
  });

  it("Lahir mati dengan cara persalinan dan penolong tetap LOLOS", () => {
    const res = pregnancyHistorySchema.safeParse({
      tahun: "2022",
      hasil: "LAHIR_MATI",
      caraPersalinan: "NORMAL",
      penolong: "BIDAN",
    });

    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.caraPersalinan).toBe("NORMAL");
      expect(res.data.penolong).toBe("BIDAN");
    }
  });

  it("tahun masa depan DITOLAK", () => {
    const nextYear = new Date().getFullYear() + 1;
    const res = pregnancyHistorySchema.safeParse({
      tahun: String(nextYear),
      hasil: "LAHIR_HIDUP",
      beratLahirGram: "3000",
      caraPersalinan: "NORMAL",
      penolong: "BIDAN",
    });

    expect(res.success).toBe(false);
    if (!res.success) {
      const issue = res.error.issues.find((i) => i.path.includes("tahun"));
      expect(issue).toBeDefined();
      expect(issue?.message).toContain("tidak boleh melewati tahun berjalan");
    }
  });

  it("tahun sebelum tahun lahir pasien DITOLAK", () => {
    const res = pregnancyHistorySchema.safeParse({
      tahun: "1990",
      hasil: "LAHIR_HIDUP",
      beratLahirGram: "3000",
      caraPersalinan: "NORMAL",
      penolong: "BIDAN",
      tahunLahirPasien: 1995,
    });

    expect(res.success).toBe(false);
    if (!res.success) {
      const issue = res.error.issues.find((i) => i.path.includes("tahun"));
      expect(issue).toBeDefined();
      expect(issue?.message).toContain(
        "tidak boleh lebih awal dari tahun lahir pasien",
      );
    }
  });
});
