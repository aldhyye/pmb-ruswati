import { describe, it, expect } from "vitest";
import {
  bisaBooking,
  transisiStatus,
  parseHariBukaSet,
  BATAS_DAFTAR_TUNGGU,
  PESAN_DAFTAR_TUNGGU,
} from "../aturan";

describe("bisaBooking - Logika Murni Kelayakan Booking", () => {
  const HARI_INI = "2026-10-26"; // Senin (ISO: 1)

  it("menolak booking pada tanggal kemarin (LAMPAU)", () => {
    const hasil = bisaBooking({
      tanggal: "2026-10-25", // Minggu
      hariIni: HARI_INI,
    });
    expect(hasil.ok).toBe(false);
    if (!hasil.ok) {
      expect(hasil.alasan).toBe("LAMPAU");
      expect(hasil.pesan).toContain("sudah terlewat");
    }
  });

  it("menolak booking pada hari ini (HARI_INI)", () => {
    const hasil = bisaBooking({
      tanggal: HARI_INI,
      hariIni: HARI_INI,
    });
    expect(hasil.ok).toBe(false);
    if (!hasil.ok) {
      expect(hasil.alasan).toBe("HARI_INI");
      expect(hasil.pesan).toContain("mulai besok (H+1)");
    }
  });

  it("menerima booking besok H+1 (lolos normal tanpa daftar tunggu)", () => {
    const hasil = bisaBooking({
      tanggal: "2026-10-27", // Selasa (ISO: 2)
      hariIni: HARI_INI,
      hariBuka: "1,2,3,4,5,6",
      kuota: 10,
      terkonfirmasi: 3,
      menunggu: 2,
    });
    expect(hasil.ok).toBe(true);
    if (hasil.ok) {
      expect(hasil.daftarTunggu).toBe(false);
    }
  });

  it("menerima booking pada batas maksimal H+14 (lolos)", () => {
    // 2026-10-26 + 14 hari = 2026-11-09 (Senin, ISO: 1)
    const hasil = bisaBooking({
      tanggal: "2026-11-09",
      hariIni: HARI_INI,
      maksHari: 14,
      hariBuka: "1,2,3,4,5,6",
    });
    expect(hasil.ok).toBe(true);
  });

  it("menolak booking yang melebihi batas maksimal H+15 saat maksHari 14 (TERLALU_JAUH)", () => {
    // 2026-10-26 + 15 hari = 2026-11-10
    const hasil = bisaBooking({
      tanggal: "2026-11-10",
      hariIni: HARI_INI,
      maksHari: 14,
    });
    expect(hasil.ok).toBe(false);
    if (!hasil.ok) {
      expect(hasil.alasan).toBe("TERLALU_JAUH");
      expect(hasil.pesan).toContain("maksimal 14 hari");
    }
  });

  it("menolak booking pada hari Minggu saat hariBuka '1,2,3,4,5,6' (LIBUR_MINGGUAN)", () => {
    // 2026-11-01 adalah hari Minggu (ISO: 7)
    const hasil = bisaBooking({
      tanggal: "2026-11-01",
      hariIni: HARI_INI,
      hariBuka: "1,2,3,4,5,6",
    });
    expect(hasil.ok).toBe(false);
    if (!hasil.ok) {
      expect(hasil.alasan).toBe("LIBUR_MINGGUAN");
      expect(hasil.pesan).toContain("libur pada hari yang dipilih");
    }
  });

  it("menolak booking pada tanggal tutup klinik (TUTUP)", () => {
    const hasil = bisaBooking({
      tanggal: "2026-10-28", // Rabu (ISO: 3)
      hariIni: HARI_INI,
      tutup: true,
    });
    expect(hasil.ok).toBe(false);
    if (!hasil.ok) {
      expect(hasil.alasan).toBe("TUTUP");
      expect(hasil.pesan).toContain("tutup pada tanggal yang dipilih");
    }
  });

  it("menolak booking saat kursi pasti sudah memenuhi kuota (terkonfirmasi == kuota, PENUH)", () => {
    const hasil = bisaBooking({
      tanggal: "2026-10-28",
      hariIni: HARI_INI,
      kuota: 10,
      terkonfirmasi: 10,
      menunggu: 0,
    });
    expect(hasil.ok).toBe(false);
    if (!hasil.ok) {
      expect(hasil.alasan).toBe("PENUH");
      expect(hasil.pesan).toContain("sudah penuh");
    }
  });

  it("menerima booking sebagai daftar tunggu saat kuota terisi oleh MENUNGGU namun di bawah kuota + BATAS_DAFTAR_TUNGGU", () => {
    expect(BATAS_DAFTAR_TUNGGU).toBe(3);

    // 3 permintaan MENUNGGU pada kuota 3, belum ada kursi pasti -> pasien ke-4 masuk daftar tunggu
    const hasil = bisaBooking({
      tanggal: "2026-10-28",
      hariIni: HARI_INI,
      kuota: 3,
      terkonfirmasi: 0,
      menunggu: 3,
    });
    expect(hasil.ok).toBe(true);
    if (hasil.ok) {
      expect(hasil.daftarTunggu).toBe(true);
      expect(hasil.pesan).toBe(PESAN_DAFTAR_TUNGGU);
    }

    // Batas terakhir slot daftar tunggu (total = kuota + BATAS_DAFTAR_TUNGGU - 1)
    const hasilSlotTerakhir = bisaBooking({
      tanggal: "2026-10-28",
      hariIni: HARI_INI,
      kuota: 3,
      terkonfirmasi: 1,
      menunggu: 4, // total 5 < 6
    });
    expect(hasilSlotTerakhir.ok).toBe(true);
    if (hasilSlotTerakhir.ok) {
      expect(hasilSlotTerakhir.daftarTunggu).toBe(true);
    }
  });

  it("menolak booking bila total (terkonfirmasi + menunggu) mencapai kuota + BATAS_DAFTAR_TUNGGU (PENUH)", () => {
    const hasil = bisaBooking({
      tanggal: "2026-10-28",
      hariIni: HARI_INI,
      kuota: 3,
      terkonfirmasi: 1,
      menunggu: 5, // total 6 == 3 + 3
    });
    expect(hasil.ok).toBe(false);
    if (!hasil.ok) {
      expect(hasil.alasan).toBe("PENUH");
      expect(hasil.pesan).toContain("penuh");
    }
  });

  it("menerima booking normal saat total masuk = kuota - 1 (lolos tanpa daftar tunggu)", () => {
    const hasil = bisaBooking({
      tanggal: "2026-10-28",
      hariIni: HARI_INI,
      kuota: 10,
      terkonfirmasi: 6,
      menunggu: 3,
    });
    expect(hasil.ok).toBe(true);
    if (hasil.ok) {
      expect(hasil.daftarTunggu).toBe(false);
    }
  });

  it("parseHariBukaSet memproses string dan array secara konsisten", () => {
    const set1 = parseHariBukaSet("1,2,3,4,5,6");
    expect(set1.has(1)).toBe(true);
    expect(set1.has(6)).toBe(true);
    expect(set1.has(7)).toBe(false);

    const set2 = parseHariBukaSet([1, 2, 7]);
    expect(set2.has(7)).toBe(true);
    expect(set2.has(3)).toBe(false);
  });
});

