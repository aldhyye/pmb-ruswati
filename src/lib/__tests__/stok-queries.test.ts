import { describe, it, expect, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: vi.fn(),
  },
}));

import type { Prisma } from "@/generated/prisma/client";
import { keluarkanStok } from "@/lib/queries/stok";

describe("keluarkanStok query transaction logic", () => {
  it("melempar galat bila jumlah tidak valid (<= 0)", async () => {
    const mockTx = {} as unknown as Prisma.TransactionClient;
    await expect(keluarkanStok(mockTx, "med-1", 0, "rm-1")).rejects.toThrow(
      "bilangan bulat positif",
    );
  });

  it("melempar galat bila obat tidak ditemukan", async () => {
    const mockTx = {
      medicine: {
        findUnique: vi.fn().mockResolvedValue(null),
      },
    } as unknown as Prisma.TransactionClient;

    await expect(keluarkanStok(mockTx, "med-1", 10, "rm-1")).rejects.toThrow(
      "Obat tidak ditemukan",
    );
  });

  it("mengeluarkan stok dengan benar bila stok cukup dan updateMany sukses", async () => {
    const mockTx = {
      medicine: {
        findUnique: vi.fn().mockResolvedValue({
          id: "med-1",
          nama: "Paracetamol",
          stok: 100,
          batches: [
            { id: "batch-1", kedaluwarsa: "2027-01-01", jumlahSisa: 50 },
          ],
        }),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      stockBatch: {
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      stockMovement: {
        create: vi.fn().mockResolvedValue({ id: "mov-1" }),
      },
    } as unknown as Prisma.TransactionClient;

    const alokasi = await keluarkanStok(mockTx, "med-1", 20, "rm-1");

    expect(alokasi).toEqual([{ batchId: "batch-1", ambil: 20 }]);
    expect(mockTx.stockBatch.updateMany).toHaveBeenCalledWith({
      where: { id: "batch-1", jumlahSisa: { gte: 20 } },
      data: { jumlahSisa: { decrement: 20 } },
    });
    expect(mockTx.medicine.updateMany).toHaveBeenCalledWith({
      where: { id: "med-1", stok: { gte: 20 } },
      data: { stok: { decrement: 20 } },
    });
    expect(mockTx.stockMovement.create).toHaveBeenCalledWith({
      data: {
        medicineId: "med-1",
        batchId: "batch-1",
        recordMedicineId: "rm-1",
        tipe: "KELUAR",
        alasan: "PEMAKAIAN_PASIEN",
        jumlah: 20,
      },
    });
  });

  it("melempar galat konflik bila updateMany batch mengembalikan count 0", async () => {
    const mockTx = {
      medicine: {
        findUnique: vi.fn().mockResolvedValue({
          id: "med-1",
          nama: "Paracetamol",
          stok: 100,
          batches: [
            { id: "batch-1", kedaluwarsa: "2027-01-01", jumlahSisa: 50 },
          ],
        }),
      },
      stockBatch: {
        updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      },
    } as unknown as Prisma.TransactionClient;

    await expect(keluarkanStok(mockTx, "med-1", 20, "rm-1")).rejects.toThrow(
      "Konflik persaingan stok",
    );
  });
});
