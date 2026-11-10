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

describe("Koreksi Stok Kunjungan — Kasus Batas & LIFO Multi-Batch", () => {
  it("Stok di DB sisa 5, obat lama 20: ubah jadi 24 berhasil, ubah jadi 40 gagal", async () => {
    const existingOld = [
      {
        id: "rm-1",
        medicineId: "med-1",
        namaObat: "Paracetamol 500mg",
        jumlah: "20 tablet",
        jumlahKeluar: 20,
        movements: [
          { id: "mov-1", medicineId: "med-1", batchId: "batch-1", jumlah: 20, tipe: "KELUAR" },
        ],
      },
    ];

    mockTx.recordMedicine.findMany.mockResolvedValue(existingOld);
    mockTx.medicine.findUnique.mockResolvedValue({
      id: "med-1",
      nama: "Paracetamol 500mg",
      satuan: "tablet",
      aktif: true,
      stok: 5,
      batches: [{ id: "batch-1", kedaluwarsa: new Date("2027-01-01"), jumlahSisa: 5 }],
    });

    const res24 = await koreksiStokKunjungan(mockTx, "rec-1", [
      {
        recordMedicineId: "rm-1",
        medicineId: "med-1",
        namaObat: "Paracetamol 500mg",
        jumlah: "24 tablet",
        jumlahKeluar: 24,
        satuan: "tablet",
      },
    ]);
    expect(res24.hasStockChange).toBe(true);
    expect(mockTx.stockBatch.updateMany).toHaveBeenCalledWith({
      where: { id: "batch-1", jumlahSisa: { gte: 4 } },
      data: { jumlahSisa: { decrement: 4 } },
    });

    await expect(
      koreksiStokKunjungan(mockTx, "rec-1", [
        {
          recordMedicineId: "rm-1",
          medicineId: "med-1",
          namaObat: "Paracetamol 500mg",
          jumlah: "40 tablet",
          jumlahKeluar: 40,
          satuan: "tablet",
        },
      ]),
    ).rejects.toThrow("Stok obat \"Paracetamol 500mg\" tidak mencukupi");
  });

  it("Pengembalian ke batch asal: jika dulu diambil dari 2 batch berbeda, pengembalian memakai LIFO", async () => {
    mockTx.recordMedicine.findMany.mockResolvedValue([
      {
        id: "rm-1",
        medicineId: "med-1",
        namaObat: "Paracetamol 500mg",
        jumlah: "20 tablet",
        jumlahKeluar: 20,
        movements: [
          { id: "mov-2", medicineId: "med-1", batchId: "batch-2", jumlah: 15, tipe: "KELUAR" },
          { id: "mov-1", medicineId: "med-1", batchId: "batch-1", jumlah: 5, tipe: "KELUAR" },
        ],
      },
    ]);

    mockTx.medicine.findUnique.mockResolvedValue({
      id: "med-1",
      nama: "Paracetamol 500mg",
      satuan: "tablet",
      aktif: true,
      stok: 0,
      batches: [],
    });

    await koreksiStokKunjungan(mockTx, "rec-1", [
      {
        recordMedicineId: "rm-1",
        medicineId: "med-1",
        namaObat: "Paracetamol 500mg",
        jumlah: "10 tablet",
        jumlahKeluar: 10,
        satuan: "tablet",
      },
    ]);

    expect(mockTx.stockBatch.update).toHaveBeenCalledTimes(1);
    expect(mockTx.stockBatch.update).toHaveBeenCalledWith({
      where: { id: "batch-2" },
      data: { jumlahSisa: { increment: 10 } },
    });
    expect(mockTx.stockBatch.update).not.toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "batch-1" } }),
    );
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

