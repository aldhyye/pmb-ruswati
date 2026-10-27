import { describe, it, expect, vi, beforeEach } from "vitest";
import { getBerandaPerluPerhatian } from "../perlu-perhatian";
import { validasiTanggalJadwal } from "@/lib/waktu-wib";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    medicine: {
      findMany: vi.fn(),
    },
    appointment: {
      findMany: vi.fn(),
      count: vi.fn(),
    },
    profile: {
      count: vi.fn(),
    },
  },
}));

import { prisma } from "@/lib/prisma";

describe("getBerandaPerluPerhatian - Panel Perlu Perhatian Beranda", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("menyusun butir sesuai urutan prioritas: obat kedaluwarsa/habis (1), janji menunggu (2), akun belum tertaut (3), hampir exp (4), menipis (5)", async () => {
    vi.mocked(prisma.medicine.findMany).mockResolvedValue([
      {
        id: "med-1",
        nama: "Paracetamol",
        satuan: "tablet",
        batasMinimum: 10,
        batches: [
          // Sisa 5 (< 10) -> stok menipis (prioritas 5)
          { kedaluwarsa: new Date("2099-01-01"), jumlahSisa: 5 },
        ],
      },
      {
        id: "med-2",
        nama: "Amoksisilin",
        satuan: "kapsul",
        batasMinimum: 10,
        batches: [
          // 2 sisa kedaluwarsa -> kedaluwarsa (prioritas 1)
          { kedaluwarsa: new Date("2020-01-01"), jumlahSisa: 2 },
        ],
      },
    ] as unknown as Awaited<ReturnType<typeof prisma.medicine.findMany>>);

    vi.mocked(prisma.appointment.count).mockResolvedValue(4);
    vi.mocked(prisma.profile.count).mockResolvedValue(2);

    const items = await getBerandaPerluPerhatian();

    expect(items.length).toBeLessThanOrEqual(5);

    // Cek urutan prioritas
    expect(items[0].prioritas).toBe(1);
    expect(items[0].judul).toBe("Amoksisilin");

    expect(items[1].prioritas).toBe(2);
    expect(items[1].judul).toBe("4 janji menunggu konfirmasi");
    expect(items[1].href).toContain("/bidan/jadwal");
    expect(items[1].href).toContain("status=menunggu");

    expect(items[2].prioritas).toBe(3);
    expect(items[2].judul).toBe("2 akun belum ditautkan");
    expect(items[2].href).toContain("/bidan/akun-pasien");

    expect(items[3].prioritas).toBe(5);
    expect(items[3].judul).toBe("Paracetamol");
  });

  it("tidak menampilkan janji menunggu dan akun belum tertaut bila jumlahnya 0", async () => {
    vi.mocked(prisma.medicine.findMany).mockResolvedValue(
      [] as unknown as Awaited<ReturnType<typeof prisma.medicine.findMany>>,
    );
    vi.mocked(prisma.appointment.count).mockResolvedValue(0);
    vi.mocked(prisma.profile.count).mockResolvedValue(0);

    const items = await getBerandaPerluPerhatian();
    expect(items).toEqual([]);
  });

  it("membatasi maksimal 5 butir meskipun banyak obat mendesak", async () => {
    vi.mocked(prisma.medicine.findMany).mockResolvedValue([
      { id: "m1", nama: "Obat 1", satuan: "tab", batasMinimum: 10, batches: [{ kedaluwarsa: new Date("2020-01-01"), jumlahSisa: 1 }] },
      { id: "m2", nama: "Obat 2", satuan: "tab", batasMinimum: 10, batches: [{ kedaluwarsa: new Date("2020-01-01"), jumlahSisa: 1 }] },
      { id: "m3", nama: "Obat 3", satuan: "tab", batasMinimum: 10, batches: [{ kedaluwarsa: new Date("2020-01-01"), jumlahSisa: 1 }] },
      { id: "m4", nama: "Obat 4", satuan: "tab", batasMinimum: 10, batches: [{ kedaluwarsa: new Date("2020-01-01"), jumlahSisa: 1 }] },
      { id: "m5", nama: "Obat 5", satuan: "tab", batasMinimum: 10, batches: [{ kedaluwarsa: new Date("2020-01-01"), jumlahSisa: 1 }] },
      { id: "m6", nama: "Obat 6", satuan: "tab", batasMinimum: 10, batches: [{ kedaluwarsa: new Date("2020-01-01"), jumlahSisa: 1 }] },
    ] as unknown as Awaited<ReturnType<typeof prisma.medicine.findMany>>);
    vi.mocked(prisma.appointment.count).mockResolvedValue(10);
    vi.mocked(prisma.profile.count).mockResolvedValue(5);

    const items = await getBerandaPerluPerhatian();
    expect(items.length).toBe(5);
  });

  it("tautan janji menunggu mengarah ke tanggal janji spesifik (bukan hari ini) dengan status menunggu terfilter", async () => {
    vi.mocked(prisma.medicine.findMany).mockResolvedValue([]);
    vi.mocked(prisma.profile.count).mockResolvedValue(0);

    // Janji menunggu di hari Senin minggu depan: 2026-11-02
    vi.mocked(prisma.appointment.findMany).mockResolvedValue([
      { id: "apt-1", tanggal: new Date("2026-11-02T00:00:00.000Z") },
      { id: "apt-2", tanggal: new Date("2026-11-02T00:00:00.000Z") },
    ] as unknown as Awaited<ReturnType<typeof prisma.appointment.findMany>>);

    const items = await getBerandaPerluPerhatian();
    expect(items.length).toBe(1);
    expect(items[0].jenis).toBe("JANJI_MENUNGGU");
    expect(items[0].judul).toBe("2 janji menunggu konfirmasi");
    expect(items[0].href).toBe("/bidan/jadwal?tanggal=2026-11-02&status=menunggu&kembali=%2Fbidan");
  });

  it("jika ada janji di beberapa tanggal berbeda, tautan ringkasan mengarah ke tanggal terdekat dan daftar per tanggal tersedia", async () => {
    vi.mocked(prisma.medicine.findMany).mockResolvedValue([]);
    vi.mocked(prisma.profile.count).mockResolvedValue(0);

    // 2 janji di 2026-11-02, 1 janji di 2026-11-05
    vi.mocked(prisma.appointment.findMany).mockResolvedValue([
      { id: "apt-1", tanggal: new Date("2026-11-02T00:00:00.000Z") },
      { id: "apt-2", tanggal: new Date("2026-11-02T00:00:00.000Z") },
      { id: "apt-3", tanggal: new Date("2026-11-05T00:00:00.000Z") },
    ] as unknown as Awaited<ReturnType<typeof prisma.appointment.findMany>>);

    const items = await getBerandaPerluPerhatian();
    expect(items.length).toBe(1);
    const item = items[0];
    expect(item.judul).toBe("3 janji menunggu konfirmasi");
    // Tautan ringkasan mengarah ke tanggal terdekat
    expect(item.href).toBe("/bidan/jadwal?tanggal=2026-11-02&status=menunggu&kembali=%2Fbidan");
    // Daftar tanggal tersedia untuk diklik masing-masing
    expect(item.daftarTanggal).toBeDefined();
    expect(item.daftarTanggal?.length).toBe(2);
    expect(item.daftarTanggal?.[0].tanggalYmd).toBe("2026-11-02");
    expect(item.daftarTanggal?.[0].jumlah).toBe(2);
    expect(item.daftarTanggal?.[1].tanggalYmd).toBe("2026-11-05");
    expect(item.daftarTanggal?.[1].jumlah).toBe(1);
  });
});

