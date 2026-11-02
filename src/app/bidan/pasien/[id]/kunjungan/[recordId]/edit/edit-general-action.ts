"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireBidan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generalVisitSchema } from "@/lib/validation/umum";
import {
  deserialisasiDaftarObat,
  MEDICINES_FORM_KEY,
  petakanZodKeFieldErrors,
} from "@/lib/validation/obat-diberikan";
import { parsePureUtcDate } from "@/lib/pregnancy";
import { editGeneralVisitQuery, DataSudahBerubahError } from "@/lib/queries/edit-kunjungan";
import type { EditVisitActionState } from "./types";

export async function editGeneralVisitAction(
  patientId: string,
  recordId: string,
  _prevState: EditVisitActionState,
  formData: FormData,
): Promise<EditVisitActionState> {
  const { user: bidanUser } = await requireBidan();

  const patient = await prisma.patient.findUnique({
    where: { id: patientId },
    select: { aktif: true },
  });

  if (!patient || !patient.aktif) {
    return { errors: ["Pasien nonaktif. Aktifkan kembali untuk mengubah kunjungan."] };
  }

  const rawData: Record<string, unknown> = {
    tanggalKunjungan: formData.get("tanggalKunjungan"),
    keluhan: formData.get("keluhan") || undefined,
    sistolik: formData.get("sistolik") || undefined,
    diastolik: formData.get("diastolik") || undefined,
    suhuC: formData.get("suhuC") || undefined,
    nadi: formData.get("nadi") || undefined,
    napas: formData.get("napas") || undefined,
    beratBadanKg: formData.get("beratBadanKg") || undefined,
    diagnosis: formData.get("diagnosis") || undefined,
    tindakan: formData.get("tindakan") || undefined,
    medicines: deserialisasiDaftarObat(formData.get(MEDICINES_FORM_KEY)),
  };

  const parsed = generalVisitSchema.safeParse(rawData);
  if (!parsed.success) {
    return {
      errors: parsed.error.flatten().formErrors,
      fieldErrors: petakanZodKeFieldErrors(parsed.error),
    };
  }

  const kunjunganDate = parsePureUtcDate(parsed.data.tanggalKunjungan);
  const validMedicines = parsed.data.medicines.filter((m) => Boolean(m.namaObat?.trim()));
  const alasanKoreksi = (formData.get("alasanKoreksi") as string) || null;
  const terakhirDiperbarui = (formData.get("terakhirDiperbarui") as string) || null;

  try {
    const res = await editGeneralVisitQuery({
      patientId,
      recordId,
      diubahOlehId: bidanUser.id,
      alasanKoreksi,
      terakhirDiperbarui,
      parsedData: parsed.data,
      kunjunganDate,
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
    return { errors: [err instanceof Error ? err.message : "Gagal memperbarui pemeriksaan umum."] };
  }

  redirect(`/bidan/pasien/${patientId}/kunjungan/${recordId}`);
}

