"use server";

import { revalidatePath } from "next/cache";
import { requireBidan } from "@/lib/auth";
import { ubahStatusBooking } from "@/lib/queries/booking";
import { petaGalatPrisma } from "@/lib/galat-prisma";

export interface BookingActionResult {
  success?: boolean;
  error?: string;
}

/**
 * Mengonfirmasi janji temu yang berstatus MENUNGGU.
 */
export async function konfirmasiBookingAction(
  id: string,
): Promise<BookingActionResult> {
  await requireBidan();
  try {
    await ubahStatusBooking(id, "DIKONFIRMASI", "BIDAN");
    revalidatePath("/bidan/jadwal");
    revalidatePath("/bidan");
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: petaGalatPrisma(error, "Gagal mengonfirmasi janji temu."),
    };
  }
}

/**
 * Menandai janji temu yang berstatus DIKONFIRMASI telah SELESAI.
 */
export async function selesaiBookingAction(
  id: string,
): Promise<BookingActionResult> {
  await requireBidan();
  try {
    await ubahStatusBooking(id, "SELESAI", "BIDAN");
    revalidatePath("/bidan/jadwal");
    revalidatePath("/bidan");
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: petaGalatPrisma(error, "Gagal menyelesaikan janji temu."),
    };
  }
}

/**
 * Menolak janji temu dengan menyertakan alasan penolakan.
 */
export async function tolakBookingAction(
  id: string,
  alasan: string,
): Promise<BookingActionResult> {
  await requireBidan();
  try {
    await ubahStatusBooking(id, "DITOLAK", "BIDAN", alasan);
    revalidatePath("/bidan/jadwal");
    revalidatePath("/bidan");
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: petaGalatPrisma(error, "Gagal menolak janji temu."),
    };
  }
}

/**
 * Membatalkan janji temu oleh bidan dengan menyertakan alasan pembatalan.
 */
export async function batalBookingAction(
  id: string,
  alasan: string,
): Promise<BookingActionResult> {
  await requireBidan();
  try {
    await ubahStatusBooking(id, "BATAL", "BIDAN", alasan);
    revalidatePath("/bidan/jadwal");
    revalidatePath("/bidan");
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: petaGalatPrisma(error, "Gagal membatalkan janji temu."),
    };
  }
}
