"use server";

import { redirect } from "next/navigation";
import { requireBidan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generalVisitSchema } from "@/lib/validation/umum";
import { parsePureUtcDate } from "@/lib/pregnancy";

export interface GeneralActionState {
  errors?: string[];
  fieldErrors?: Record<string, string[]>;
}

export async function createGeneralVisitAction(
  patientId: string,
  _prevState: GeneralActionState,
  formData: FormData,
): Promise<GeneralActionState> {
  // 1. Keamanan: wajib peran BIDAN di baris pertama
  await requireBidan();

  // 2. Pastikan pasien valid dan aktif di server
  const patient = await prisma.patient.findUnique({
    where: { id: patientId },
    select: {
      id: true,
      aktif: true,
    },
  });

  if (!patient || !patient.aktif) {
    return {
      errors: ["Data pasien tidak ditemukan atau telah dinonaktifkan."],
    };
  }

  // 3. Ekstraksi dan parsing FormData
  let rawMedicines: unknown = [];
  const medicinesJson = formData.get("medicinesJson");
  if (typeof medicinesJson === "string" && medicinesJson.trim()) {
    try {
      rawMedicines = JSON.parse(medicinesJson);
    } catch {
      rawMedicines = [];
    }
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
    medicines: rawMedicines,
    catatan: formData.get("catatan") || undefined,
  };

  // 4. Validasi Zod di server
  const parsed = generalVisitSchema.safeParse(rawData);
  if (!parsed.success) {
    const flat = parsed.error.flatten();
    return {
      errors: flat.formErrors,
      fieldErrors: flat.fieldErrors as Record<string, string[]>,
    };
  }

  const kunjunganDate = parsePureUtcDate(parsed.data.tanggalKunjungan);
  const validMedicines = parsed.data.medicines.filter((m) => Boolean(m.namaObat?.trim()));

  // 5. Simpan transaksi MedicalRecord + GeneralExamRecord + RecordMedicine[]
  try {
    await prisma.$transaction(async (tx) => {
      await tx.medicalRecord.create({
        data: {
          patientId,
          jenis: "UMUM",
          tanggal: kunjunganDate,
          keluhan: parsed.data.keluhan,
          tindakan: parsed.data.tindakan || null,
          catatan: parsed.data.catatan || null,
          umum: {
            create: {
              sistolik: parsed.data.sistolik
                ? parseInt(String(parsed.data.sistolik), 10)
                : null,
              diastolik: parsed.data.diastolik
                ? parseInt(String(parsed.data.diastolik), 10)
                : null,
              suhuC: parsed.data.suhuC
                ? parseFloat(String(parsed.data.suhuC).replace(",", "."))
                : null,
              nadi: parsed.data.nadi
                ? parseInt(String(parsed.data.nadi), 10)
                : null,
              napas: parsed.data.napas
                ? parseInt(String(parsed.data.napas), 10)
                : null,
              beratBadanKg: parsed.data.beratBadanKg
                ? parseFloat(String(parsed.data.beratBadanKg).replace(",", "."))
                : null,
              diagnosis: parsed.data.diagnosis || null,
            },
          },
          obat: {
            create: validMedicines.map((m) => ({
              namaObat: m.namaObat.trim(),
              jumlah: m.jumlah?.trim() || null,
              aturanPakai: m.aturanPakai?.trim() || null,
            })),
          },
        },
        select: { id: true },
      });
    });
  } catch {
    return {
      errors: ["Gagal menyimpan data rekam medis pemeriksaan umum. Silakan coba lagi."],
    };
  }

  // 6. Redirect ke halaman detail pasien setelah berhasil
  redirect(`/bidan/pasien/${patientId}`);
}
