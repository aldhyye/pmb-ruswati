import { prisma } from "@/lib/prisma";
import type { ImmunizationVisitInput } from "@/lib/validation/imunisasi";
import type { KbVisitInput } from "@/lib/validation/kb";
import { buatSnapshotKunjungan, simpanRevisiKunjungan, apakahAdaPerubahanKunjungan } from "./revisi-kunjungan";
import { DataSudahBerubahError, type EditVisitBaseParams } from "./edit-kunjungan-types";

export async function editImmunizationVisitQuery(
  params: EditVisitBaseParams & {
    parsedData: ImmunizationVisitInput;
    kunjunganDate: Date;
    tanggalBerikutnyaDate: Date | null;
    validDoses: Array<{ jenisVaksin: string; dosisKe: number | null }>;
  },
) {
  const {
    patientId,
    recordId,
    diubahOlehId,
    alasanKoreksi,
    terakhirDiperbarui,
    parsedData,
    kunjunganDate,
    tanggalBerikutnyaDate,
    validDoses,
  } = params;

  return await prisma.$transaction(async (tx) => {
    const existing = await tx.medicalRecord.findUnique({
      where: { id: recordId },
      include: {
        imunisasi: { include: { doses: true } },
      },
    });

    if (!existing || existing.patientId !== patientId) {
      throw new Error("Rekam medis kunjungan tidak ditemukan.");
    }

    if (terakhirDiperbarui && existing.updatedAt.toISOString() !== terakhirDiperbarui) {
      throw new DataSudahBerubahError();
    }

    const snapshotSebelum = buatSnapshotKunjungan(existing);
    const adaPerubahan = apakahAdaPerubahanKunjungan(snapshotSebelum, parsedData);
    if (!adaPerubahan) {
      return { success: true, noChange: true };
    }

    await simpanRevisiKunjungan(tx, {
      recordId,
      diubahOlehId,
      alasan: alasanKoreksi,
      snapshotSebelum,
    });

    await tx.medicalRecord.update({
      where: { id: recordId },
      data: {
        tanggal: kunjunganDate,
        keluhan: parsedData.keluhan || null,
        catatan: parsedData.catatan || null,
        updatedAt: new Date(),
        imunisasi: {
          update: {
            beratBadanKg: parsedData.beratBadanKg ? parseFloat(String(parsedData.beratBadanKg).replace(",", ".")) : null,
            tinggiBadanCm: parsedData.tinggiBadanCm ? parseFloat(String(parsedData.tinggiBadanCm).replace(",", ".")) : null,
            lingkarKepalaCm: parsedData.lingkarKepalaCm ? parseFloat(String(parsedData.lingkarKepalaCm).replace(",", ".")) : null,
            tanggalBerikutnya: tanggalBerikutnyaDate,
          },
        },
      },
    });

    await tx.vaccineDose.deleteMany({ where: { recordId } });
    if (validDoses.length > 0) {
      await tx.vaccineDose.createMany({
        data: validDoses.map((d) => ({
          recordId,
          jenisVaksin: d.jenisVaksin,
          dosisKe: d.dosisKe,
        })),
      });
    }

    return { success: true, noChange: false };
  });
}

export async function editKbVisitQuery(
  params: EditVisitBaseParams & {
    parsedData: KbVisitInput;
    kunjunganDate: Date;
    tanggalKembaliDate: Date | null;
    hphtTerakhirDate: Date | null;
  },
) {
  const {
    patientId,
    recordId,
    diubahOlehId,
    alasanKoreksi,
    terakhirDiperbarui,
    parsedData,
    kunjunganDate,
    tanggalKembaliDate,
    hphtTerakhirDate,
  } = params;

  return await prisma.$transaction(async (tx) => {
    const existing = await tx.medicalRecord.findUnique({
      where: { id: recordId },
      include: { kb: true },
    });

    if (!existing || existing.patientId !== patientId) {
      throw new Error("Rekam medis kunjungan tidak ditemukan.");
    }

    if (terakhirDiperbarui && existing.updatedAt.toISOString() !== terakhirDiperbarui) {
      throw new DataSudahBerubahError();
    }

    const snapshotSebelum = buatSnapshotKunjungan(existing);
    const adaPerubahan = apakahAdaPerubahanKunjungan(snapshotSebelum, parsedData);
    if (!adaPerubahan) {
      return { success: true, noChange: true };
    }

    await simpanRevisiKunjungan(tx, {
      recordId,
      diubahOlehId,
      alasan: alasanKoreksi,
      snapshotSebelum,
    });

    await tx.medicalRecord.update({
      where: { id: recordId },
      data: {
        tanggal: kunjunganDate,
        keluhan: parsedData.keluhan || null,
        catatan: parsedData.catatan || null,
        updatedAt: new Date(),
        kb: {
          update: {
            metode: parsedData.metode,
            statusAkseptor: parsedData.statusAkseptor || null,
            sistolik: parsedData.sistolik ? parseInt(String(parsedData.sistolik), 10) : null,
            diastolik: parsedData.diastolik ? parseInt(String(parsedData.diastolik), 10) : null,
            beratBadanKg: parsedData.beratBadanKg ? parseFloat(String(parsedData.beratBadanKg).replace(",", ".")) : null,
            tanggalKembali: tanggalKembaliDate,
            hphtTerakhir: hphtTerakhirDate,
            dipastikanTidakHamil: parsedData.dipastikanTidakHamil,
          },
        },
      },
    });

    return { success: true, noChange: false };
  });
}