describe("transisiStatus - Validasi Perubahan Status Janji Temu", () => {
  const HARI_INI = "2026-10-26";

  it("Bidan dapat mengonfirmasi atau menolak janji temu MENUNGGU", () => {
    expect(transisiStatus("MENUNGGU", "DIKONFIRMASI", "BIDAN").ok).toBe(true);
    expect(transisiStatus("MENUNGGU", "DITOLAK", "BIDAN").ok).toBe(true);
  });

  it("Pasien TIDAK dapat mengonfirmasi atau menolak janji temu", () => {
    const resKonfirmasi = transisiStatus("MENUNGGU", "DIKONFIRMASI", "PASIEN");
    expect(resKonfirmasi.ok).toBe(false);
    if (!resKonfirmasi.ok) {
      expect(resKonfirmasi.alasan).toBe("HAK_AKSES");
    }

    const resTolak = transisiStatus("MENUNGGU", "DITOLAK", "PASIEN");
    expect(resTolak.ok).toBe(false);
    if (!resTolak.ok) {
      expect(resTolak.alasan).toBe("HAK_AKSES");
    }
  });

  it("Bidan dapat membatalkan kapan saja (MENUNGGU atau DIKONFIRMASI)", () => {
    expect(transisiStatus("MENUNGGU", "BATAL", "BIDAN").ok).toBe(true);
    expect(transisiStatus("DIKONFIRMASI", "BATAL", "BIDAN").ok).toBe(true);
  });

  it("Pasien membatalkan pada tanggal = hariIni ditolak", () => {
    const hasil = transisiStatus("MENUNGGU", "BATAL", "PASIEN", {
      tanggal: HARI_INI,
      hariIni: HARI_INI,
    });
    expect(hasil.ok).toBe(false);
    if (!hasil.ok) {
      expect(hasil.alasan).toBe("BATAL_HARI_H");
      expect(hasil.pesan).toContain("paling lambat H-1");
    }
  });

  it("Pasien membatalkan pada tanggal = hariIni+1 (H+1) lolos", () => {
    const hasil = transisiStatus("MENUNGGU", "BATAL", "PASIEN", {
      tanggal: "2026-10-27",
      hariIni: HARI_INI,
    });
    expect(hasil.ok).toBe(true);
  });

  it("Bidan dapat menandai DIKONFIRMASI menjadi SELESAI", () => {
    expect(transisiStatus("DIKONFIRMASI", "SELESAI", "BIDAN").ok).toBe(true);
  });

  it("Pasien tidak dapat menandai SELESAI", () => {
    expect(transisiStatus("DIKONFIRMASI", "SELESAI", "PASIEN").ok).toBe(false);
  });

  it("Status terminal (DITOLAK, SELESAI, BATAL) tidak dapat diubah lagi", () => {
    expect(transisiStatus("DITOLAK", "DIKONFIRMASI", "BIDAN").ok).toBe(false);
    expect(transisiStatus("SELESAI", "BATAL", "BIDAN").ok).toBe(false);
    expect(transisiStatus("BATAL", "MENUNGGU", "BIDAN").ok).toBe(false);
  });

  it("Transisi ke status yang sama ditolak", () => {
    expect(transisiStatus("MENUNGGU", "MENUNGGU", "BIDAN").ok).toBe(false);
  });
});
