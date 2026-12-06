"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireBidan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generalVisitSchema } from "@/lib/validation/umum";
import { parsePureUtcDate } from "@/lib/pregnancy";
import { simpanObatDiberikan } from "@/lib/queries/obat-diberikan";
import { tandaiJanjiSelesaiOtomatis } from "@/lib/queries/booking";
import {
  deserialisasiDaftarObat,
  MEDICINES_FORM_KEY,
  petakanZodKeFieldErrors,
} from "@/lib/validation/obat-diberikan";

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
      errors: ["Pasien nonaktif. Aktifkan kembali untuk mencatat kunjungan."],
    };
  }

  // 3. Ekstraksi dan parsing FormData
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

  // 4. Validasi Zod di server
  const parsed = generalVisitSchema.safeParse(rawData);
  if (!parsed.success) {
    return {
      errors: parsed.error.flatten().formErrors,
      fieldErrors: petakanZodKeFieldErrors(parsed.error),
    };
  }

  const kunjunganDate = parsePureUtcDate(parsed.data.tanggalKunjungan);
  const validMedicines = parsed.data.medicines.filter((m) =>
    Boolean(m.namaObat?.trim()),
  );

  // 5. Simpan transaksi MedicalRecord + GeneralExamRecord + RecordMedicine + keluarkanStok
  let newRecordId: string;
  try {
    const { recordId, medsResult } = await prisma.$transaction(
      async (tx) => {
        const record = await tx.medicalRecord.create({
          data: {
            patientId,
            jenis: "UMUM",
            tanggal: kunjunganDate,
            keluhan: parsed.data.keluhan,
            tindakan: parsed.data.tindakan || null,
            catatan: null,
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
          },
          select: { id: true },
        });

        const medsResult = await simpanObatDiberikan(
          tx,
          record.id,
          validMedicines,
        );

        await tandaiJanjiSelesaiOtomatis(tx, patientId, kunjunganDate);

        return { recordId: record.id, medsResult };
      },
      {
        maxWait: 15000,
        timeout: 15000,
      },
    );

    newRecordId = recordId;

    // Revalidasi cache halaman obat, jadwal, dan pasien bila ada perubahan stok/janji
    revalidatePath("/bidan");
    revalidatePath("/bidan/jadwal");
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
      errors: [
        "Gagal menyimpan data rekam medis pemeriksaan umum. Silakan coba lagi.",
      ],
    };
  }

  // 6. Redirect ke halaman sukses kunjungan umum
  redirect(`/bidan/pasien/${patientId}/kunjungan/umum/sukses?recordId=${newRecordId}`);
}
