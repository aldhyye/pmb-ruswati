import { describe, it, expect } from "vitest";
import { patientSchema } from "../validation/patient";
import { hitungUsiaTahun } from "../format";
import { getTodayJakartaYmd } from "../pregnancy";

describe("Validasi Pasien & Nama Orang Tua", () => {
  it("menghitung usia tahun dengan akurat terhadap tanggal acuan", () => {
    // Reference: 2026-10-24
    expect(hitungUsiaTahun("2021-10-25", "2026-10-24")).toBe(4); // Belum 5 tahun
    expect(hitungUsiaTahun("2021-10-24", "2026-10-24")).toBe(5); // Tepat 5 tahun
    expect(hitungUsiaTahun("2023-01-01", "2026-10-24")).toBe(3);
    expect(hitungUsiaTahun("2000-05-15", "2026-10-24")).toBe(26);
  });

  it("menolak pasien di bawah 5 tahun bila nama orang tua kosong", () => {
    const todayYmd = getTodayJakartaYmd();
    const [y, m, d] = todayYmd.split("-").map(Number);
    // 3 tahun lalu
    const balitaBirth = `${y - 3}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

    const res = patientSchema.safeParse({
      nama: "Ananda Siti",
      tanggalLahir: balitaBirth,
      jenisKelamin: "PEREMPUAN",
      alamat: "Jl. Melati No. 12",
      namaOrangTua: "",
    });

    expect(res.success).toBe(false);
    if (!res.success) {
      const issue = res.error.issues.find((i) => i.path.includes("namaOrangTua"));
      expect(issue).toBeDefined();
      expect(issue?.message).toContain("Nama orang tua atau wali wajib diisi");
    }
  });

  it("menerima pasien di bawah 5 tahun bila nama orang tua diisi", () => {
    const todayYmd = getTodayJakartaYmd();
    const [y, m, d] = todayYmd.split("-").map(Number);
    const balitaBirth = `${y - 2}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

    const res = patientSchema.safeParse({
      nama: "Ananda Siti",
      tanggalLahir: balitaBirth,
      jenisKelamin: "PEREMPUAN",
      alamat: "Jl. Melati No. 12",
      namaOrangTua: "Ibu Nurhayati",
    });

    expect(res.success).toBe(true);
  });

  it("menerima pasien 5 tahun ke atas tanpa nama orang tua (opsional)", () => {
    const todayYmd = getTodayJakartaYmd();
    const [y, m, d] = todayYmd.split("-").map(Number);
    const adultBirth = `${y - 25}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

    const res = patientSchema.safeParse({
      nama: "Siti Rahmawati",
      tanggalLahir: adultBirth,
      jenisKelamin: "PEREMPUAN",
      alamat: "Jl. Melati No. 12",
      namaOrangTua: "",
    });

    expect(res.success).toBe(true);
  });

  it("menolak tanggal lahir di masa depan", () => {
    const todayYmd = getTodayJakartaYmd();
    const [y, m, d] = todayYmd.split("-").map(Number);
    // Besok
    const tomorrow = new Date(Date.UTC(y, m - 1, d + 1));
    const tomorrowYmd = tomorrow.toISOString().split("T")[0];

    const res = patientSchema.safeParse({
      nama: "Bayi Masa Depan",
      tanggalLahir: tomorrowYmd,
      jenisKelamin: "PEREMPUAN",
      alamat: "Jl. Mawar No. 1",
      namaOrangTua: "Ibu A",
    });

    expect(res.success).toBe(false);
    if (!res.success) {
      const issue = res.error.issues.find((i) => i.path.includes("tanggalLahir"));
      expect(issue).toBeDefined();
      expect(issue?.message).toContain("tidak boleh di masa depan");
    }
  });
});
