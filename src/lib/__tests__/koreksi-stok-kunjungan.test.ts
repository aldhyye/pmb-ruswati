/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { koreksiStokKunjungan } from "@/lib/queries/koreksi-stok-kunjungan";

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

describe("Koreksi Stok Kunjungan — Logika Delta & Pengurangan", () => {
  it("20 -> 10: stok bertambah 10, mutasi MASUK alasan KOREKSI 10, batch asal bertambah", async () => {
    mockTx.recordMedicine.findMany.mockResolvedValue([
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
    ]);

    mockTx.medicine.findUnique.mockResolvedValue({
      id: "med-1",
      nama: "Paracetamol 500mg",
      satuan: "tablet",
      aktif: true,
      stok: 30,
      batches: [{ id: "batch-1", kedaluwarsa: new Date("2027-01-01"), jumlahSisa: 30 }],
    });

    const res = await koreksiStokKunjungan(mockTx, "rec-1", [
      {
        recordMedicineId: "rm-1",
        medicineId: "med-1",
        namaObat: "Paracetamol 500mg",
        jumlah: "10 tablet",
        jumlahKeluar: 10,
        satuan: "tablet",
      },
    ]);

    expect(res.hasStockChange).toBe(true);
    expect(mockTx.stockBatch.update).toHaveBeenCalledWith({
      where: { id: "batch-1" },
      data: { jumlahSisa: { increment: 10 } },
    });
    expect(mockTx.medicine.update).toHaveBeenCalledWith({
      where: { id: "med-1" },
      data: { stok: { increment: 10 } },
    });
    expect(mockTx.stockMovement.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          medicineId: "med-1",
          batchId: "batch-1",
          tipe: "MASUK",
          alasan: "KOREKSI",
          jumlah: 10,
        }),
      }),
    );
  });

  it("10 -> 20: stok berkurang 10, mutasi KELUAR 10 via FEFO", async () => {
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
      batches: [{ id: "batch-1", kedaluwarsa: new Date("2027-01-01"), jumlahSisa: 50 }],
    });

    const res = await koreksiStokKunjungan(mockTx, "rec-1", [
      {
        recordMedicineId: "rm-1",
        medicineId: "med-1",
        namaObat: "Paracetamol 500mg",
        jumlah: "20 tablet",
        jumlahKeluar: 20,
        satuan: "tablet",
      },
    ]);

    expect(res.hasStockChange).toBe(true);
    expect(mockTx.stockBatch.updateMany).toHaveBeenCalledWith({
      where: { id: "batch-1", jumlahSisa: { gte: 10 } },
      data: { jumlahSisa: { decrement: 10 } },
    });
    expect(mockTx.medicine.updateMany).toHaveBeenCalledWith({
      where: { id: "med-1", stok: { gte: 10 } },
      data: { stok: { decrement: 10 } },
    });
    expect(mockTx.stockMovement.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          medicineId: "med-1",
          batchId: "batch-1",
          tipe: "KELUAR",
          alasan: "PEMAKAIAN_PASIEN",
          jumlah: 10,
        }),
      }),
    );
  });

  it("20 -> 20: tidak ada mutasi stok", async () => {
    mockTx.recordMedicine.findMany.mockResolvedValue([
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
    ]);

    mockTx.medicine.findUnique.mockResolvedValue({
      id: "med-1",
      nama: "Paracetamol 500mg",
      satuan: "tablet",
      aktif: true,
      stok: 10,
      batches: [{ id: "batch-1", kedaluwarsa: new Date("2027-01-01"), jumlahSisa: 10 }],
    });

    const res = await koreksiStokKunjungan(mockTx, "rec-1", [
      {
        recordMedicineId: "rm-1",
        medicineId: "med-1",
        namaObat: "Paracetamol 500mg",
        jumlah: "20 tablet",
        jumlahKeluar: 20,
        satuan: "tablet",
      },
    ]);

    expect(res.hasStockChange).toBe(false);
    expect(res.affectedMedicineIds).toHaveLength(0);
    expect(mockTx.stockBatch.update).not.toHaveBeenCalled();
    expect(mockTx.stockBatch.updateMany).not.toHaveBeenCalled();
    expect(mockTx.stockMovement.create).not.toHaveBeenCalled();
  });

  it("Hapus baris obat: stok kembali 20 seluruhnya", async () => {
    mockTx.recordMedicine.findMany.mockResolvedValue([
      {
        id: "rm-1",
        medicineId: "med-1",
        namaObat: "Amoxicillin",
        jumlahKeluar: 20,
        movements: [
          { id: "mov-1", medicineId: "med-1", batchId: "batch-1", jumlah: 20, tipe: "KELUAR" },
        ],
      },
    ]);

    const res = await koreksiStokKunjungan(mockTx, "rec-1", []);

    expect(res.hasStockChange).toBe(true);
    expect(mockTx.stockBatch.update).toHaveBeenCalledWith({
      where: { id: "batch-1" },
      data: { jumlahSisa: { increment: 20 } },
    });
    expect(mockTx.stockMovement.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          tipe: "MASUK",
          alasan: "KOREKSI",
          jumlah: 20,
        }),
      }),
    );
    expect(mockTx.recordMedicine.delete).toHaveBeenCalledWith({ where: { id: "rm-1" } });
  });

  it("Tambah baris baru: stok berkurang sesuai jumlah baru", async () => {
    mockTx.recordMedicine.findMany.mockResolvedValue([]);
    mockTx.medicine.findUnique.mockResolvedValue({
      id: "med-2",
      nama: "Antasida Doen",
      satuan: "tablet",
      aktif: true,
      stok: 100,
      batches: [{ id: "batch-2", kedaluwarsa: new Date("2027-01-01"), jumlahSisa: 100 }],
    });

    const res = await koreksiStokKunjungan(mockTx, "rec-1", [
      {
        medicineId: "med-2",
        namaObat: "Antasida Doen",
        jumlah: "15 tablet",
        jumlahKeluar: 15,
        satuan: "tablet",
      },
    ]);

    expect(res.hasStockChange).toBe(true);
    expect(res.affectedMedicineIds).toContain("med-2");
    expect(mockTx.stockBatch.updateMany).toHaveBeenCalledWith({
      where: { id: "batch-2", jumlahSisa: { gte: 15 } },
      data: { jumlahSisa: { decrement: 15 } },
    });
  });
});