describe("validasiTanggalJadwal - Validasi Server Tanggal Jadwal & Penanganan Zona Asia/Jakarta", () => {
  it("format salah, string kosong, atau input jahat otomatis jatuh ke hari ini (Asia/Jakarta) tanpa error", () => {
    const fixedNow = new Date("2026-10-27T10:00:00.000Z"); // Jam 17.00 WIB tanggal 27 Okt 2026
    expect(validasiTanggalJadwal(undefined, fixedNow)).toBe("2026-10-27");
    expect(validasiTanggalJadwal("", fixedNow)).toBe("2026-10-27");
    expect(validasiTanggalJadwal("<script>alert(1)</script>", fixedNow)).toBe("2026-10-27");
    expect(validasiTanggalJadwal("../../../etc/passwd", fixedNow)).toBe("2026-10-27");
    expect(validasiTanggalJadwal("2026-02-30", fixedNow)).toBe("2026-10-27"); // 30 Feb tidak ada
    expect(validasiTanggalJadwal("1900-01-01", fixedNow)).toBe("2026-10-27"); // Di luar rentang masuk akal
    expect(validasiTanggalJadwal("3000-01-01", fixedNow)).toBe("2026-10-27");
  });

  it("tanggal valid dalam rentang masuk akal dipertahankan persis YYYY-MM-DD", () => {
    expect(validasiTanggalJadwal("2026-11-02")).toBe("2026-11-02");
    expect(validasiTanggalJadwal("2026-12-31")).toBe("2026-12-31");
  });

  it("perhitungan hari ini tepat di zona Asia/Jakarta pada jam 00.00 sampai 06.59 WIB (saat UTC masih hari kemarin)", () => {
    // 01.30 WIB tanggal 28 Okt 2026 -> di UTC masih jam 18.30 tanggal 27 Okt 2026
    const earlyMorningWib = new Date("2026-10-27T18:30:00.000Z");
    const result = validasiTanggalJadwal(undefined, earlyMorningWib);
    expect(result).toBe("2026-10-28");
  });
});

