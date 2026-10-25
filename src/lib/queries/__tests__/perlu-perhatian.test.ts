import { describe, it, expect, vi, beforeEach } from "vitest";
import { getBerandaPerluPerhatian } from "../perlu-perhatian";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    medicine: {
      findMany: vi.fn(),
    },
    appointment: {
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
    expect(items[1].href).toContain("/bidan/jadwal?status=menunggu");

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
});
