"use server";

import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requirePasienTertaut } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { JenisKunjungan } from "@/generated/prisma/client";
import { buatBooking, ubahStatusBooking } from "@/lib/queries/booking";
import { PESAN_DAFTAR_TUNGGU } from "@/lib/booking/aturan";
import { bookingJanjiSchema } from "@/lib/validation/janji";

export interface BookingActionState {
  success?: boolean;
  daftarTunggu?: boolean;
  message?: string;
  errors?: string[];
}

/**
 * Server Action: Buat booking janji temu baru oleh pasien.
 * patientId diturunkan langsung dari akun yang login lewat requirePasienTertaut().
 */
export async function buatJanjiPasienAction(
  _prevState: BookingActionState,
  formData: FormData,
): Promise<BookingActionState> {
  const { patient } = await requirePasienTertaut();

  const parsed = bookingJanjiSchema.safeParse({
    jenis: formData.get("jenis"),
    tanggal: formData.get("tanggal"),
    keluhan: formData.get("keluhan") || undefined,
  });

  if (!parsed.success) {
    return {
      errors: parsed.error.issues.map((i) => i.message),
    };
  }

  try {
    const hasil = await buatBooking(
      patient.id,
      parsed.data.jenis as JenisKunjungan,
      parsed.data.tanggal,
      parsed.data.keluhan,
    );
    revalidatePath("/pasien/janji");
    revalidatePath("/pasien");
    return {
      success: true,
      daftarTunggu: hasil.daftarTunggu,
      message: hasil.daftarTunggu
        ? PESAN_DAFTAR_TUNGGU
        : "Permintaan terkirim. Menunggu konfirmasi bidan.",
    };
  } catch (err: unknown) {
    const errorMsg =
      err instanceof Error ? err.message : "Gagal membuat janji temu.";
    return {
      errors: [errorMsg],
    };
  }
}

/**
 * Server Action: Batalkan janji temu oleh pasien.
 * Hanya untuk status MENUNGGU atau DIKONFIRMASI dengan tanggal > hari ini.
 * Menolak manipulasi ID pasien lain dengan notFound() (404).
 */
export async function batalkanJanjiPasienAction(formData: FormData) {
  const { patient } = await requirePasienTertaut();
  const appointmentId = formData.get("appointmentId") as string;

  if (!appointmentId) {
    notFound();
  }

  // PRINSIP KEAMANAN IDOR: Pastikan janji temu adalah milik pasien yang sedang login
  const appt = await prisma.appointment.findUnique({
    where: { id: appointmentId },
  });

  if (!appt || appt.patientId !== patient.id) {
    notFound();
  }

  try {
    await ubahStatusBooking(appointmentId, "BATAL", "PASIEN");
  } catch (err: unknown) {
    const errorMsg =
      err instanceof Error ? err.message : "Gagal membatalkan janji temu.";
    throw new Error(errorMsg);
  }

  revalidatePath("/pasien/janji");
  revalidatePath("/pasien");
}
