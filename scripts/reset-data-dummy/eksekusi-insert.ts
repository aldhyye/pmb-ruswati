import type { Prisma } from "@/generated/prisma/client";
import { parsePureUtcDate } from "@/lib/pregnancy";
import type { DummyDataset } from "./types";

/**
 * Mengisi seluruh tabel operasional dummy secara berurutan sesuai ketergantungan FK
 * di dalam transaksi Prisma yang sedang berlangsung.
 */
export async function isiDataDummyTx(
  tx: Prisma.TransactionClient,
  dataset: DummyDataset,
): Promise<void> {
  await tx.patient.createMany({
    data: dataset.patients.map((p) => ({
      id: p.id,
      nama: p.nama,
      tanggalLahir: parsePureUtcDate(p.tanggalLahirYmd),
      jenisKelamin: p.jenisKelamin,
      alamat: p.alamat,
      telepon: p.telepon,
      namaOrangTua: p.namaOrangTua,
      aktif: p.aktif,
      userId: null,
      createdAt: p.createdAt,
    })),
  });

  await tx.pregnancyHistory.createMany({
    data: dataset.pregnancyHistories.map((h) => ({
      id: h.id,
      patientId: h.patientId,
      tahun: h.tahun,
      hasil: h.hasil,
      usiaKehamilanMinggu: h.usiaKehamilanMinggu,
      kembar: h.kembar,
      beratLahirGram: h.beratLahirGram,
      caraPersalinan: h.caraPersalinan,
      penolong: h.penolong,
      masalah: h.masalah,
    })),
  });

  await tx.medicine.createMany({
    data: dataset.medicines.map((m) => ({
      id: m.id,
      nama: m.nama,
      satuan: m.satuan,
      stok: m.stok,
      batasMinimum: m.batasMinimum,
      aktif: m.aktif,
    })),
  });

  await tx.stockBatch.createMany({
    data: dataset.stockBatches.map((b) => ({
      id: b.id,
      medicineId: b.medicineId,
      kedaluwarsa: b.kedaluwarsaYmd ? parsePureUtcDate(b.kedaluwarsaYmd) : null,
      jumlahAwal: b.jumlahAwal,
      jumlahSisa: b.jumlahSisa,
      createdAt: b.createdAt,
    })),
  });

  await tx.medicalRecord.createMany({
    data: dataset.medicalRecords.map((r) => ({
      id: r.id,
      patientId: r.patientId,
      jenis: r.jenis,
      tanggal: r.tanggal,
      keluhan: r.keluhan,
      tindakan: r.tindakan,
      catatan: r.catatan,
      createdAt: r.createdAt,
    })),
  });

  await tx.ancRecord.createMany({
    data: dataset.ancRecords.map((a) => ({
      recordId: a.recordId,
      hpht: parsePureUtcDate(a.hphtYmd),
      hpl: parsePureUtcDate(a.hplYmd),
      usiaKehamilanMinggu: a.usiaKehamilanMinggu,
      sistolik: a.sistolik,
      diastolik: a.diastolik,
      beratBadanKg: a.beratBadanKg,
      tinggiBadanCm: a.tinggiBadanCm,
      lilaCm: a.lilaCm,
      statusTd: a.statusTd,
      tinggiFundusCm: a.tinggiFundusCm,
      djj: a.djj,
    })),
  });

  await tx.immunizationRecord.createMany({
    data: dataset.immunizationRecords.map((im) => ({
      recordId: im.recordId,
      jenisVaksin: im.jenisVaksin,
      beratBadanKg: im.beratBadanKg,
      tinggiBadanCm: im.tinggiBadanCm,
      lingkarKepalaCm: im.lingkarKepalaCm,
      tanggalBerikutnya: im.tanggalBerikutnyaYmd
        ? parsePureUtcDate(im.tanggalBerikutnyaYmd)
        : null,
    })),
  });

  await tx.vaccineDose.createMany({
    data: dataset.vaccineDoses.map((d) => ({
      id: d.id,
      recordId: d.recordId,
      jenisVaksin: d.jenisVaksin,
      dosisKe: d.dosisKe,
    })),
  });

  await tx.kbRecord.createMany({
    data: dataset.kbRecords.map((k) => ({
      recordId: k.recordId,
      metode: k.metode,
      statusAkseptor: k.statusAkseptor,
      sistolik: k.sistolik,
      diastolik: k.diastolik,
      beratBadanKg: k.beratBadanKg,
      tanggalKembali: k.tanggalKembaliYmd
        ? parsePureUtcDate(k.tanggalKembaliYmd)
        : null,
      hphtTerakhir: k.hphtTerakhirYmd
        ? parsePureUtcDate(k.hphtTerakhirYmd)
        : null,
      dipastikanTidakHamil: k.dipastikanTidakHamil,
    })),
  });

  await tx.generalExamRecord.createMany({
    data: dataset.generalExamRecords.map((g) => ({
      recordId: g.recordId,
      sistolik: g.sistolik,
      diastolik: g.diastolik,
      suhuC: g.suhuC,
      nadi: g.nadi,
      napas: g.napas,
      beratBadanKg: g.beratBadanKg,
      diagnosis: g.diagnosis,
    })),
  });

  await tx.recordMedicine.createMany({
    data: dataset.recordMedicines.map((rm) => ({
      id: rm.id,
      recordId: rm.recordId,
      medicineId: rm.medicineId,
      jumlahKeluar: rm.jumlahKeluar,
      namaObat: rm.namaObat,
      jumlah: rm.jumlah,
      aturanPakai: rm.aturanPakai,
    })),
  });

  await tx.stockMovement.createMany({
    data: dataset.stockMovements.map((sm) => ({
      id: sm.id,
      medicineId: sm.medicineId,
      batchId: sm.batchId,
      recordMedicineId: sm.recordMedicineId,
      tipe: sm.tipe,
      alasan: sm.alasan,
      jumlah: sm.jumlah,
      kedaluwarsa: sm.kedaluwarsaYmd
        ? parsePureUtcDate(sm.kedaluwarsaYmd)
        : null,
      catatan: sm.catatan,
      createdAt: sm.createdAt,
    })),
  });

  if (dataset.revisions.length > 0) {
    await tx.medicalRecordRevision.createMany({
      data: dataset.revisions.map((rev) => ({
        id: rev.id,
        recordId: rev.recordId,
        diubahOlehId: rev.diubahOlehId,
        diubahPada: rev.diubahPada,
        alasan: rev.alasan,
        snapshotSebelum:
          rev.snapshotSebelum as unknown as Prisma.InputJsonValue,
      })),
    });
  }

  await tx.appointment.createMany({
    data: dataset.appointments.map((a) => ({
      id: a.id,
      patientId: a.patientId,
      tanggal: parsePureUtcDate(a.tanggalYmd),
      keluhan: a.keluhan,
      status: a.status,
      alasanTolak: a.alasanTolak,
      jenis: a.jenis,
      createdAt: a.createdAt,
    })),
  });
}
