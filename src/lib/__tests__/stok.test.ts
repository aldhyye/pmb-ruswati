import { describe, it, expect } from "vitest";
import {
  statusStok,
  statusKedaluwarsa,
  alokasiFefo,
  HARI_PERINGATAN_KEDALUWARSA,
  StokTidakCukupError,
  hitungStokTersedia,
  hitungStokKedaluwarsa,
  kedaluwarsaTerdekat,
} from "@/lib/stok";

describe("statusStok", () => {
  it("mengembalikan 'habis' jika stok tersedia 0 atau negatif", () => {
    expect(statusStok(0, 10)).toBe("habis");
    expect(statusStok(-5, 10)).toBe("habis");
  });

  it("mengembalikan 'menipis' jika stok tersedia <= batasMinimum dan > 0", () => {
    expect(statusStok(10, 10)).toBe("menipis");
    expect(statusStok(5, 10)).toBe("menipis");
    expect(statusStok(1, 10)).toBe("menipis");
  });

  it("mengembalikan 'aman' jika stok tersedia > batasMinimum", () => {
    expect(statusStok(11, 10)).toBe("aman");
    expect(statusStok(100, 10)).toBe("aman");
  });

  it("memenuhi spesifikasi: 0 -> habis; 5 batas 10 -> menipis; 10 batas 10 -> menipis; 11 -> aman; batas 0 dan stok 3 -> aman", () => {
    expect(statusStok(0, 10)).toBe("habis");
    expect(statusStok(5, 10)).toBe("menipis");
    expect(statusStok(10, 10)).toBe("menipis");
    expect(statusStok(11, 10)).toBe("aman");
    expect(statusStok(3, 0)).toBe("aman");
  });
});

describe("statusKedaluwarsa", () => {
  const hariIni = "2026-10-24";

  it("memiliki konstanta HARI_PERINGATAN_KEDALUWARSA bernilai 30", () => {
    expect(HARI_PERINGATAN_KEDALUWARSA).toBe(30);
  });

  it("mengembalikan 'aman' jika tanpa tanggal kedaluwarsa", () => {
    expect(statusKedaluwarsa(null, hariIni)).toBe("aman");
    expect(statusKedaluwarsa(undefined, hariIni)).toBe("aman");
  });

  it("mengembalikan 'kedaluwarsa' jika tanggal lebih awal dari hari ini", () => {
    expect(statusKedaluwarsa("2026-10-23", hariIni)).toBe("kedaluwarsa");
    expect(statusKedaluwarsa("2025-12-31", hariIni)).toBe("kedaluwarsa");
  });

  it("mengembalikan 'hampir' jika dalam 30 hari ke depan", () => {
    // Hari ini (0 hari)
    expect(statusKedaluwarsa("2026-10-24", hariIni)).toBe("hampir");
    // 10 hari ke depan
    expect(statusKedaluwarsa("2026-11-03", hariIni)).toBe("hampir");
    // Tepat 30 hari (24 Okt + 30 hari = 23 Nov 2026)
    expect(statusKedaluwarsa("2026-11-23", hariIni)).toBe("hampir");
  });

  it("mengembalikan 'aman' jika lebih dari 30 hari ke depan", () => {
    // 31 hari ke depan = 24 Nov 2026
    expect(statusKedaluwarsa("2026-11-24", hariIni)).toBe("aman");
    expect(statusKedaluwarsa("2027-01-01", hariIni)).toBe("aman");
  });

  it("memakai zona Asia/Jakarta secara bawaan bila parameter hariIni tidak diberikan", () => {
    // Menguji bahwa fungsi dapat dipanggil tanpa melempar galat
    expect(() => statusKedaluwarsa("2099-01-01")).not.toThrow();
  });
});

