import { describe, it, expect, vi, beforeEach } from "vitest";
import { simpanObatDiberikan } from "../obat-diberikan";
import * as stokQueries from "../stok";
import fs from "node:fs";
import path from "node:path";

vi.mock("../stok", () => ({
  keluarkanStok: vi.fn(),
  hitungStokTersedia: vi.fn((batches: Array<{ jumlahSisa: number }>) =>
    batches.reduce((sum, b) => sum + b.jumlahSisa, 0),
  ),
}));

type MockTx = Parameters<typeof simpanObatDiberikan>[0];

describe("simpanObatDiberikan", () => {
  const mockRecordId = "rec-123";

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("memanggil keluarkanStok tepat sekali dengan argumen benar untuk baris ber-medicineId", async () => {
    const mockTx = {
      medicine: {
        findUnique: vi.fn().mockResolvedValue({
          id: "med-1",
          nama: "Paracetamol 500mg",
          satuan: "tablet",
          aktif: true,
          batches: [
            { id: "batch-1", kedaluwarsa: new Date("2027-01-01"), jumlahSisa: 50 },
          ],
        }),
      },
      recordMedicine: {
        create: vi.fn().mockResolvedValue({ id: "rm-1" }),
      },
    } as unknown as MockTx;

    const result = await simpanObatDiberikan(mockTx, mockRecordId, [
      {
        medicineId: "med-1",
        namaObat: "Paracetamol 500mg",
        jumlahKeluar: 10,
        jumlah: "10 tablet",
        aturanPakai: "3x1",
      },
    ]);

    expect(mockTx.medicine.findUnique).toHaveBeenCalledTimes(1);
    expect(mockTx.recordMedicine.create).toHaveBeenCalledWith({
      data: {
        recordId: mockRecordId,
        medicineId: "med-1",
        jumlahKeluar: 10,
        namaObat: "Paracetamol 500mg",
        jumlah: "10 tablet",
        aturanPakai: "3x1",
      },
      select: { id: true },
    });

    expect(stokQueries.keluarkanStok).toHaveBeenCalledTimes(1);
    expect(stokQueries.keluarkanStok).toHaveBeenCalledWith(
      mockTx,
      "med-1",
      10,
      "rm-1",
    );

    expect(result.affectedMedicineIds).toEqual(["med-1"]);
    expect(result.items[0].sisaStok).toBe(40);
  });

  it("baris obat lain (tanpa medicineId) tidak memanggil keluarkanStok", async () => {
    const mockTx = {
      medicine: {
        findUnique: vi.fn(),
      },
      recordMedicine: {
        create: vi.fn().mockResolvedValue({ id: "rm-custom" }),
      },
    } as unknown as MockTx;

    const result = await simpanObatDiberikan(mockTx, mockRecordId, [
      {
        medicineId: null,
        namaObat: "Sirup Batuk Tradisional",
        jumlahKeluar: null,
        jumlah: "1 botol",
        aturanPakai: "1 sendok teh",
      },
    ]);

    expect(mockTx.medicine.findUnique).not.toHaveBeenCalled();
    expect(mockTx.recordMedicine.create).toHaveBeenCalledTimes(1);
    expect(mockTx.recordMedicine.create).toHaveBeenCalledWith({
      data: {
        recordId: mockRecordId,
        medicineId: null,
        jumlahKeluar: null,
        namaObat: "Sirup Batuk Tradisional",
        jumlah: "1 botol",
        aturanPakai: "1 sendok teh",
      },
      select: { id: true },
    });

    expect(stokQueries.keluarkanStok).not.toHaveBeenCalled();
    expect(result.affectedMedicineIds).toHaveLength(0);
    expect(result.items[0].isFromStock).toBe(false);
  });

  it("melempar galat bila stok tidak mencukupi dan tidak memanggil keluarkanStok", async () => {
    const mockTx = {
      medicine: {
        findUnique: vi.fn().mockResolvedValue({
          id: "med-2",
          nama: "Amoxicillin 500mg",
          satuan: "kapsul",
          aktif: true,
          batches: [
            { id: "batch-2", kedaluwarsa: new Date("2027-01-01"), jumlahSisa: 5 },
          ],
        }),
      },
      recordMedicine: {
        create: vi.fn(),
      },
    } as unknown as MockTx;

    await expect(
      simpanObatDiberikan(mockTx, mockRecordId, [
        {
          medicineId: "med-2",
          namaObat: "Amoxicillin 500mg",
          jumlahKeluar: 20,
        },
      ]),
    ).rejects.toThrow("Stok obat \"Amoxicillin 500mg\" tidak mencukupi");

    expect(mockTx.recordMedicine.create).not.toHaveBeenCalled();
    expect(stokQueries.keluarkanStok).not.toHaveBeenCalled();
  });

  it("melempar galat bila obat berstatus nonaktif", async () => {
    const mockTx = {
      medicine: {
        findUnique: vi.fn().mockResolvedValue({
          id: "med-nonaktif",
          nama: "Obat Lama",
          satuan: "tablet",
          aktif: false,
          batches: [],
        }),
      },
      recordMedicine: {
        create: vi.fn(),
      },
    } as unknown as MockTx;

    await expect(
      simpanObatDiberikan(mockTx, mockRecordId, [
        {
          medicineId: "med-nonaktif",
          namaObat: "Obat Lama",
          jumlahKeluar: 1,
        },
      ]),
    ).rejects.toThrow("tidak ditemukan atau sudah tidak aktif");

    expect(stokQueries.keluarkanStok).not.toHaveBeenCalled();
  });

  it("mendukung obat dari stok dengan satuan botol/ml dan obat lain berformat '{jumlah} {satuan}'", async () => {
    const mockTx = {
      medicine: {
        findUnique: vi.fn().mockImplementation(({ where }) => {
          if (where.id === "med-botol") {
            return Promise.resolve({
              id: "med-botol",
              nama: "Sirup OBH",
              satuan: "botol",
              aktif: true,
              batches: [{ id: "b-1", jumlahSisa: 20 }],
            });
          }
          if (where.id === "med-ml") {
            return Promise.resolve({
              id: "med-ml",
              nama: "Alkohol 70%",
              satuan: "ml",
              aktif: true,
              batches: [{ id: "b-2", jumlahSisa: 500 }],
            });
          }
          return Promise.resolve(null);
        }),
      },
      recordMedicine: {
        create: vi.fn().mockResolvedValue({ id: "rm-test" }),
      },
    } as unknown as MockTx;

    const result = await simpanObatDiberikan(mockTx, mockRecordId, [
      {
        medicineId: "med-botol",
        namaObat: "Sirup OBH",
        jumlahKeluar: 2,
        satuan: "botol",
      },
      {
        medicineId: "med-ml",
        namaObat: "Alkohol 70%",
        jumlahKeluar: 150,
        satuan: "ml",
      },
      {
        medicineId: null,
        namaObat: "Salep Kloramfenikol",
        jumlah: "1",
        satuan: "tube",
      },
    ]);

    expect(result.items[0].jumlah).toBe("2 botol");
    expect(result.items[0].satuan).toBe("botol");
    expect(result.items[1].jumlah).toBe("150 ml");
    expect(result.items[1].satuan).toBe("ml");
    expect(result.items[2].jumlah).toBe("1 tube");
    expect(result.items[2].satuan).toBe("tube");
  });

  it("jumlahKeluar === 0 mencatat RecordMedicine tetapi tidak memanggil keluarkanStok", async () => {
    const mockTx = {
      medicine: {
        findUnique: vi.fn().mockResolvedValue({
          id: "med-strip", nama: "Vitamin B Kompleks", satuan: "strip", aktif: true,
          batches: [{ id: "b-1", jumlahSisa: 5 }],
        }),
      },
      recordMedicine: { create: vi.fn().mockResolvedValue({ id: "rm-zero" }) },
    } as unknown as MockTx;

    const result = await simpanObatDiberikan(mockTx, mockRecordId, [
      {
        medicineId: "med-strip",
        namaObat: "Vitamin B Kompleks",
        jumlah: "2",
        satuan: "tablet",
        jumlahKeluar: 0,
      },
    ]);

    expect(mockTx.recordMedicine.create).toHaveBeenCalledWith({
      data: {
        recordId: mockRecordId,
        medicineId: "med-strip",
        jumlahKeluar: 0,
        namaObat: "Vitamin B Kompleks",
        jumlah: "2 tablet",
        aturanPakai: null,
      },
      select: { id: true },
    });
    expect(stokQueries.keluarkanStok).not.toHaveBeenCalled();
    expect(result.affectedMedicineIds).toHaveLength(0);
    expect(result.items[0].jumlahKeluar).toBe(0);
  });

  it("penjaga regresi: kedua aksi (ANC dan Umum) memakai simpanObatDiberikan", () => {
    const ancSavePath = path.resolve(
      __dirname,
      "../../../app/bidan/pasien/[id]/kunjungan/anc/save-anc-transaction.ts",
    );
    const umumActionsPath = path.resolve(
      __dirname,
      "../../../app/bidan/pasien/[id]/kunjungan/umum/actions.ts",
    );

    const ancCode = fs.readFileSync(ancSavePath, "utf-8");
    const umumCode = fs.readFileSync(umumActionsPath, "utf-8");

    expect(ancCode).toContain("simpanObatDiberikan(");
    expect(umumCode).toContain("simpanObatDiberikan(");
  });
});
