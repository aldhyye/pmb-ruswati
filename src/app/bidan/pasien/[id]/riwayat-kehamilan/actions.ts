"use server";

import { revalidatePath } from "next/cache";
import { requireBidan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { pregnancyHistorySchema } from "@/lib/validation/riwayat-kehamilan";
import { bolehAnc, MIN_UMUR_ANC } from "@/lib/kelayakan";
import type {
  HasilKehamilan,
  CaraPersalinan,
  PenolongPersalinan,
} from "@/lib/pregnancy-history-utils";

export interface PregnancyHistoryRecordItem {
  id: string;
  patientId: string;
  tahun: number;
  hasil: HasilKehamilan;
  usiaKehamilanMinggu?: number | null;
  kembar: boolean;
  beratLahirGram?: number | null;
  caraPersalinan?: CaraPersalinan | null;
  penolong?: PenolongPersalinan | null;
  masalah?: string | null;
}

export interface PregnancyHistoryActionState {
  success?: boolean;
  data?: PregnancyHistoryRecordItem;
  errors?: string[];
  fieldErrors?: Record<string, string[]>;
}

export async function createPregnancyHistoryAction(
  patientId: string,
  _prevState: PregnancyHistoryActionState,
  formData: FormData,
): Promise<PregnancyHistoryActionState> {
  // 1. Keamanan: wajib peran BIDAN di baris pertama
  await requireBidan();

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
      errors: ["Pasien tidak ditemukan atau telah dinonaktifkan."],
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
        `Pasien tidak memenuhi syarat pencatatan riwayat kehamilan (layanan hanya untuk perempuan usia minimal ${MIN_UMUR_ANC} tahun).`,
      ],
    };
  }

  const tahunLahirPasien = new Date(patient.tanggalLahir).getFullYear();

  const rawData: Record<string, unknown> = {
    tahun: formData.get("tahun"),
    hasil: formData.get("hasil"),
    usiaKehamilanMinggu: formData.get("usiaKehamilanMinggu") || undefined,
    kembar: formData.get("kembar") === "true",
    beratLahirGram: formData.get("beratLahirGram") || undefined,
    caraPersalinan: formData.get("caraPersalinan") || undefined,
    penolong: formData.get("penolong") || undefined,
    masalah: formData.get("masalah") || undefined,
    tahunLahirPasien,
  };

  // 2. Validasi dengan Zod di server
  const parsed = pregnancyHistorySchema.safeParse(rawData);
  if (!parsed.success) {
    const flat = parsed.error.flatten();
    return {
      errors: flat.formErrors,
      fieldErrors: flat.fieldErrors,
    };
  }

  // 3. Field tersembunyi / tidak berlaku dikosongkan di server bila hasil adalah KEGUGURAN
  const isKeguguran = parsed.data.hasil === "KEGUGURAN";
  const finalKembar = isKeguguran ? false : ("kembar" in parsed.data ? Boolean(parsed.data.kembar) : false);
  const finalBeratLahir =
    isKeguguran || !("beratLahirGram" in parsed.data) || parsed.data.beratLahirGram == null
      ? null
      : Number(parsed.data.beratLahirGram);
  const finalCaraPersalinan =
    isKeguguran || !("caraPersalinan" in parsed.data) || !parsed.data.caraPersalinan
      ? null
      : (parsed.data.caraPersalinan as CaraPersalinan);
  const finalPenolong =
    isKeguguran || !("penolong" in parsed.data) || !parsed.data.penolong
      ? null
      : (parsed.data.penolong as PenolongPersalinan);

  try {
    const record = await prisma.pregnancyHistory.create({
      data: {
        patientId,
        tahun: parseInt(parsed.data.tahun, 10),
        hasil: parsed.data.hasil as HasilKehamilan,
        usiaKehamilanMinggu:
          parsed.data.usiaKehamilanMinggu != null
            ? Number(parsed.data.usiaKehamilanMinggu)
            : null,
        kembar: finalKembar,
        beratLahirGram: finalBeratLahir,
        caraPersalinan: finalCaraPersalinan,
        penolong: finalPenolong,
        masalah: parsed.data.masalah || null,
      },
    });

    revalidatePath(`/bidan/pasien/${patientId}`);

    return {
      success: true,
      data: {
        id: record.id,
        patientId: record.patientId,
        tahun: record.tahun,
        hasil: record.hasil as HasilKehamilan,
        usiaKehamilanMinggu: record.usiaKehamilanMinggu,
        kembar: record.kembar,
        beratLahirGram: record.beratLahirGram,
        caraPersalinan: record.caraPersalinan as CaraPersalinan | null,
        penolong: record.penolong as PenolongPersalinan | null,
        masalah: record.masalah,
      },
    };
  } catch {
    return {
      errors: ["Gagal menyimpan riwayat kehamilan. Silakan coba lagi."],
    };
  }
}

