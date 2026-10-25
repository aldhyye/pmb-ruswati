import { describe, it, expect, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    recordMedicine: {
      findMany: vi.fn(),
    },
  },
}));

import {
  hitungObatSeringDipakai,
  getFrequentMedicineIds,
  type RecordMedicineSeringItem,
} from "../queries/obat-sering";
import { prisma } from "@/lib/prisma";

describe("hitungObatSeringDipakai", () => {
  it("mengurutkan menurut frekuensi pemakaian", () => {
    const data: RecordMedicineSeringItem[] = [
      { medicineId: "paracetamol", medicine: { aktif: true } },
      { medicineId: "amoxicillin", medicine: { aktif: true } },
      { medicineId: "paracetamol", medicine: { aktif: true } },
      { medicineId: "asam-mefenamat", medicine: { aktif: true } },
      { medicineId: "paracetamol", medicine: { aktif: true } },
      { medicineId: "amoxicillin", medicine: { aktif: true } },
    ];

    const hasil = hitungObatSeringDipakai(data, 5);
    // Paracetamol (3), Amoxicillin (2), Asam Mefenamat (1)
    expect(hasil).toEqual(["paracetamol", "amoxicillin", "asam-mefenamat"]);
  });

  it("mengabaikan baris obat lain (tanpa medicineId)", () => {
    const data: RecordMedicineSeringItem[] = [
      { medicineId: null },
      { medicineId: null },
      { medicineId: "fe", medicine: { aktif: true } },
    ];

    const hasil = hitungObatSeringDipakai(data, 5);
    expect(hasil).toEqual(["fe"]);
  });

  it("mengabaikan obat yang berstatus nonaktif", () => {
    const data: RecordMedicineSeringItem[] = [
      { medicineId: "obat-lama", medicine: { aktif: false } },
      { medicineId: "obat-lama", medicine: { aktif: false } },
      { medicineId: "obat-aktif", medicine: { aktif: true } },
    ];

    const hasil = hitungObatSeringDipakai(data, 5);
    expect(hasil).toEqual(["obat-aktif"]);
  });

  it("memotong hasil sesuai limit", () => {
    const data: RecordMedicineSeringItem[] = Array.from({ length: 10 }, (_, i) => ({
      medicineId: `med-${i}`,
      medicine: { aktif: true },
    }));

    const hasil = hitungObatSeringDipakai(data, 5);
    expect(hasil.length).toBe(5);
  });

  it("getFrequentMedicineIds memanggil kueri prisma dengan benar", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (prisma.recordMedicine.findMany as any).mockResolvedValueOnce([
      { medicineId: "m1", medicine: { aktif: true } },
      { medicineId: "m1", medicine: { aktif: true } },
      { medicineId: "m2", medicine: { aktif: true } },
    ]);

    const res = await getFrequentMedicineIds(2);
    expect(res).toEqual(["m1", "m2"]);
    expect(prisma.recordMedicine.findMany).toHaveBeenCalled();
  });
});

