/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { koreksiStokKunjungan } from "@/lib/queries/koreksi-stok-kunjungan";
import { ancVisitSchema } from "@/lib/validation/anc";
import { immunizationVisitSchema } from "@/lib/validation/imunisasi";

let mockTx: any;

beforeEach(() => {
  vi.clearAllMocks();
  mockTx = {
    recordMedicine: {
      findMany: vi.fn().mockResolvedValue([]),
      create: vi.fn().mockResolvedValue({ id: "rm-new" }),
      update: vi.fn(),
      delete: vi.fn(),
    },
    stockMovement: {
      create: vi.fn().mockResolvedValue({ id: "mov-new" }),
      updateMany: vi.fn(),
    },
    stockBatch: {
      update: vi.fn(),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    medicine: {
      findUnique: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
  };
});

describe("Prompt 21 — Koreksi Stok Obat Kunjungan", () => {
  it("mengembalikan stok ke batch asal jika jumlah obat dikurangi", async () => {
    mockTx.recordMedicine.findMany.mockResolvedValue([
      {
        id: "rm-1",
        medicineId: "med-1",
        namaObat: "Paracetamol 500mg",
        jumlah: "10 tablet",
        jumlahKeluar: 10,
        movements: [
          { id: "mov-1", medicineId: "med-1", batchId: "batch-1", jumlah: 10, tipe: "KELUAR" },
        ],
      },
    ]);

    mockTx.medicine.findUnique.mockResolvedValue({
      id: "med-1",
      nama: "Paracetamol 500mg",
      satuan: "tablet",
      aktif: true,
      stok: 50,
      batches: [{ id: "batch-1", kedaluwarsa: new Date("2027-01-01"), jumlahSisa: 40 }],
    });

    const res = await koreksiStokKunjungan(mockTx, "rec-1", [
      {
        medicineId: "med-1",
        namaObat: "Paracetamol 500mg",
        jumlah: "6 tablet",
        jumlahKeluar: 6,
        satuan: "tablet",
      },
    ]);

    expect(res.hasStockChange).toBe(true);
    expect(mockTx.stockBatch.update).toHaveBeenCalledWith({
      where: { id: "batch-1" },
      data: { jumlahSisa: { increment: 4 } },
    });
    expect(mockTx.medicine.update).toHaveBeenCalledWith({
      where: { id: "med-1" },
      data: { stok: { increment: 4 } },
    });
    expect(mockTx.stockMovement.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          medicineId: "med-1",
          batchId: "batch-1",
          tipe: "MASUK",
          alasan: "KOREKSI",
          jumlah: 4,
        }),
      }),
    );
  });

  it("mengembalikan semua alokasi ke batch asal jika obat dihapus dari kunjungan", async () => {
    mockTx.recordMedicine.findMany.mockResolvedValue([
      {
        id: "rm-1",
        medicineId: "med-1",
        namaObat: "Amoxicillin",
        jumlahKeluar: 5,
        movements: [
          { id: "mov-1", medicineId: "med-1", batchId: "batch-2", jumlah: 5, tipe: "KELUAR" },
        ],
      },
    ]);

    const res = await koreksiStokKunjungan(mockTx, "rec-1", []);

    expect(res.hasStockChange).toBe(true);
    expect(mockTx.stockBatch.update).toHaveBeenCalledWith({
      where: { id: "batch-2" },
      data: { jumlahSisa: { increment: 5 } },
    });
    expect(mockTx.stockMovement.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          tipe: "MASUK",
          alasan: "KOREKSI",
          jumlah: 5,
        }),
      }),
    );
    expect(mockTx.recordMedicine.delete).toHaveBeenCalledWith({ where: { id: "rm-1" } });
  });

  it("menolak penambahan jika stok batch tidak mencukupi (rollback total)", async () => {
    mockTx.recordMedicine.findMany.mockResolvedValue([]);
    mockTx.medicine.findUnique.mockResolvedValue({
      id: "med-1",
      nama: "Vitamin B",
      satuan: "tablet",
      aktif: true,
      stok: 2,
      batches: [{ id: "batch-1", kedaluwarsa: new Date("2027-01-01"), jumlahSisa: 2 }],
    });

    await expect(
      koreksiStokKunjungan(mockTx, "rec-1", [
        {
          medicineId: "med-1",
          namaObat: "Vitamin B",
          jumlahKeluar: 10,
          satuan: "tablet",
        },
      ]),
    ).rejects.toThrow("Stok obat \"Vitamin B\" tidak mencukupi");
  });

  describe("Aturan Kelayakan Tetap Berlaku Saat Edit", () => {
    it("menolak jika HPHT setelah tanggal kunjungan pada skema ANC", () => {
      const res = ancVisitSchema.safeParse({
        tanggalKunjungan: "2026-06-01",
        hpht: "2026-06-15",
        sistolik: "120",
        diastolik: "80",
        beratBadanKg: "55",
        tinggiBadanCm: "160",
      });
      expect(res.success).toBe(false);
      expect(res.error?.issues.some((i) => i.path.includes("hpht"))).toBe(true);
    });

    it("menolak kombinasi vaksin dan dosis duplikat pada skema Imunisasi", () => {
      const res = immunizationVisitSchema.safeParse({
        tanggalKunjungan: "2026-06-01",
        tanggalLahirPasien: "2026-01-01",
        doses: [
          { jenisVaksin: "Polio", dosisKe: "1" },
          { jenisVaksin: "Polio", dosisKe: "1" },
        ],
      });
      expect(res.success).toBe(false);
      expect(res.error?.issues.some((i) => i.message.includes("sama sudah dicatat"))).toBe(true);
    });
  });
});