export async function updatePregnancyHistoryAction(
  historyId: string,
  patientId: string,
  _prevState: PregnancyHistoryActionState,
  formData: FormData,
): Promise<PregnancyHistoryActionState> {
  // 1. Keamanan: wajib peran BIDAN di baris pertama
  await requireBidan();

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
      errors: ["Pasien tidak ditemukan atau telah dinonaktifkan."],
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
        `Pasien tidak memenuhi syarat pencatatan riwayat kehamilan (layanan hanya untuk perempuan usia minimal ${MIN_UMUR_ANC} tahun).`,
      ],
    };
  }

  const tahunLahirPasien = new Date(patient.tanggalLahir).getFullYear();

  const rawData: Record<string, unknown> = {
    tahun: formData.get("tahun"),
    hasil: formData.get("hasil"),
    usiaKehamilanMinggu: formData.get("usiaKehamilanMinggu") || undefined,
    kembar: formData.get("kembar") === "true",
    beratLahirGram: formData.get("beratLahirGram") || undefined,
    caraPersalinan: formData.get("caraPersalinan") || undefined,
    penolong: formData.get("penolong") || undefined,
    masalah: formData.get("masalah") || undefined,
    tahunLahirPasien,
  };

  // 2. Validasi dengan Zod di server
  const parsed = pregnancyHistorySchema.safeParse(rawData);
  if (!parsed.success) {
    const flat = parsed.error.flatten();
    return {
      errors: flat.formErrors,
      fieldErrors: flat.fieldErrors,
    };
  }

  // 3. Field tersembunyi / tidak berlaku dikosongkan di server bila hasil adalah KEGUGURAN
  const isKeguguran = parsed.data.hasil === "KEGUGURAN";
  const finalKembar = isKeguguran ? false : ("kembar" in parsed.data ? Boolean(parsed.data.kembar) : false);
  const finalBeratLahir =
    isKeguguran || !("beratLahirGram" in parsed.data) || parsed.data.beratLahirGram == null
      ? null
      : Number(parsed.data.beratLahirGram);
  const finalCaraPersalinan =
    isKeguguran || !("caraPersalinan" in parsed.data) || !parsed.data.caraPersalinan
      ? null
      : (parsed.data.caraPersalinan as CaraPersalinan);
  const finalPenolong =
    isKeguguran || !("penolong" in parsed.data) || !parsed.data.penolong
      ? null
      : (parsed.data.penolong as PenolongPersalinan);

  try {
    const record = await prisma.pregnancyHistory.update({
      where: { id: historyId },
      data: {
        tahun: parseInt(parsed.data.tahun, 10),
        hasil: parsed.data.hasil as HasilKehamilan,
        usiaKehamilanMinggu:
          parsed.data.usiaKehamilanMinggu != null
            ? Number(parsed.data.usiaKehamilanMinggu)
            : null,
        kembar: finalKembar,
        beratLahirGram: finalBeratLahir,
        caraPersalinan: finalCaraPersalinan,
        penolong: finalPenolong,
        masalah: parsed.data.masalah || null,
      },
    });

    revalidatePath(`/bidan/pasien/${patientId}`);

    return {
      success: true,
      data: {
        id: record.id,
        patientId: record.patientId,
        tahun: record.tahun,
        hasil: record.hasil as HasilKehamilan,
        usiaKehamilanMinggu: record.usiaKehamilanMinggu,
        kembar: record.kembar,
        beratLahirGram: record.beratLahirGram,
        caraPersalinan: record.caraPersalinan as CaraPersalinan | null,
        penolong: record.penolong as PenolongPersalinan | null,
        masalah: record.masalah,
      },
    };
  } catch {
    return {
      errors: ["Gagal memperbarui riwayat kehamilan. Silakan coba lagi."],
    };
  }
}
