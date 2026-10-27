import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    medicalRecord: {
      count: vi.fn(),
      findMany: vi.fn(),
      groupBy: vi.fn(),
    },
  },
}));

import { prisma } from "@/lib/prisma";
import { laporanKunjunganBulanan } from "../definisi/kunjungan-bulanan";

describe("Agregasi Kunjungan Bulanan (Logika Baru / Lama & Kategori Usia)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("harus menghitung pasien Baru dan Lama serta sebaran kategori dengan akurat", async () => {
    const mockRecords = [
      {
        id: "rec-1",
        tanggal: new Date("2026-10-05T02:00:00Z"),
        jenis: "ANC",
        keluhan: "Mual muntah",
        tindakan: "Pemberian vitamin B6",
        patient: {
          id: "pat-1",
          rmSeq: 1,
          nama: "Ny. Aminah",
          tanggalLahir: new Date("1996-05-10"), // Usia 30 tahun (Dewasa)
        },
      },
      {
        id: "rec-2",
        tanggal: new Date("2026-10-10T04:00:00Z"),
        jenis: "IMUNISASI",
        keluhan: null,
        tindakan: "Imunisasi Polio 1",
        patient: {
          id: "pat-2",
          rmSeq: 2,
          nama: "By. Budi",
          tanggalLahir: new Date("2026-08-01"), // Usia 2 bulan (Balita)
        },
      },
      {
        id: "rec-3",
        tanggal: new Date("2026-10-20T03:00:00Z"),
        jenis: "ANC",
        keluhan: "Kontrol rutin",
        tindakan: "USG & Vitamin",
        patient: {
          id: "pat-1",
          rmSeq: 1,
          nama: "Ny. Aminah",
          tanggalLahir: new Date("1996-05-10"),
        },
      },
    ];

    vi.mocked(prisma.medicalRecord.findMany).mockResolvedValueOnce(
      mockRecords as unknown as Awaited<
        ReturnType<typeof prisma.medicalRecord.findMany>
      >,
    );
    vi.mocked(prisma.medicalRecord.count).mockResolvedValueOnce(3);

    // Mock first visits: pat-1 visit pertama pada 2026-10-05, pat-2 pada 2026-10-10
    vi.mocked(prisma.medicalRecord.groupBy).mockResolvedValueOnce([
      { patientId: "pat-1", _min: { tanggal: new Date("2026-10-05T02:00:00Z") } },
      { patientId: "pat-2", _min: { tanggal: new Date("2026-10-10T04:00:00Z") } },
    ] as unknown as Awaited<ReturnType<typeof prisma.medicalRecord.groupBy>>);

    const result = await laporanKunjunganBulanan.ambilData({
      periodeTipe: "bulan",
      bulan: "2026-10",
    });

    expect(result.totalRows).toBe(3);
    expect(result.rows.length).toBe(3);

    // Baris 1: Ny. Aminah pada kunjungan pertamanya -> Status "Baru"
    expect(result.rows[0].namaPasien).toBe("Ny. Aminah");
    expect(result.rows[0].statusPasien).toBe("Baru");
    expect(result.rows[0].kategoriLabel).toBe("DEWASA");

    // Baris 2: By. Budi pada kunjungan pertamanya -> Status "Baru"
    expect(result.rows[1].namaPasien).toBe("By. Budi");
    expect(result.rows[1].statusPasien).toBe("Baru");
    expect(result.rows[1].kategoriLabel).toBe("BALITA");

    // Baris 3: Ny. Aminah pada kunjungan berikutnya -> Status "Lama"
    expect(result.rows[2].namaPasien).toBe("Ny. Aminah");
    expect(result.rows[2].statusPasien).toBe("Lama");

    // Kartu statistik ringkasan
    const cardBaru = result.cards.find((c) => c.label === "Pasien Baru");
    expect(cardBaru?.value).toBe(2);

    const cardLama = result.cards.find((c) => c.label === "Pasien Lama");
    expect(cardLama?.value).toBe(1);
  });
});