describe("alokasiFefo", () => {
  const hariIni = "2026-10-24";

  it("mengalokasikan dua batch (B kedaluwarsa 2026-12-01 sisa 50; A kedaluwarsa 2027-01-01 sisa 100), ambil 120 -> B 50 dan A 70", () => {
    const batches = [
      { id: "A", kedaluwarsa: "2027-01-01", jumlahSisa: 100 },
      { id: "B", kedaluwarsa: "2026-12-01", jumlahSisa: 50 },
    ];

    const hasil = alokasiFefo(batches, 120, hariIni);
    expect(hasil).toEqual([
      { batchId: "B", ambil: 50 },
      { batchId: "A", ambil: 70 },
    ]);
  });

  it("mengambil 50 dari batch B saja bila kebutuhan cukup dari batch terdekat", () => {
    const batches = [
      { id: "A", kedaluwarsa: "2027-01-01", jumlahSisa: 100 },
      { id: "B", kedaluwarsa: "2026-12-01", jumlahSisa: 50 },
    ];

    const hasil = alokasiFefo(batches, 50, hariIni);
    expect(hasil).toEqual([{ batchId: "B", ambil: 50 }]);
  });

  it("melewati batch yang sudah kedaluwarsa", () => {
    const batches = [
      { id: "EXP", kedaluwarsa: "2026-10-20", jumlahSisa: 40 },
      { id: "VALID", kedaluwarsa: "2026-12-01", jumlahSisa: 30 },
    ];

    const hasil = alokasiFefo(batches, 20, hariIni);
    expect(hasil).toEqual([{ batchId: "VALID", ambil: 20 }]);
  });

  it("meletakkan batch tanpa tanggal di paling akhir", () => {
    const batches = [
      { id: "NO_EXP", kedaluwarsa: null, jumlahSisa: 50 },
      { id: "EXP_LATER", kedaluwarsa: "2027-05-01", jumlahSisa: 30 },
      { id: "EXP_SOON", kedaluwarsa: "2026-11-15", jumlahSisa: 20 },
    ];

    const hasil = alokasiFefo(batches, 60, hariIni);
    expect(hasil).toEqual([
      { batchId: "EXP_SOON", ambil: 20 },
      { batchId: "EXP_LATER", ambil: 30 },
      { batchId: "NO_EXP", ambil: 10 },
    ]);
  });

  it("melempar galat dengan jumlah tersedia jika stok kurang", () => {
    const batches = [
      { id: "EXP", kedaluwarsa: "2026-10-01", jumlahSisa: 100 }, // kedaluwarsa
      { id: "B1", kedaluwarsa: "2026-12-01", jumlahSisa: 25 },
    ];

    expect(() => alokasiFefo(batches, 50, hariIni)).toThrowError(
      StokTidakCukupError,
    );

    try {
      alokasiFefo(batches, 50, hariIni);
    } catch (e) {
      const err = e as StokTidakCukupError;
      expect(err.tersedia).toBe(25);
      expect(err.diminta).toBe(50);
      expect(err.message).toContain("Stok tidak cukup");
    }
  });

  it("lolos bila jumlah yang diambil pas habis dengan total stok", () => {
    const batches = [
      { id: "B1", kedaluwarsa: "2026-12-01", jumlahSisa: 30 },
      { id: "B2", kedaluwarsa: "2027-01-01", jumlahSisa: 20 },
    ];

    const hasil = alokasiFefo(batches, 50, hariIni);
    expect(hasil).toEqual([
      { batchId: "B1", ambil: 30 },
      { batchId: "B2", ambil: 20 },
    ]);
  });

  it("menolak jumlah 0 atau negatif", () => {
    const batches = [{ id: "B1", kedaluwarsa: "2026-12-01", jumlahSisa: 50 }];
    expect(() => alokasiFefo(batches, 0, hariIni)).toThrow();
    expect(() => alokasiFefo(batches, -10, hariIni)).toThrow();
  });
});

describe("helper agregasi stok", () => {
  const hariIni = "2026-10-24";
  const batches = [
    { id: "B1", kedaluwarsa: "2026-10-20", jumlahSisa: 40 }, // kedaluwarsa
    { id: "B2", kedaluwarsa: "2026-11-20", jumlahSisa: 60 },
    { id: "B3", kedaluwarsa: "2027-01-01", jumlahSisa: 50 },
    { id: "B4", kedaluwarsa: null, jumlahSisa: 10 },
  ];

  it("hitungStokTersedia hanya menghitung batch valid belum kedaluwarsa", () => {
    // B2 (60) + B3 (50) + B4 (10) = 120
    expect(hitungStokTersedia(batches, hariIni)).toBe(120);
  });

  it("hitungStokKedaluwarsa menghitung sisa batch yang sudah kedaluwarsa", () => {
    // B1 (40)
    expect(hitungStokKedaluwarsa(batches, hariIni)).toBe(40);
  });

  it("kedaluwarsaTerdekat mengembalikan tanggal terdekat dari batch valid", () => {
    const terdekat = kedaluwarsaTerdekat(batches, hariIni);
    expect(terdekat).toBeInstanceOf(Date);
    expect(terdekat?.toISOString().split("T")[0]).toBe("2026-11-20");
  });
});
