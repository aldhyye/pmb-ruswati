import { prisma } from "@/lib/prisma";
import type { AncVisitInput } from "@/lib/validation/anc";
import type { GeneralVisitInput } from "@/lib/validation/umum";
import type { SimpanObatInputItem } from "./obat-diberikan";
import { koreksiStokKunjungan } from "./koreksi-stok-kunjungan";
import { buatSnapshotKunjungan, simpanRevisiKunjungan, apakahAdaPerubahanKunjungan } from "./revisi-kunjungan";
import { DataSudahBerubahError, type EditVisitBaseParams } from "./edit-kunjungan-types";

export async function editAncVisitQuery(
  params: EditVisitBaseParams & {
    parsedData: AncVisitInput;
    kunjunganDate: Date;
    hphtDate: Date;
    hplDate: Date;
    usiaKehamilanMinggu: number;
    validMedicines: SimpanObatInputItem[];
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
    hphtDate,
    hplDate,
    usiaKehamilanMinggu,
    validMedicines,
  } = params;

  return await prisma.$transaction(async (tx) => {
    const existing = await tx.medicalRecord.findUnique({
      where: { id: recordId },
      include: {
        anc: true,
        obat: { include: { movements: true } },
      },
    });

    if (!existing || existing.patientId !== patientId) {
      throw new Error("Rekam medis kunjungan tidak ditemukan.");
    }

    if (terakhirDiperbarui && existing.updatedAt.toISOString() !== terakhirDiperbarui) {
      throw new DataSudahBerubahError();
    }

    const snapshotSebelum = buatSnapshotKunjungan(existing);
    const adaPerubahan = apakahAdaPerubahanKunjungan(snapshotSebelum, parsedData, validMedicines);
    if (!adaPerubahan) {
      return { success: true, noChange: true, affectedMedicineIds: [] };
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
        tindakan: parsedData.tindakan || null,
        catatan: parsedData.catatan || null,
        updatedAt: new Date(),
        anc: {
          update: {
            hpht: hphtDate,
            hpl: hplDate,
            usiaKehamilanMinggu,
            sistolik: parseInt(parsedData.sistolik, 10),
            diastolik: parseInt(parsedData.diastolik, 10),
            beratBadanKg: parseFloat(parsedData.beratBadanKg.replace(",", ".")),
            tinggiBadanCm: parseFloat(parsedData.tinggiBadanCm.replace(",", ".")),
            lilaCm: parsedData.lilaCm != null ? Number(parsedData.lilaCm) : null,
            statusTd: parsedData.statusTd || null,
            tinggiFundusCm: parsedData.tinggiFundusCm != null ? Number(parsedData.tinggiFundusCm) : null,
            djj: parsedData.djj != null ? Number(parsedData.djj) : null,
          },
        },
      },
    });

    const koreksiResult = await koreksiStokKunjungan(tx, recordId, validMedicines);

    return { success: true, noChange: false, affectedMedicineIds: koreksiResult.affectedMedicineIds };
  });
}

export async function editGeneralVisitQuery(
  params: EditVisitBaseParams & {
    parsedData: GeneralVisitInput;
    kunjunganDate: Date;
    validMedicines: SimpanObatInputItem[];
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
    validMedicines,
  } = params;

  return await prisma.$transaction(async (tx) => {
    const existing = await tx.medicalRecord.findUnique({
      where: { id: recordId },
      include: {
        umum: true,
        obat: { include: { movements: true } },
      },
    });

    if (!existing || existing.patientId !== patientId) {
      throw new Error("Rekam medis kunjungan tidak ditemukan.");
    }

    if (terakhirDiperbarui && existing.updatedAt.toISOString() !== terakhirDiperbarui) {
      throw new DataSudahBerubahError();
    }

    const snapshotSebelum = buatSnapshotKunjungan(existing);
    const adaPerubahan = apakahAdaPerubahanKunjungan(snapshotSebelum, parsedData, validMedicines);
    if (!adaPerubahan) {
      return { success: true, noChange: true, affectedMedicineIds: [] };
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
        tindakan: parsedData.tindakan || null,
        updatedAt: new Date(),
        umum: {
          update: {
            sistolik: parsedData.sistolik ? parseInt(String(parsedData.sistolik), 10) : null,
            diastolik: parsedData.diastolik ? parseInt(String(parsedData.diastolik), 10) : null,
            suhuC: parsedData.suhuC ? parseFloat(String(parsedData.suhuC).replace(",", ".")) : null,
            nadi: parsedData.nadi ? parseInt(String(parsedData.nadi), 10) : null,
            napas: parsedData.napas ? parseInt(String(parsedData.napas), 10) : null,
            beratBadanKg: parsedData.beratBadanKg ? parseFloat(String(parsedData.beratBadanKg).replace(",", ".")) : null,
            diagnosis: parsedData.diagnosis || null,
          },
        },
      },
    });

    const koreksiResult = await koreksiStokKunjungan(tx, recordId, validMedicines);

    return { success: true, noChange: false, affectedMedicineIds: koreksiResult.affectedMedicineIds };
  });
}

