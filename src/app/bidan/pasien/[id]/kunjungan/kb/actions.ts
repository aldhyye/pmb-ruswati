"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireBidan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { kbVisitSchema } from "@/lib/validation/kb";
import { type StatusAkseptorCode } from "@/lib/kb";
import { bolehKb, MIN_UMUR_KB } from "@/lib/kelayakan";
import { parsePureUtcDate } from "@/lib/pregnancy";
import { tandaiJanjiSelesaiOtomatis } from "@/lib/queries/booking";

export interface KbActionState {
  errors?: string[];
  fieldErrors?: Record<string, string[]>;
}

export async function createKbVisitAction(
  patientId: string,
  _prevState: KbActionState,
  formData: FormData,
): Promise<KbActionState> {
  // 1. Keamanan: wajib peran BIDAN di baris pertama
  await requireBidan();

  // 2. Pastikan pasien valid, aktif, dan memenuhi syarat KB di server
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
    !bolehKb({
      jenisKelamin: patient.jenisKelamin,
      tanggalLahir: patient.tanggalLahir,
    })
  ) {
    return {
      errors: [
        `Pasien tidak memenuhi syarat layanan KB (layanan hanya untuk perempuan usia minimal ${MIN_UMUR_KB} tahun).`,
      ],
    };
  }

  // 3. Ekstraksi dan parsing FormData
  const rawData: Record<string, unknown> = {
    tanggalKunjungan: formData.get("tanggalKunjungan"),
    statusAkseptor: formData.get("statusAkseptor") || undefined,
    hphtTerakhir: formData.get("hphtTerakhir") || undefined,
    dipastikanTidakHamil:
      formData.get("dipastikanTidakHamil") === "true" ||
      formData.get("dipastikanTidakHamil") === "on",
    metode: formData.get("metode") || undefined,
    sistolik: formData.get("sistolik") || undefined,
    diastolik: formData.get("diastolik") || undefined,
    beratBadanKg: formData.get("beratBadanKg") || undefined,
    tanggalKembali: formData.get("tanggalKembali") || undefined,
    keluhan: formData.get("keluhan") || undefined,
    catatan: formData.get("catatan") || undefined,
  };

  // 4. Validasi Zod di server
  const parsed = kbVisitSchema.safeParse(rawData);
  if (!parsed.success) {
    const flat = parsed.error.flatten();
    return {
      errors: flat.formErrors,
      fieldErrors: flat.fieldErrors as Record<string, string[]>,
    };
  }

  const kunjunganDate = parsePureUtcDate(parsed.data.tanggalKunjungan);
  const tanggalKembaliDate =
    parsed.data.statusAkseptor === "CABUT" || !parsed.data.tanggalKembali
      ? null
      : parsePureUtcDate(parsed.data.tanggalKembali);
  const hphtTerakhirDate = parsed.data.hphtTerakhir
    ? parsePureUtcDate(parsed.data.hphtTerakhir)
    : null;

  // 5. Simpan transaksi MedicalRecord + KbRecord
  try {
    await prisma.$transaction(async (tx) => {
      await tx.medicalRecord.create({
        data: {
          patientId,
          jenis: "KB",
          tanggal: kunjunganDate,
          keluhan: parsed.data.keluhan || null,
          catatan: parsed.data.catatan || null,
          kb: {
            create: {
              metode: parsed.data.metode.trim(),
              statusAkseptor: parsed.data.statusAkseptor as StatusAkseptorCode,
              sistolik: parsed.data.sistolik
                ? parseInt(String(parsed.data.sistolik), 10)
                : null,
              diastolik: parsed.data.diastolik
                ? parseInt(String(parsed.data.diastolik), 10)
                : null,
              beratBadanKg: parsed.data.beratBadanKg
                ? parseFloat(String(parsed.data.beratBadanKg).replace(",", "."))
                : null,
              tanggalKembali: tanggalKembaliDate,
              hphtTerakhir: hphtTerakhirDate,
              dipastikanTidakHamil: Boolean(parsed.data.dipastikanTidakHamil),
            },
          },
        },
        select: { id: true },
      });

      await tandaiJanjiSelesaiOtomatis(tx, patientId, kunjunganDate);
    });
    revalidatePath("/bidan");
    revalidatePath("/bidan/jadwal");
    revalidatePath(`/bidan/pasien/${patientId}`);
  } catch {
    return {
      errors: ["Gagal menyimpan data rekam medis KB. Silakan coba lagi."],
    };
  }

  // 6. Redirect ke halaman detail pasien setelah berhasil
  redirect(`/bidan/pasien/${patientId}`);
}
