"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireBidan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { immunizationVisitSchema } from "@/lib/validation/imunisasi";
import { bolehImunisasi } from "@/lib/kelayakan";
import { parsePureUtcDate } from "@/lib/pregnancy";
import { tandaiJanjiSelesaiOtomatis } from "@/lib/queries/booking";

export interface ImunisasiActionState {
  errors?: string[];
  fieldErrors?: Record<string, string[]>;
}

export async function createImmunizationVisitAction(
  patientId: string,
  _prevState: ImunisasiActionState,
  formData: FormData,
): Promise<ImunisasiActionState> {
  // 1. Keamanan: wajib peran BIDAN di baris pertama
  await requireBidan();

  // 2. Pastikan pasien valid, aktif, dan memenuhi syarat Imunisasi di server
  const patient = await prisma.patient.findUnique({
    where: { id: patientId },
    select: {
      id: true,
      tanggalLahir: true,
      aktif: true,
    },
  });

  if (!patient || !patient.aktif) {
    return {
      errors: ["Pasien nonaktif. Aktifkan kembali untuk mencatat kunjungan."],
    };
  }

  if (!bolehImunisasi({ tanggalLahir: patient.tanggalLahir })) {
    return {
      errors: [
        "Modul imunisasi tersedia untuk anak sampai usia 18 bulan. Gunakan Pemeriksaan umum untuk kunjungan lain.",
      ],
    };
  }

  // 3. Ekstraksi dan parsing FormData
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

  // 4. Validasi Zod di server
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

  // 5. Simpan transaksi MedicalRecord + ImmunizationRecord + VaccineDose[]
  try {
    await prisma.$transaction(async (tx) => {
      await tx.medicalRecord.create({
        data: {
          patientId,
          jenis: "IMUNISASI",
          tanggal: kunjunganDate,
          keluhan: parsed.data.keluhan || null,
          catatan: parsed.data.catatan || null,
          imunisasi: {
            create: {
              beratBadanKg: parsed.data.beratBadanKg
                ? parseFloat(String(parsed.data.beratBadanKg).replace(",", "."))
                : null,
              tinggiBadanCm: parsed.data.tinggiBadanCm
                ? parseFloat(String(parsed.data.tinggiBadanCm).replace(",", "."))
                : null,
              lingkarKepalaCm: parsed.data.lingkarKepalaCm
                ? parseFloat(String(parsed.data.lingkarKepalaCm).replace(",", "."))
                : null,
              tanggalBerikutnya: tanggalBerikutnyaDate,
              doses: {
                create: validDoses.map((d) => ({
                  jenisVaksin: d.jenisVaksin,
                  dosisKe: d.dosisKe,
                })),
              },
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
      errors: ["Gagal menyimpan data rekam medis imunisasi. Silakan coba lagi."],
    };
  }

  // 6. Redirect ke halaman detail pasien setelah berhasil
  redirect(`/bidan/pasien/${patientId}`);
}
