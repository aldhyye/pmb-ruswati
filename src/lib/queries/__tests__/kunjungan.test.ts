import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    medicalRecord: {
      count: vi.fn(),
      findMany: vi.fn(),
    },
    $queryRaw: vi.fn(),
  },
}));

vi.mock("../kunjungan-raw", () => ({
  getKunjunganIdsWithAgeFilter: vi.fn(),
}));

import { prisma } from "@/lib/prisma";
import { getKunjunganIdsWithAgeFilter } from "../kunjungan-raw";
import { getRegisterKunjungan } from "../kunjungan";

describe("getRegisterKunjungan Query Logic", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const dummyRecord = {
    id: "rec-1",
    patientId: "pat-1",
    tanggal: new Date("2025-05-10T00:00:00.000Z"),
    createdAt: new Date("2025-05-10T08:30:00.000Z"),
    jenis: "ANC",
    keluhan: "Mual",
    tindakan: "Pemberian vitamin",
    patient: {
      id: "pat-1",
      nama: "Ibu Siti",
      rmSeq: 42,
      tanggalLahir: new Date("1995-01-01T00:00:00.000Z"),
    },
    anc: {
      usiaKehamilanMinggu: 12,
      sistolik: 120,
      diastolik: 80,
    },
    imunisasi: null,
    kb: null,
    umum: null,
  };

  it("mengambil data kunjungan normal tanpa filter usia dan menghasilkan format usiaDisplay yang benar", async () => {
    vi.mocked(prisma.medicalRecord.count).mockResolvedValue(1);
    vi.mocked(prisma.medicalRecord.findMany).mockResolvedValue([dummyRecord] as unknown as never);

    const result = await getRegisterKunjungan({
      dari: "2025-05-10",
      sampai: "2025-05-10",
      halaman: 1,
    });

    expect(result.items.length).toBe(1);
    expect(result.items[0].patient.nama).toBe("Ibu Siti");
    // Pasien lahir 1995-01-01, kunjungan 2025-05-10 = 30 tahun 4 bulan
    expect(result.items[0].usiaDisplay).toBe("30 tahun 4 bulan");
    expect(result.usiaAktif).toBeNull();
    expect(getKunjunganIdsWithAgeFilter).not.toHaveBeenCalled();
  });

  it("memanggil getKunjunganIdsWithAgeFilter saat filter usia valid diberikan", async () => {
    vi.mocked(prisma.medicalRecord.count).mockResolvedValue(5);
    vi.mocked(getKunjunganIdsWithAgeFilter).mockResolvedValue({
      ids: ["rec-1"],
      totalCount: 1,
    });
    vi.mocked(prisma.medicalRecord.findMany).mockResolvedValue([dummyRecord] as unknown as never);

    const result = await getRegisterKunjungan({
      dari: "2025-05-10",
      sampai: "2025-05-10",
      usia: "dewasa",
      halaman: 1,
    });

    expect(getKunjunganIdsWithAgeFilter).toHaveBeenCalledWith(
      expect.objectContaining({
        kategori: "dewasa",
      }),
    );
    expect(result.usiaAktif).toBe("dewasa");
    expect(result.items.length).toBe(1);
    expect(result.paginasi.total).toBe(1);
  });

  it("mengabaikan nilai parameter usia yang tidak dikenal", async () => {
    vi.mocked(prisma.medicalRecord.count).mockResolvedValue(1);
    vi.mocked(prisma.medicalRecord.findMany).mockResolvedValue([dummyRecord] as unknown as never);

    const result = await getRegisterKunjungan({
      usia: "alien_category",
    });

    expect(result.usiaAktif).toBeNull();
    expect(getKunjunganIdsWithAgeFilter).not.toHaveBeenCalled();
  });
});
