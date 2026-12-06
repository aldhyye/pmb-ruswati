import { Prisma, type PrismaClient } from "@/generated/prisma/client";
import type { DummyDataset } from "./types";
import { ringkasanJumlahDataset } from "./generator";
import { isiDataDummyTx } from "./eksekusi-insert";

export interface HasilEksekusiReset {
  profilesSebelum: number;
  profilesSesudah: number;
  rmSeqPertama: number | null;
  rmSeqTerakhir: number | null;
  jumlahDibuat: Record<string, number>;
}

/**
 * Menjalankan Tahap A (penghapusan berurutan, reset clinic_settings & sekuens rmSeq)
 * dan Tahap B (pengisian data dummy) dalam SATU transaksi Prisma atomik.
 * Gagal di langkah mana pun akan otomatis membatalkan seluruh perubahan (rollback).
 */
export async function jalankanResetDanSeed(
  prisma: PrismaClient,
  dataset: DummyDataset,
): Promise<HasilEksekusiReset> {
  return prisma.$transaction(
    async (tx) => {
      const profilesSebelum = await tx.profile.count();

      // === TAHAP A: Hapus semua data operasional sesuai urutan FK ketat ===
      await tx.stockMovement.deleteMany();
      await tx.recordMedicine.deleteMany();
      await tx.vaccineDose.deleteMany();
      await tx.ancRecord.deleteMany();
      await tx.immunizationRecord.deleteMany();
      await tx.kbRecord.deleteMany();
      await tx.generalExamRecord.deleteMany();
      await tx.medicalRecordRevision.deleteMany();
      await tx.medicalRecord.deleteMany();
      await tx.pregnancyHistory.deleteMany();
      await tx.appointment.deleteMany();
      await tx.stockBatch.deleteMany();
      await tx.medicine.deleteMany();
      await tx.patient.deleteMany();
      await tx.clinicClosure.deleteMany();
      await tx.loginThrottle.deleteMany();

      // Reset clinic_settings (id = 1) ke nilai bawaan
      await tx.clinicSetting.deleteMany({ where: { id: { not: 1 } } });
      await tx.clinicSetting.upsert({
        where: { id: 1 },
        update: {
          kuotaHarian: 10,
          hariBuka: "1,2,3,4,5,6",
          maksHariBooking: 14,
          noWhatsapp: null,
          alamatPraktik: null,
        },
        create: {
          id: 1,
          kuotaHarian: 10,
          hariBuka: "1,2,3,4,5,6",
          maksHariBooking: 14,
          noWhatsapp: null,
          alamatPraktik: null,
        },
      });

      // Reset sekuens patients.rmSeq agar pasien dummy pertama mendapat nomor RM 1
      await tx.$queryRaw(
        Prisma.sql`SELECT setval(pg_get_serial_sequence('public.patients', 'rmSeq'), 1, false)`,
      );

      // === TAHAP B: Isi data dummy berurutan sesuai ketergantungan FK ===
      await isiDataDummyTx(tx, dataset);

      // Verifikasi tabel profiles tidak tersentuh
      const profilesSesudah = await tx.profile.count();
      if (profilesSesudah !== profilesSebelum) {
        throw new Error(
          `Integritas gagal: jumlah profiles berubah (${profilesSebelum} -> ${profilesSesudah}). Transaksi dibatalkan.`,
        );
      }

      const rmAgg = await tx.patient.aggregate({
        _min: { rmSeq: true },
        _max: { rmSeq: true },
      });

      if (rmAgg._min.rmSeq !== 1) {
        throw new Error(
          `Integritas gagal: rmSeq pertama seharusnya 1, ditemukan ${String(rmAgg._min.rmSeq)}. Transaksi dibatalkan.`,
        );
      }

      return {
        profilesSebelum,
        profilesSesudah,
        rmSeqPertama: rmAgg._min.rmSeq,
        rmSeqTerakhir: rmAgg._max.rmSeq,
        jumlahDibuat: ringkasanJumlahDataset(dataset),
      };
    },
    { maxWait: 30_000, timeout: 120_000 },
  );
}
