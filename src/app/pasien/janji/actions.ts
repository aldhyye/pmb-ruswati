"use server";

import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requirePasienTertaut } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { JenisKunjungan } from "@/generated/prisma/client";
import { buatBooking, ubahStatusBooking } from "@/lib/queries/booking";

export interface BookingActionState {
  success?: boolean;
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

  const jenis = formData.get("jenis") as JenisKunjungan;
  const tanggal = formData.get("tanggal") as string;
  const keluhan = (formData.get("keluhan") as string) || undefined;

  if (!jenis) {
    return {
      errors: ["Silakan pilih jenis pelayanan."],
    };
  }

  if (!tanggal) {
    return {
      errors: ["Silakan pilih tanggal kunjungan."],
    };
  }

  try {
    await buatBooking(patient.id, jenis, tanggal, keluhan);
    revalidatePath("/pasien/janji");
    revalidatePath("/pasien");
    return {
      success: true,
      message: "Permintaan terkirim. Menunggu konfirmasi bidan.",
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
