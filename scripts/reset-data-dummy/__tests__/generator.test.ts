import { describe, expect, it } from "vitest";
import { hitungGpa, isSedangHamil } from "@/lib/gpa";
import { DAFTAR_METODE_KB } from "@/lib/kb";
import { DAFTAR_VAKSIN } from "@/lib/vaksin";
import {
  hitungStokKedaluwarsa,
  hitungStokTersedia,
  statusKedaluwarsa,
  statusStok,
} from "@/lib/stok";
import {
  generateDummyDataset,
  ringkasanJumlahDataset,
  verifikasiKonsistensiDataset,
} from "../generator";
import { ekstrakHostDatabase } from "../backup";
import { adalahHariMinggu, selisihHariYmd } from "../helpers";

const BIDAN_DUMMY_ID = "11111111-1111-4111-8111-111111111111";
const TANGGAL_ACUAN = "2026-04-20";

describe("Generator data dummy PMB Ruswati (murni tanpa DB)", () => {
  it("deterministik: dua panggilan dengan parameter sama menghasilkan dataset identik", () => {
    const a = generateDummyDataset(TANGGAL_ACUAN, BIDAN_DUMMY_ID);
    const b = generateDummyDataset(TANGGAL_ACUAN, BIDAN_DUMMY_ID);
    expect(a).toEqual(b);
  });

  it("lulus seluruh pemeriksaan konsistensi pada beberapa tanggal acuan termasuk hari Minggu", () => {
    const daftarTanggal = ["2026-04-20", "2026-05-03", "2026-03-01", "2026-12-06"];
    for (const ymd of daftarTanggal) {
      const dataset = generateDummyDataset(ymd, BIDAN_DUMMY_ID);
      const report = verifikasiKonsistensiDataset(dataset);
      expect(report.semuaLulus, JSON.stringify(report.pemeriksaan)).toBe(true);
    }
  });

  it("memenuhi syarat komposisi pasien fiktif, privasi, dan riwayat kehamilan GPA", () => {
    const dataset = generateDummyDataset(TANGGAL_ACUAN, BIDAN_DUMMY_ID);
    expect(dataset.patients.length).toBeGreaterThanOrEqual(35);

    for (const p of dataset.patients) {
      expect(p.userId).toBeNull();
      expect(p.telepon).toMatch(/^08120000\d{4}$/);
      expect(p.alamat).toContain("Desa Contoh");
    }

    const ibuHamil = dataset.patients.filter((p) => p.kelompok === "IBU_HAMIL");
    expect(ibuHamil.length).toBeGreaterThanOrEqual(8);

    const ibuDenganRiwayat = ibuHamil.filter((ibu) =>
      dataset.pregnancyHistories.some((h) => h.patientId === ibu.id),
    );
    expect(ibuDenganRiwayat.length).toBeGreaterThanOrEqual(2);

    // Pastikan hitungGpa dan isSedangHamil valid untuk ibu hamil multipara
    for (const ibu of ibuDenganRiwayat) {
      const riwayat = dataset.pregnancyHistories.filter((h) => h.patientId === ibu.id);
      const ancTerakhir = dataset.ancRecords.find((a) =>
        dataset.medicalRecords.some((r) => r.id === a.recordId && r.patientId === ibu.id),
      );
      expect(ancTerakhir).toBeDefined();
      const sedangHamil = isSedangHamil(ancTerakhir?.hplYmd, TANGGAL_ACUAN);
      expect(sedangHamil).toBe(true);
      const gpa = hitungGpa(riwayat, sedangHamil);
      expect(gpa.g).toBeGreaterThanOrEqual(2);
    }
  });

  it("memenuhi syarat inventaris obat, FEFO, stok khusus, dan koreksi stok", () => {
    const dataset = generateDummyDataset(TANGGAL_ACUAN, BIDAN_DUMMY_ID);
    expect(dataset.medicines.length).toBeGreaterThanOrEqual(25);

    const satuanUnik = new Set(dataset.medicines.map((m) => m.satuan));
    expect(satuanUnik.size).toBeGreaterThanOrEqual(6);

    let adaMenipis = false;
    let adaHabis = false;
    let jumlahBatchHampir = 0;
    let adaBatchKedaluwarsaUtuh = false;

    for (const med of dataset.medicines) {
      const batches = dataset.stockBatches.filter((b) => b.medicineId === med.id);
      expect(batches.length).toBeGreaterThanOrEqual(1);
      expect(batches.length).toBeLessThanOrEqual(3);

      const sumSisa = batches.reduce((acc, b) => acc + b.jumlahSisa, 0);
      expect(med.stok).toBe(sumSisa);
      expect(med.stok).toBeGreaterThanOrEqual(0);

      const moves = dataset.stockMovements.filter((m) => m.medicineId === med.id);
      const sumMasuk = moves.filter((m) => m.tipe === "MASUK").reduce((s, m) => s + m.jumlah, 0);
      const sumKeluar = moves.filter((m) => m.tipe === "KELUAR").reduce((s, m) => s + m.jumlah, 0);
      expect(med.stok).toBe(sumMasuk - sumKeluar);

      const batchInput = batches.map((b) => ({
        id: b.id,
        jumlahSisa: b.jumlahSisa,
        kedaluwarsa: b.kedaluwarsaYmd,
      }));
      const tersedia = hitungStokTersedia(batchInput, TANGGAL_ACUAN);
      const st = statusStok(tersedia, med.batasMinimum);
      if (st === "menipis") adaMenipis = true;
      if (st === "habis") adaHabis = true;

      for (const b of batches) {
        expect(b.jumlahSisa).toBeGreaterThanOrEqual(0);
        expect(b.jumlahSisa).toBeLessThanOrEqual(b.jumlahAwal);
        if (b.jumlahSisa > 0 && statusKedaluwarsa(b.kedaluwarsaYmd, TANGGAL_ACUAN) === "hampir") {
          jumlahBatchHampir++;
        }
        if (statusKedaluwarsa(b.kedaluwarsaYmd, TANGGAL_ACUAN) === "kedaluwarsa") {
          // Batch kedaluwarsa tidak boleh pernah diambil FEFO (jumlahSisa === jumlahAwal)
          expect(b.jumlahSisa).toBe(b.jumlahAwal);
          if (hitungStokKedaluwarsa(batchInput, TANGGAL_ACUAN) > 0) {
            adaBatchKedaluwarsaUtuh = true;
          }
        }
      }
    }

    expect(adaMenipis).toBe(true);
    expect(adaHabis).toBe(true);
    expect(jumlahBatchHampir).toBeGreaterThanOrEqual(2);
    expect(adaBatchKedaluwarsaUtuh).toBe(true);
    expect(dataset.stockMovements.some((m) => m.alasan === "KOREKSI")).toBe(true);
  });

  it("memenuhi syarat kunjungan (ANC, Imunisasi, KB 6 metode, Umum), jadwal kontrol, dan 2 revisi", () => {
    const dataset = generateDummyDataset(TANGGAL_ACUAN, BIDAN_DUMMY_ID);
    expect(dataset.medicalRecords.length).toBeGreaterThanOrEqual(80);
    expect(dataset.revisions.length).toBe(2);

    for (const r of dataset.medicalRecords) {
      expect(adalahHariMinggu(r.tanggalYmd)).toBe(false);
      const umurHari = selisihHariYmd(r.tanggalYmd, TANGGAL_ACUAN);
      expect(umurHari).toBeGreaterThanOrEqual(1);
      expect(umurHari).toBeLessThanOrEqual(45);
    }

    // Semua 6 metode KB terwakili
    const metodeTercatat = new Set(dataset.kbRecords.map((k) => k.metode));
    for (const opt of DAFTAR_METODE_KB) {
      expect(metodeTercatat.has(opt.value)).toBe(true);
    }

    // Semua vaksin imunisasi berasal dari DAFTAR_VAKSIN
    const namaVaksinResmi = new Set(DAFTAR_VAKSIN.map((v) => v.value));
    for (const dose of dataset.vaccineDoses) {
      expect(namaVaksinResmi.has(dose.jenisVaksin)).toBe(true);
    }

    // Jadwal kontrol: ada yang 1-4 minggu ke depan DAN minimal 2 sudah terlewat
    const kontrolSemua = [
      ...dataset.kbRecords
        .map((k) => k.tanggalKembaliYmd)
        .filter((v): v is string => v !== null),
      ...dataset.immunizationRecords
        .map((i) => i.tanggalBerikutnyaYmd)
        .filter((v): v is string => v !== null),
    ];
    const kontrolMendatang = kontrolSemua.filter((tgl) => {
      const diff = selisihHariYmd(TANGGAL_ACUAN, tgl);
      return diff >= 7 && diff <= 28;
    });
    const kontrolTerlewat = kontrolSemua.filter(
      (tgl) => selisihHariYmd(TANGGAL_ACUAN, tgl) < 0,
    );
    expect(kontrolMendatang.length).toBeGreaterThanOrEqual(4);
    expect(kontrolTerlewat.length).toBeGreaterThanOrEqual(2);
  });

  it("memenuhi syarat janji temu lampau & mendatang serta ringkasan jumlah tabel", () => {
    const dataset = generateDummyDataset(TANGGAL_ACUAN, BIDAN_DUMMY_ID);
    const ringkasan = ringkasanJumlahDataset(dataset);
    expect(ringkasan.patients).toBe(41);
    expect(ringkasan.pregnancy_histories).toBe(9);
    expect(ringkasan.medicines).toBe(27);
    expect(ringkasan.stock_batches).toBe(40);
    expect(ringkasan.medical_records).toBe(92);
    expect(ringkasan.anc_records).toBe(22);
    expect(ringkasan.immunization_records).toBe(14);
    expect(ringkasan.vaccine_doses).toBe(19);
    expect(ringkasan.kb_records).toBe(12);
    expect(ringkasan.general_exam_records).toBe(44);
    expect(ringkasan.record_medicines).toBe(137);
    expect(ringkasan.medical_record_revisions).toBe(2);
    expect(ringkasan.appointments).toBe(30);
    expect(ringkasan.stock_movements).toBe(175);

    const lampau = dataset.appointments.filter(
      (a) => selisihHariYmd(TANGGAL_ACUAN, a.tanggalYmd) <= 0,
    );
    const mendatang = dataset.appointments.filter(
      (a) => selisihHariYmd(TANGGAL_ACUAN, a.tanggalYmd) > 0,
    );

    expect(mendatang.length).toBeGreaterThanOrEqual(12);
    expect(lampau.some((a) => a.status === "SELESAI")).toBe(true);
    expect(lampau.some((a) => a.status === "BATAL")).toBe(true);
    expect(lampau.some((a) => a.status === "DITOLAK")).toBe(true);
    expect(
      lampau.every((a) => a.status !== "MENUNGGU" && a.status !== "DIKONFIRMASI"),
    ).toBe(true);
  });

  it("ekstrakHostDatabase hanya mengembalikan host/port tanpa membocorkan kredensial", () => {
    const host = ekstrakHostDatabase(
      "postgresql://rahasia_user:sandi_sangat_rahasia@db.contoh.supabase.co:5432/postgres?sslmode=require",
    );
    expect(host).toBe("db.contoh.supabase.co:5432");
    expect(host).not.toContain("rahasia_user");
    expect(host).not.toContain("sandi_sangat_rahasia");
    expect(host).not.toContain("postgres");
    expect(ekstrakHostDatabase(undefined)).toContain("belum diatur");
  });
});
