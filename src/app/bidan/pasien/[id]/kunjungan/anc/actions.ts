"use server";

import { redirect } from "next/navigation";
import { requireBidan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ancVisitSchema } from "@/lib/validation/anc";
import {
  hitungHplNaegele,
  hitungUsiaKehamilan,
  parsePureUtcDate,
} from "@/lib/pregnancy";
import { bolehAnc, MIN_UMUR_ANC } from "@/lib/kelayakan";

export interface AncActionState {
  errors?: string[];
  fieldErrors?: Record<string, string[]>;
}

export async function createAncVisitAction(
  patientId: string,
  _prevState: AncActionState,
  formData: FormData,
): Promise<AncActionState> {
  // 1. Keamanan: wajib peran BIDAN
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

  // 2. Validasi dengan Zod di server
  const parsed = ancVisitSchema.safeParse(rawData);
  if (!parsed.success) {
    const flat = parsed.error.flatten();
    return {
      errors: flat.formErrors,
      fieldErrors: flat.fieldErrors,
    };
  }

  // 3. Pastikan pasien valid, aktif, dan memenuhi syarat ANC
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
      errors: ["Data pasien tidak ditemukan atau telah dinonaktifkan."],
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

  // 4. Hitung ulang HPL dan usia kehamilan di server (jangan percaya nilai klien)
  const hplDate = hitungHplNaegele(parsed.data.hpht);
  const usiaKehamilan = hitungUsiaKehamilan(
    parsed.data.hpht,
    parsed.data.tanggalKunjungan,
  );
  const kunjunganDate = parsePureUtcDate(parsed.data.tanggalKunjungan);
  const hphtDate = parsePureUtcDate(parsed.data.hpht);

  // 5. Simpan transaksi MedicalRecord + AncRecord
  let newRecordId: string;
  try {
    const record = await prisma.medicalRecord.create({
      data: {
        patientId,
        jenis: "ANC",
        tanggal: kunjunganDate,
        keluhan: parsed.data.keluhan || null,
        tindakan: parsed.data.tindakan || null,
        catatan: parsed.data.catatan || null,
        anc: {
          create: {
            hpht: hphtDate,
            hpl: hplDate,
            usiaKehamilanMinggu: usiaKehamilan.minggu,
            sistolik: parseInt(parsed.data.sistolik, 10),
            diastolik: parseInt(parsed.data.diastolik, 10),
            beratBadanKg: parseFloat(parsed.data.beratBadanKg),
            tinggiBadanCm: parseFloat(parsed.data.tinggiBadanCm),
            lilaCm: parsed.data.lilaCm ? parseFloat(parsed.data.lilaCm) : null,
            statusTd: parsed.data.statusTd || null,
            tinggiFundusCm: parsed.data.tinggiFundusCm
              ? parseFloat(parsed.data.tinggiFundusCm)
              : null,
            djj: parsed.data.djj ? parseInt(parsed.data.djj, 10) : null,
          },
        },
      },
      select: { id: true },
    });
    newRecordId = record.id;
  } catch {

    return {
      errors: ["Gagal menyimpan kunjungan ANC ke database. Silakan coba lagi."],
    };
  }

  // 6. Alihkan ke halaman sukses kunjungan
  redirect(`/bidan/pasien/${patientId}/kunjungan/anc/sukses?recordId=${newRecordId}`);
}
