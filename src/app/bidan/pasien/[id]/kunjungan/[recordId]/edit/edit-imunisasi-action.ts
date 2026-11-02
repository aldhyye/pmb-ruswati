"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireBidan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { immunizationVisitSchema } from "@/lib/validation/imunisasi";
import { parsePureUtcDate } from "@/lib/pregnancy";
import { bolehImunisasi } from "@/lib/kelayakan";
import { editImmunizationVisitQuery, DataSudahBerubahError } from "@/lib/queries/edit-kunjungan";
import type { EditVisitActionState } from "./types";

export async function editImmunizationVisitAction(
  patientId: string,
  recordId: string,
  _prevState: EditVisitActionState,
  formData: FormData,
): Promise<EditVisitActionState> {
  const { user: bidanUser } = await requireBidan();

  const patient = await prisma.patient.findUnique({
    where: { id: patientId },
    select: { tanggalLahir: true, aktif: true },
  });

  if (!patient || !patient.aktif) {
    return { errors: ["Pasien nonaktif. Aktifkan kembali untuk mengubah kunjungan."] };
  }

  if (!bolehImunisasi({ tanggalLahir: patient.tanggalLahir })) {
    return { errors: ["Modul imunisasi tersedia untuk anak sampai usia 18 bulan."] };
  }

  let rawDoses: unknown = [];
  const dosesJson = formData.get("dosesJson");
  if (typeof dosesJson === "string" && dosesJson.trim()) {
    try {
      rawDoses = JSON.parse(dosesJson);
    } catch {
      rawDoses = [];
    }
  }

  const rawData: Record<string, unknown> = {
    tanggalKunjungan: formData.get("tanggalKunjungan"),
    tanggalLahirPasien: patient.tanggalLahir.toISOString().split("T")[0],
    doses: rawDoses,
    beratBadanKg: formData.get("beratBadanKg") || undefined,
    tinggiBadanCm: formData.get("tinggiBadanCm") || undefined,
    lingkarKepalaCm: formData.get("lingkarKepalaCm") || undefined,
    tanggalBerikutnya: formData.get("tanggalBerikutnya") || undefined,
    keluhan: formData.get("keluhan") || undefined,
    catatan: formData.get("catatan") || undefined,
  };

  const parsed = immunizationVisitSchema.safeParse(rawData);
  if (!parsed.success) {
    const flat = parsed.error.flatten();
    return {
      errors: flat.formErrors,
      fieldErrors: flat.fieldErrors as Record<string, string[]>,
    };
  }

  const validDoses = parsed.data.doses
    .map((d) => {
      const resolvedName =
        d.jenisVaksin === "Lainnya"
          ? d.namaVaksinLainnya?.trim() || "Lainnya"
          : d.jenisVaksin.trim();
      return {
        jenisVaksin: resolvedName,
        dosisKe: d.dosisKe ? parseInt(String(d.dosisKe), 10) : null,
      };
    })
    .filter((d) => Boolean(d.jenisVaksin));

  const kunjunganDate = parsePureUtcDate(parsed.data.tanggalKunjungan);
  const tanggalBerikutnyaDate = parsed.data.tanggalBerikutnya
    ? parsePureUtcDate(parsed.data.tanggalBerikutnya)
    : null;
  const alasanKoreksi = (formData.get("alasanKoreksi") as string) || null;
  const terakhirDiperbarui = (formData.get("terakhirDiperbarui") as string) || null;

  try {
    await editImmunizationVisitQuery({
      patientId,
      recordId,
      diubahOlehId: bidanUser.id,
      alasanKoreksi,
      terakhirDiperbarui,
      parsedData: parsed.data,
      kunjunganDate,
      tanggalBerikutnyaDate,
      validDoses,
    });

    revalidatePath("/bidan");
    revalidatePath("/bidan/kunjungan");
    revalidatePath(`/bidan/pasien/${patientId}`);
    revalidatePath(`/bidan/pasien/${patientId}/kunjungan/${recordId}`);
  } catch (err) {
    if (err instanceof DataSudahBerubahError) {
      return { errors: [err.message] };
    }
    return { errors: [err instanceof Error ? err.message : "Gagal memperbarui kunjungan imunisasi."] };
  }

  redirect(`/bidan/pasien/${patientId}/kunjungan/${recordId}`);
}

