"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireBidan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ancVisitSchema } from "@/lib/validation/anc";
import {
  deserialisasiDaftarObat,
  MEDICINES_FORM_KEY,
  petakanZodKeFieldErrors,
} from "@/lib/validation/obat-diberikan";
import {
  hitungHplNaegele,
  hitungUsiaKehamilan,
  parsePureUtcDate,
} from "@/lib/pregnancy";
import { bolehAnc, MIN_UMUR_ANC } from "@/lib/kelayakan";
import { editAncVisitQuery, DataSudahBerubahError } from "@/lib/queries/edit-kunjungan";
import type { EditVisitActionState } from "./types";

export async function editAncVisitAction(
  patientId: string,
  recordId: string,
  _prevState: EditVisitActionState,
  formData: FormData,
): Promise<EditVisitActionState> {
  const { user: bidanUser } = await requireBidan();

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
    medicines: deserialisasiDaftarObat(formData.get(MEDICINES_FORM_KEY)),
  };

  const parsed = ancVisitSchema.safeParse(rawData);
  if (!parsed.success) {
    return {
      errors: parsed.error.flatten().formErrors,
      fieldErrors: petakanZodKeFieldErrors(parsed.error),
    };
  }

  const patient = await prisma.patient.findUnique({
    where: { id: patientId },
    select: { jenisKelamin: true, tanggalLahir: true, aktif: true },
  });

  if (!patient || !patient.aktif) {
    return { errors: ["Pasien nonaktif. Aktifkan kembali untuk mengubah kunjungan."] };
  }

  if (!bolehAnc({ jenisKelamin: patient.jenisKelamin, tanggalLahir: patient.tanggalLahir })) {
    return { errors: [`Pasien tidak memenuhi syarat ANC (hanya perempuan min. ${MIN_UMUR_ANC} thn).`] };
  }

  const hplDate = hitungHplNaegele(parsed.data.hpht);
  const usiaKehamilan = hitungUsiaKehamilan(parsed.data.hpht, parsed.data.tanggalKunjungan);
  const kunjunganDate = parsePureUtcDate(parsed.data.tanggalKunjungan);
  const hphtDate = parsePureUtcDate(parsed.data.hpht);
  const validMedicines = (parsed.data.medicines || []).filter((m) => Boolean(m.namaObat?.trim()));
  const alasanKoreksi = (formData.get("alasanKoreksi") as string) || null;
  const terakhirDiperbarui = (formData.get("terakhirDiperbarui") as string) || null;

  try {
    const res = await editAncVisitQuery({
      patientId,
      recordId,
      diubahOlehId: bidanUser.id,
      alasanKoreksi,
      terakhirDiperbarui,
      parsedData: parsed.data,
      kunjunganDate,
      hphtDate,
      hplDate,
      usiaKehamilanMinggu: usiaKehamilan.minggu,
      validMedicines,
    });

    revalidatePath("/bidan");
    revalidatePath("/bidan/kunjungan");
    revalidatePath(`/bidan/pasien/${patientId}`);
    revalidatePath(`/bidan/pasien/${patientId}/kunjungan/${recordId}`);
    for (const medId of res.affectedMedicineIds || []) {
      revalidatePath(`/bidan/obat/${medId}`);
    }
    if ((res.affectedMedicineIds || []).length > 0) {
      revalidatePath("/bidan/obat");
      revalidatePath("/bidan/obat/pergerakan");
    }
  } catch (err) {
    if (err instanceof DataSudahBerubahError) {
      return { errors: [err.message] };
    }
    return { errors: [err instanceof Error ? err.message : "Gagal memperbarui kunjungan ANC."] };
  }

  redirect(`/bidan/pasien/${patientId}/kunjungan/${recordId}`);
}

