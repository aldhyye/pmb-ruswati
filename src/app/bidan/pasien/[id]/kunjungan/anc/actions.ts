"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireBidan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ancVisitSchema } from "@/lib/validation/anc";
import { prescribedMedicinesListSchema } from "@/lib/validation/obat-diberikan";
import {
  hitungHplNaegele,
  hitungUsiaKehamilan,
  parsePureUtcDate,
} from "@/lib/pregnancy";
import { bolehAnc, MIN_UMUR_ANC } from "@/lib/kelayakan";
import {
  parseDraftPregnancyHistories,
  type DraftHistoryToSave,
} from "./parse-draft-histories";
import { saveAncTransaction } from "./save-anc-transaction";

export interface AncActionState {
  errors?: string[];
  fieldErrors?: Record<string, string[]>;
}

export async function createAncVisitAction(
  patientId: string,
  _prevState: AncActionState,
  formData: FormData,
): Promise<AncActionState> {
  // 1. Keamanan: wajib peran BIDAN di baris pertama
  await requireBidan();

  const rawData: Record<string, unknown> = {
    tanggalKunjungan: formData.get("tanggalKunjungan"),
    sistolik: formData.get("sistolik"),
    diastolik: formData.get("diastolik"),
    beratBadanKg: formData.get("beratBadanKg"),
    tinggiBadanCm: formData.get("tinggiBadanCm"),
    lilaCm: formData.get("lilaCm") || undefined,
    statusTd: formData.get("statusTd") || undefined,
    tinggiFundusCm: formData.get("tinggiFundusCm") || undefined,
    djj: formData.get("djj") || undefined,
    keluhan: formData.get("keluhan") || undefined,
    hpht: formData.get("hpht"),
    tindakan: formData.get("tindakan") || undefined,
    catatan: formData.get("catatan") || undefined,
  };

  // 2. Parse dan validasi daftar obat yang diberikan
  const medicinesJson = formData.get("medicinesJson") as string | null;
  if (medicinesJson) {
    try {
      const parsedJson = JSON.parse(medicinesJson);
      const parsedMeds = prescribedMedicinesListSchema.safeParse(parsedJson);
      if (!parsedMeds.success) {
        const flat = parsedMeds.error.flatten();
        const msg =
          flat.formErrors[0] ||
          Object.values(flat.fieldErrors).flat()[0] ||
          "Daftar obat tidak valid.";
        return { errors: [msg] };
      }
      rawData.medicines = parsedMeds.data;
    } catch {
      return { errors: ["Format data obat tidak valid."] };
    }
  } else {
    rawData.medicines = [];
  }

  // 3. Validasi dengan Zod di server
  const parsed = ancVisitSchema.safeParse(rawData);
  if (!parsed.success) {
    const flat = parsed.error.flatten();
    return {
      errors: flat.formErrors,
      fieldErrors: flat.fieldErrors,
    };
  }

  // 4. Pastikan pasien valid, aktif, dan memenuhi syarat ANC
  const patient = await prisma.patient.findUnique({
    where: { id: patientId },
    select: {
      id: true,
      jenisKelamin: true,
      tanggalLahir: true,
      aktif: true,
    },
  });

  if (!patient || !patient.aktif) {
    return {
      errors: ["Pasien nonaktif. Aktifkan kembali untuk mencatat kunjungan."],
    };
  }

  if (
    !bolehAnc({
      jenisKelamin: patient.jenisKelamin,
      tanggalLahir: patient.tanggalLahir,
    })
  ) {
    return {
      errors: [
        `Pasien tidak memenuhi syarat layanan ANC (layanan hanya untuk perempuan usia minimal ${MIN_UMUR_ANC} tahun).`,
      ],
    };
  }

  // Cek apakah ini ANC pertama
  const ancCount = await prisma.medicalRecord.count({
    where: { patientId, jenis: "ANC" },
  });
  const isFirstAnc = ancCount === 0;

  const riwayatPilihan = formData.get("riwayatPilihan") as string | null;
  const draftHistoriesRaw = formData.get("draftHistories") as string | null;
  let draftHistoriesToSave: DraftHistoryToSave[] = [];

  if (isFirstAnc) {
    const existingHistoriesCount = await prisma.pregnancyHistory.count({
      where: { patientId },
    });

    if (existingHistoriesCount === 0 && !riwayatPilihan) {
      return {
        errors: [
          "Pilih apakah pasien memiliki riwayat kehamilan sebelumnya atau merupakan kehamilan pertama.",
        ],
      };
    }

    if (draftHistoriesRaw) {
      const patientTahunLahir = new Date(patient.tanggalLahir).getFullYear();
      const res = parseDraftPregnancyHistories(draftHistoriesRaw, patientTahunLahir);
      if (res.error) {
        return { errors: [res.error] };
      }
      draftHistoriesToSave = res.histories || [];
    }

    if (
      riwayatPilihan === "ADA_RIWAYAT" &&
      existingHistoriesCount === 0 &&
      draftHistoriesToSave.length === 0
    ) {
      return {
        errors: [
          "Tambahkan minimal satu riwayat kehamilan sebelumnya atau pilih kehamilan pertama.",
        ],
      };
    }
  }

  // 5. Hitung ulang HPL dan usia kehamilan di server
  const hplDate = hitungHplNaegele(parsed.data.hpht);
  const usiaKehamilan = hitungUsiaKehamilan(
    parsed.data.hpht,
    parsed.data.tanggalKunjungan,
  );
  const kunjunganDate = parsePureUtcDate(parsed.data.tanggalKunjungan);
  const hphtDate = parsePureUtcDate(parsed.data.hpht);

  const validMedicines = (parsed.data.medicines || []).filter((m) =>
    Boolean(m.namaObat?.trim()),
  );

  // 6. Simpan transaksi MedicalRecord + AncRecord + PregnancyHistory + RecordMedicine + FEFO
  let newRecordId: string;
  try {
    const { record, medsResult } = await saveAncTransaction({
      patientId,
      parsedData: parsed.data,
      kunjunganDate,
      hphtDate,
      hplDate,
      usiaKehamilanMinggu: usiaKehamilan.minggu,
      isFirstAnc,
      draftHistoriesToSave,
      validMedicines,
    });
    newRecordId = record.id;

    // Revalidasi cache halaman obat dan pasien bila ada perubahan stok
    revalidatePath("/bidan");
    revalidatePath("/bidan/obat");
    revalidatePath("/bidan/obat/pergerakan");
    revalidatePath(`/bidan/pasien/${patientId}`);
    for (const medId of medsResult.affectedMedicineIds) {
      revalidatePath(`/bidan/obat/${medId}`);
    }
  } catch (error) {
    if (error instanceof Error) {
      return {
        errors: [error.message],
      };
    }
    return {
      errors: ["Gagal menyimpan kunjungan ANC ke database. Silakan coba lagi."],
    };
  }

  // 7. Alihkan ke halaman sukses kunjungan
  redirect(`/bidan/pasien/${patientId}/kunjungan/anc/sukses?recordId=${newRecordId}`);
}
