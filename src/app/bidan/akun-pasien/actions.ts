"use server";

import { revalidatePath } from "next/cache";
import { requireBidan } from "@/lib/auth";
import {
  tautkanAkunKePasien,
  lepasTautanAkunPasien,
  cariAkunBelumTertaut,
  cariPasienBelumTertaut,
  getPasienTertautAkun,
  type AkunBelumTertautItem,
  type PasienTautkanItem,
  type PasienTertautItem,
} from "@/lib/queries/akun-pasien";
import { petaGalatPrisma } from "@/lib/galat-prisma";

export interface TautanActionResult {
  success: boolean;
  error?: string;
}

export async function tautkanAkunAction(payload: {
  patientId: string;
  profileId: string;
}): Promise<TautanActionResult> {
  await requireBidan();
  try {
    await tautkanAkunKePasien(payload.patientId, payload.profileId);
    revalidatePath("/bidan/pasien");
    revalidatePath(`/bidan/pasien/${payload.patientId}`);
    revalidatePath("/bidan/akun-pasien");
    revalidatePath("/bidan");
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: petaGalatPrisma(err, "Gagal menautkan akun ke pasien."),
    };
  }
}

export async function lepasTautanAkunAction(
  patientId: string,
): Promise<TautanActionResult> {
  await requireBidan();
  try {
    await lepasTautanAkunPasien(patientId);
    revalidatePath("/bidan/pasien");
    revalidatePath(`/bidan/pasien/${patientId}`);
    revalidatePath("/bidan/akun-pasien");
    revalidatePath("/bidan");
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: petaGalatPrisma(err, "Gagal melepaskan tautan akun pasien."),
    };
  }
}

export async function cariAkunBelumTertautAction(
  query: string,
): Promise<{ success: boolean; data: AkunBelumTertautItem[]; error?: string }> {
  await requireBidan();
  try {
    const data = await cariAkunBelumTertaut(query);
    return { success: true, data };
  } catch (err) {
    return {
      success: false,
      data: [],
      error: petaGalatPrisma(err, "Gagal mencari akun."),
    };
  }
}

export async function cariPasienBelumTertautAction(
  query: string,
): Promise<{ success: boolean; data: PasienTautkanItem[]; error?: string }> {
  await requireBidan();
  try {
    const data = await cariPasienBelumTertaut(query);
    return { success: true, data };
  } catch (err) {
    return {
      success: false,
      data: [],
      error: petaGalatPrisma(err, "Gagal mencari pasien."),
    };
  }
}

export async function getPasienTertautAction(
  profileId: string,
): Promise<{ success: boolean; data: PasienTertautItem[]; error?: string }> {
  await requireBidan();
  try {
    const data = await getPasienTertautAkun(profileId);
    return { success: true, data };
  } catch (err) {
    return {
      success: false,
      data: [],
      error: petaGalatPrisma(err, "Gagal mengambil daftar pasien tertaut."),
    };
  }
}
