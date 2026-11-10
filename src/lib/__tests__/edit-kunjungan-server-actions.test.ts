/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from "vitest";

const mockRedirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`);
});

const mockBidanUser = { id: "bidan-1", email: "bidan@pmb.local" };

vi.mock("@/lib/auth", () => ({
  requireBidan: vi.fn(async () => ({ user: mockBidanUser, profile: { role: "BIDAN" } })),
}));

vi.mock("next/navigation", () => ({
  redirect: (url: string) => mockRedirect(url),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

let mockTx: any;

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: vi.fn(async (cb: (tx: any) => Promise<unknown>) => cb(mockTx)),
    patient: {
      findUnique: vi.fn(),
    },
    medicalRecord: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
  },
}));

import { prisma } from "@/lib/prisma";
import { editGeneralVisitAction } from "@/app/bidan/pasien/[id]/kunjungan/[recordId]/edit/edit-general-action";
import { editAncVisitAction } from "@/app/bidan/pasien/[id]/kunjungan/[recordId]/edit/edit-anc-action";

beforeEach(() => {
  vi.clearAllMocks();
  mockTx = {
    medicalRecord: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    medicalRecordRevision: {
      create: vi.fn().mockResolvedValue({ id: "rev-1" }),
    },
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

describe("Jalur Nyata Server Action Edit Kunjungan (ANC dan Umum)", () => {
  it("editGeneralVisitAction: koreksi jumlah obat 20 -> 10 berhasil mengembalikan stok dan redirect", async () => {
    (prisma.patient.findUnique as any).mockResolvedValue({
      id: "pat-1",
      aktif: true,
      jenisKelamin: "PEREMPUAN",
      tanggalLahir: new Date("1995-01-01"),
    });

    const oldDate = new Date("2026-11-01T10:00:00.000Z");
    mockTx.medicalRecord.findUnique.mockResolvedValue({
      id: "rec-1",
      patientId: "pat-1",
      jenis: "UMUM",
      tanggal: oldDate,
      keluhan: "Batuk",
      tindakan: "Pemberian obat",
      catatan: null,
      updatedAt: oldDate,
      umum: {
        sistolik: 120,
        diastolik: 80,
        diagnosis: "ISPA",
      },
      obat: [
        {
          id: "rm-1",
          medicineId: "med-1",
          namaObat: "Paracetamol 500mg",
          jumlah: "20 tablet",
          jumlahKeluar: 20,
          aturanPakai: "3x1",
          movements: [
            { id: "mov-1", medicineId: "med-1", batchId: "batch-1", jumlah: 20, tipe: "KELUAR" },
          ],
        },
      ],
    });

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
      stok: 5,
      batches: [{ id: "batch-1", kedaluwarsa: new Date("2027-01-01"), jumlahSisa: 5 }],
    });

    const fd = new FormData();
    fd.set("tanggalKunjungan", "2026-11-01");
    fd.set("keluhan", "Batuk membaik");
    fd.set("sistolik", "120");
    fd.set("diastolik", "80");
    fd.set("diagnosis", "ISPA perbaikan");
    fd.set(
      "medicinesJson",
      JSON.stringify([
        {
          recordMedicineId: "rm-1",
          medicineId: "med-1",
          namaObat: "Paracetamol 500mg",
          jumlah: "10",
          satuan: "tablet",
          jumlahKeluar: 10,
          jumlahKeluarLama: 20,
          aturanPakai: "3x1",
        },
      ]),
    );

    await expect(
      editGeneralVisitAction("pat-1", "rec-1", {}, fd),
    ).rejects.toThrow("NEXT_REDIRECT:/bidan/pasien/pat-1/kunjungan/rec-1");

    expect(mockTx.stockBatch.update).toHaveBeenCalledWith({
      where: { id: "batch-1" },
      data: { jumlahSisa: { increment: 10 } },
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

  it("editAncVisitAction: stok tidak cukup saat penambahan mengembalikan pesan error ramah tanpa throw unhandled", async () => {
    (prisma.patient.findUnique as any).mockResolvedValue({
      id: "pat-1",
      aktif: true,
      jenisKelamin: "PEREMPUAN",
      tanggalLahir: new Date("1995-01-01"),
    });

    const oldDate = new Date("2026-11-01T10:00:00.000Z");
    mockTx.medicalRecord.findUnique.mockResolvedValue({
      id: "rec-anc-1",
      patientId: "pat-1",
      jenis: "ANC",
      tanggal: oldDate,
      keluhan: "Mual",
      tindakan: "Konseling",
      catatan: null,
      updatedAt: oldDate,
      anc: {
        hpht: new Date("2026-03-01"),
        hpl: new Date("2026-12-08"),
        usiaKehamilanMinggu: 35,
        sistolik: 110,
        diastolik: 70,
        beratBadanKg: 55,
        tinggiBadanCm: 155,
      },
      obat: [],
    });

    mockTx.recordMedicine.findMany.mockResolvedValue([]);
    mockTx.medicine.findUnique.mockResolvedValue({
      id: "med-fe",
      nama: "Tablet Tambah Darah",
      satuan: "tablet",
      aktif: true,
      stok: 5,
      batches: [{ id: "batch-fe", kedaluwarsa: new Date("2027-01-01"), jumlahSisa: 5 }],
    });

    const fd = new FormData();
    fd.set("tanggalKunjungan", "2026-11-01");
    fd.set("hpht", "2026-03-01");
    fd.set("sistolik", "110");
    fd.set("diastolik", "70");
    fd.set("beratBadanKg", "55");
    fd.set("tinggiBadanCm", "155");
    fd.set(
      "medicinesJson",
      JSON.stringify([
        {
          medicineId: "med-fe",
          namaObat: "Tablet Tambah Darah",
          jumlah: "30",
          satuan: "tablet",
          jumlahKeluar: 30,
        },
      ]),
    );

    const res = await editAncVisitAction("pat-1", "rec-anc-1", {}, fd);
    expect(res.errors).toBeDefined();
    expect(res.errors?.[0]).toContain("tidak mencukupi");
    expect(mockRedirect).not.toHaveBeenCalled();
  });
});

