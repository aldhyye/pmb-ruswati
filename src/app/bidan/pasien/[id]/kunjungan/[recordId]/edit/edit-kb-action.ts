"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireBidan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { kbVisitSchema } from "@/lib/validation/kb";
import { parsePureUtcDate } from "@/lib/pregnancy";
import { bolehKb, MIN_UMUR_KB } from "@/lib/kelayakan";
import { editKbVisitQuery, DataSudahBerubahError } from "@/lib/queries/edit-kunjungan";
import type { EditVisitActionState } from "./types";

export async function editKbVisitAction(
  patientId: string,
  recordId: string,
  _prevState: EditVisitActionState,
  formData: FormData,
): Promise<EditVisitActionState> {
  const { user: bidanUser } = await requireBidan();

  const patient = await prisma.patient.findUnique({
    where: { id: patientId },
    select: { jenisKelamin: true, tanggalLahir: true, aktif: true },
  });

  if (!patient || !patient.aktif) {
    return { errors: ["Pasien nonaktif. Aktifkan kembali untuk mengubah kunjungan."] };
  }

  if (!bolehKb({ jenisKelamin: patient.jenisKelamin, tanggalLahir: patient.tanggalLahir })) {
    return { errors: [`Pasien tidak memenuhi syarat KB (hanya perempuan min. ${MIN_UMUR_KB} thn).`] };
  }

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
  const alasanKoreksi = (formData.get("alasanKoreksi") as string) || null;
  const terakhirDiperbarui = (formData.get("terakhirDiperbarui") as string) || null;

  try {
    await editKbVisitQuery({
      patientId,
      recordId,
      diubahOlehId: bidanUser.id,
      alasanKoreksi,
      terakhirDiperbarui,
      parsedData: parsed.data,
      kunjunganDate,
      tanggalKembaliDate,
      hphtTerakhirDate,
    });

    revalidatePath("/bidan");
    revalidatePath("/bidan/kunjungan");
    revalidatePath(`/bidan/pasien/${patientId}`);
    revalidatePath(`/bidan/pasien/${patientId}/kunjungan/${recordId}`);
  } catch (err) {
    if (err instanceof DataSudahBerubahError) {
      return { errors: [err.message] };
    }
    return { errors: [err instanceof Error ? err.message : "Gagal memperbarui kunjungan KB."] };
  }

  redirect(`/bidan/pasien/${patientId}/kunjungan/${recordId}`);
}

