"use server";

import { revalidatePath } from "next/cache";
import { requireBidan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  clinicSettingSchema,
  clinicClosureSchema,
} from "@/lib/validation/pengaturan";
import { parsePureUtcDate } from "@/lib/pregnancy";
import {
  cekJanjiTerdampakKuota,
  cekJanjiPadaTanggal,
} from "@/lib/queries/pengaturan";
import { petaGalatPrisma } from "@/lib/galat-prisma";

export interface ActionResult {
  success?: boolean;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  peringatan?: string;
}

/**
 * Menyimpan pengaturan kuota dan hari buka klinik.
 */
export async function simpanPengaturanAction(
  _prevState: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  await requireBidan();

  const hariBukaRaw = formData.getAll("hariBuka");
  const rawData = {
    kuotaHarian: formData.get("kuotaHarian"),
    hariBuka: hariBukaRaw,
    maksHariBooking: formData.get("maksHariBooking"),
    noWhatsapp: formData.get("noWhatsapp"),
    alamatPraktik: formData.get("alamatPraktik"),
  };

  const parsed = clinicSettingSchema.safeParse(rawData);
  if (!parsed.success) {
    return {
      success: false,
      error: "Terdapat kesalahan pada isian pengaturan klinik.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const { kuotaHarian, hariBuka, maksHariBooking, noWhatsapp, alamatPraktik } = parsed.data;

    // Periksa apakah ada tanggal mendatang yang janji aktifnya melebihi kuota baru
    const tanggalTerdampak = await cekJanjiTerdampakKuota(kuotaHarian);

    await prisma.clinicSetting.upsert({
      where: { id: 1 },
      create: {
        id: 1,
        kuotaHarian,
        hariBuka,
        maksHariBooking,
        noWhatsapp,
        alamatPraktik,
      },
      update: {
        kuotaHarian,
        hariBuka,
        maksHariBooking,
        noWhatsapp,
        alamatPraktik,
      },
    });

    revalidatePath("/bidan/pengaturan");
    revalidatePath("/bidan/jadwal");

    let peringatan: string | undefined;
    if (tanggalTerdampak > 0) {
      peringatan = `Kuota berhasil diperbarui. Catatan: Terdapat ${tanggalTerdampak} tanggal mendatang dengan jumlah janji temu aktif yang melebihi kuota baru ini. Janji yang sudah terdaftar tetap berlaku.`;
    }

    return {
      success: true,
      peringatan,
    };
  } catch (error) {
    return {
      success: false,
      error: petaGalatPrisma(error, "Gagal menyimpan pengaturan klinik."),
    };
  }
}

/**
 * Memeriksa jumlah janji temu yang sudah terdaftar pada tanggal yang akan ditutup.
 */
export async function cekJanjiTanggalTutupAction(
  tanggalStr: string,
): Promise<{ jumlahJanji: number }> {
  await requireBidan();
  try {
    const count = await cekJanjiPadaTanggal(tanggalStr);
    return { jumlahJanji: count };
  } catch {
    return { jumlahJanji: 0 };
  }
}

/**
 * Menambahkan tanggal tutup baru.
 */
export async function tambahTanggalTutupAction(
  _prevState: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  await requireBidan();

  const rawData = {
    tanggal: formData.get("tanggal"),
    alasan: formData.get("alasan") || undefined,
  };

  const parsed = clinicClosureSchema.safeParse(rawData);
  if (!parsed.success) {
    return {
      success: false,
      error: "Terdapat kesalahan pada input tanggal tutup.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const dTanggal = parsePureUtcDate(parsed.data.tanggal);

    await prisma.clinicClosure.create({
      data: {
        tanggal: dTanggal,
        alasan: parsed.data.alasan || null,
      },
    });

    revalidatePath("/bidan/pengaturan");
    revalidatePath("/bidan/jadwal");

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: petaGalatPrisma(error, "Gagal menambahkan tanggal tutup klinik."),
    };
  }
}

/**
 * Menghapus tanggal penutupan klinik.
 */
export async function hapusTanggalTutupAction(
  closureId: string,
): Promise<ActionResult> {
  await requireBidan();

  try {
    await prisma.clinicClosure.delete({
      where: { id: closureId },
    });

    revalidatePath("/bidan/pengaturan");
    revalidatePath("/bidan/jadwal");

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: petaGalatPrisma(error, "Gagal menghapus tanggal tutup klinik."),
    };
  }
}
