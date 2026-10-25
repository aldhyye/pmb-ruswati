import { describe, it, expect } from "vitest";
import {
  ekstrakPasanganGalat,
  petakanGalatWizard,
} from "../pemetaan-galat";

describe("Uji Pemetaan Galat Bersarang (Fungsi Murni)", () => {
  describe("ekstrakPasanganGalat", () => {
    it("mengekstrak pesan galat dari objek RHF bersarang", () => {
      const rhfErrors = {
        sistolik: { message: "Sistolik wajib diisi", type: "required" },
        medicines: [
          {
            jumlah: { message: "Isi angka lebih dari 0.", type: "custom" },
          },
        ],
      };

      const pasangan = ekstrakPasanganGalat(rhfErrors);
      expect(pasangan).toEqual([
        { path: "sistolik", message: "Sistolik wajib diisi" },
        { path: "medicines.0.jumlah", message: "Isi angka lebih dari 0." },
      ]);
    });

    it("mengekstrak pesan galat dari fieldErrors server (array of string)", () => {
      const serverFieldErrors = {
        "obat.0.jumlah": ["Isi angka lebih dari 0."],
        keluhan: ["Keluhan wajib diisi"],
      };

      const pasangan = ekstrakPasanganGalat(serverFieldErrors);
      expect(pasangan).toEqual([
        { path: "obat.0.jumlah", message: "Isi angka lebih dari 0." },
        { path: "keluhan", message: "Keluhan wajib diisi" },
      ]);
    });
  });

  describe("petakanGalatWizard", () => {
    it("memetakan kunci galat bersarang obat ke baris obat dan langkah 3", () => {
      const hasil = petakanGalatWizard({
        clientErrors: {
          medicines: [
            {
              jumlah: { message: "Isi angka lebih dari 0." },
            },
          ],
        },
      });

      expect(hasil.langkahPertama).toBe(3);
      expect(hasil.galatPerBarisObat[0]).toEqual(["Isi angka lebih dari 0."]);
      expect(hasil.daftarPesanRingkasan).toHaveLength(1);
      expect(hasil.daftarPesanRingkasan[0]).toEqual({
        id: "baris-obat-0",
        teks: "Obat (baris 1): Isi angka lebih dari 0.",
        langkah: 3,
      });
    });

    it("memetakan kunci server obat.0.jumlahKeluar dengan tepat", () => {
      const hasil = petakanGalatWizard({
        serverFieldErrors: {
          "obat.0.jumlahKeluar": ["Kurangi stok minimal 0."],
        },
      });

      expect(hasil.langkahPertama).toBe(3);
      expect(hasil.galatPerBarisObat[0]).toEqual(["Kurangi stok minimal 0."]);
      expect(hasil.daftarPesanRingkasan[0].teks).toBe(
        "Obat (baris 1): Kurangi stok minimal 0.",
      );
    });

    it("memilih langkah pertama terkecil yang memiliki galat terlihat", () => {
      const hasil = petakanGalatWizard({
        clientErrors: {
          sistolik: { message: "Sistolik tidak valid" }, // langkah 1
          tinggiFundusCm: { message: "TFU tidak valid" }, // langkah 2
          medicines: [{ jumlah: { message: "Jumlah tidak valid" } }], // langkah 3
        },
      });

      expect(hasil.langkahPertama).toBe(1);
    });

    it("kunci tidak terpetakan tampil di ringkasan dan TIDAK menyebabkan lompat langkah tanpa pesan", () => {
      const hasil = petakanGalatWizard({
        serverFieldErrors: {
          "database_internal_id": ["Terjadi kendala pada kunci asing"],
        },
      });

      // langkahPertama harus null agar tidak memicu pemindahan langkah bisu
      expect(hasil.langkahPertama).toBeNull();
      expect(hasil.daftarPesanRingkasan).toHaveLength(1);
      expect(hasil.daftarPesanRingkasan[0].teks).toContain(
        "Terdapat kesalahan pada: database_internal_id",
      );
    });

    it("kunci baris obat tanpa subfield (mis. obat.0) memetakan pesan baris 1", () => {
      const hasil = petakanGalatWizard({
        serverFieldErrors: {
          "obat.0": ["Data obat tidak valid"],
        },
      });

      expect(hasil.langkahPertama).toBe(3);
      expect(hasil.galatPerBarisObat[0]).toEqual(["Data obat tidak valid"]);
      expect(hasil.daftarPesanRingkasan[0].teks).toContain(
        "Terdapat kesalahan pada: Obat (baris 1)",
      );
    });
  });
});
