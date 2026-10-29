import { describe, it, expect } from "vitest";
import { ancVisitSchema } from "../validation/anc";
import { generalVisitSchema } from "../validation/umum";
import { prescribedMedicineItemSchema } from "../validation/obat-diberikan";
import { getTodayJakartaYmd } from "../pregnancy";

describe("Uji Penjaga Skema Zod ANC dan Pemeriksaan Umum", () => {
  const today = getTodayJakartaYmd();

  const ancMinimalValid = {
    tanggalKunjungan: "2026-06-01",
    hpht: "2026-01-01",
    sistolik: "120",
    diastolik: "80",
    beratBadanKg: "55",
    tinggiBadanCm: "160",
    keluhan: "Pemeriksaan rutin",
    medicines: [],
  };

  const umumMinimalValid = {
    tanggalKunjungan: today,
    keluhan: "Batuk pilek biasa",
    medicines: [],
  };

  describe("ANC Schema Guard", () => {
    it("payload minimal valid dengan daftar obat kosong lolos", () => {
      const res = ancVisitSchema.safeParse(ancMinimalValid);
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.medicines).toEqual([]);
      }
    });

    it("isian angka opsional string kosong \"\" dan null lolos", () => {
      const res = ancVisitSchema.safeParse({
        ...ancMinimalValid,
        lilaCm: "",
        tinggiFundusCm: "",
        djj: "",
      });
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.lilaCm).toBeUndefined();
        expect(res.data.tinggiFundusCm).toBeUndefined();
        expect(res.data.djj).toBeUndefined();
      }
    });

    it("angka opsional 0 untuk isian yang tidak boleh 0 ditolak dengan pesan spesifik", () => {
      const resLila = ancVisitSchema.safeParse({
        ...ancMinimalValid,
        lilaCm: 0,
      });
      expect(resLila.success).toBe(false);
      if (!resLila.success) {
        expect(
          resLila.error.issues.some((i) =>
            i.message.includes("Lingkar lengan atas (LILA) harus antara 10 - 50 cm"),
          ),
        ).toBe(true);
      }

      const resDjj = ancVisitSchema.safeParse({
        ...ancMinimalValid,
        djj: 0,
      });
      expect(resDjj.success).toBe(false);
      if (!resDjj.success) {
        expect(
          resDjj.error.issues.some((i) =>
            i.message.includes("Denyut jantung janin (DJJ) harus antara 60 - 220 bpm"),
          ),
        ).toBe(true);
      }
    });

    it("satu baris obat valid lolos", () => {
      const res = ancVisitSchema.safeParse({
        ...ancMinimalValid,
        medicines: [
          {
            medicineId: "123e4567-e89b-12d3-a456-426614174000",
            namaObat: "Tablet Tambah Darah",
            jumlah: "30",
            satuan: "tablet",
            jumlahKeluar: 30,
            aturanPakai: "1x1 malam hari",
          },
        ],
      });
      expect(res.success).toBe(true);
    });

    it("baris dengan jumlah 0 atau negatif ditolak", () => {
      const resZero = ancVisitSchema.safeParse({
        ...ancMinimalValid,
        medicines: [
          {
            namaObat: "Vitamin",
            jumlah: "0",
            satuan: "tablet",
          },
        ],
      });
      expect(resZero.success).toBe(false);

      const resNeg = ancVisitSchema.safeParse({
        ...ancMinimalValid,
        medicines: [
          {
            namaObat: "Vitamin",
            jumlah: "-5",
            satuan: "tablet",
          },
        ],
      });
      expect(resNeg.success).toBe(false);
    });
  });

  describe("Umum Schema Guard", () => {
    it("payload minimal valid dengan daftar obat kosong lolos", () => {
      const res = generalVisitSchema.safeParse(umumMinimalValid);
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.medicines).toEqual([]);
      }
    });

    it("isian angka opsional string kosong \"\" dan null lolos", () => {
      const res = generalVisitSchema.safeParse({
        ...umumMinimalValid,
        sistolik: "",
        diastolik: "",
        suhuC: "",
        nadi: "",
        napas: "",
        beratBadanKg: "",
      });
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.sistolik).toBeUndefined();
        expect(res.data.suhuC).toBeUndefined();
        expect(res.data.nadi).toBeUndefined();
      }
    });

    it("angka opsional 0 untuk isian yang tidak boleh 0 ditolak dengan pesan spesifik", () => {
      const resSuhu = generalVisitSchema.safeParse({
        ...umumMinimalValid,
        suhuC: 0,
      });
      expect(resSuhu.success).toBe(false);
      if (!resSuhu.success) {
        expect(
          resSuhu.error.issues.some((i) =>
            i.message.includes("Suhu tubuh harus antara 30 - 45"),
          ),
        ).toBe(true);
      }

      const resNadi = generalVisitSchema.safeParse({
        ...umumMinimalValid,
        nadi: 0,
      });
      expect(resNadi.success).toBe(false);
      if (!resNadi.success) {
        expect(
          resNadi.error.issues.some((i) =>
            i.message.includes("Frekuensi nadi harus berupa bilangan bulat antara 30 - 220"),
          ),
        ).toBe(true);
      }
    });

    it("satu baris obat valid lolos", () => {
      const res = generalVisitSchema.safeParse({
        ...umumMinimalValid,
        medicines: [
          {
            namaObat: "Paracetamol",
            jumlah: "10",
            satuan: "tablet",
          },
        ],
      });
      expect(res.success).toBe(true);
    });
  });

  describe("Prescribed Medicine Manual Deduction Guard", () => {
    it("jumlahKeluar 0 lolos pada keadaan manual", () => {
      // Keadaan manual: satuan berbeda (satuan obat = strip, satuan pemberian = tablet)
      const res = prescribedMedicineItemSchema.safeParse({
        medicineId: "123e4567-e89b-12d3-a456-426614174000",
        namaObat: "Amoxicillin",
        jumlah: "10",
        satuan: "tablet",
        satuanStok: "strip",
        jumlahKeluar: 0,
      });
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.jumlahKeluar).toBe(0);
      }
    });

    it("jumlahKeluar kosong ditolak HANYA pada keadaan manual", () => {
      // 1. Keadaan manual karena satuan beda, tapi jumlahKeluar tidak diisi -> ditolak
      const resManualKosong = prescribedMedicineItemSchema.safeParse({
        medicineId: "123e4567-e89b-12d3-a456-426614174000",
        namaObat: "Amoxicillin",
        jumlah: "10",
        satuan: "tablet",
        satuanStok: "strip",
      });
      expect(resManualKosong.success).toBe(false);
      if (!resManualKosong.success) {
        expect(
          resManualKosong.error.issues.some((i) =>
            i.message.includes("Kurangi stok wajib diisi"),
          ),
        ).toBe(true);
      }

      // 2. Keadaan otomatis (satuan sama, jumlah bulat 10) -> jumlahKeluar opsional / otomatis
      const resOtomatis = prescribedMedicineItemSchema.safeParse({
        medicineId: "123e4567-e89b-12d3-a456-426614174000",
        namaObat: "Paracetamol",
        jumlah: "10",
        satuan: "tablet",
        satuanStok: "tablet",
      });
      expect(resOtomatis.success).toBe(true);
    });
  });
});
