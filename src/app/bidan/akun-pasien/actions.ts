"use server";

import { revalidatePath } from "next/cache";
import { requireBidan } from "@/lib/auth";
import {
  tautkanAkunKePasien,
  lepasTautanAkunPasien,
  hapusAkunLoginPasien,
  hapusAkunBelumTertaut,
  KATA_KONFIRMASI_HAPUS_AKUN,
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
  if (!patientId || typeof patientId !== "string") {
    return { success: false, error: "ID pasien tidak valid." };
  }
  try {
    await lepasTautanAkunPasien(patientId.trim());
    revalidatePath("/bidan/pasien");
    revalidatePath(`/bidan/pasien/${patientId.trim()}`);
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

export async function hapusAkunPasienAction(payload: {
  patientId: string;
  konfirmasi: string;
}): Promise<TautanActionResult> {
  const { user: bidanUser } = await requireBidan();

  const patientId =
    typeof payload?.patientId === "string" ? payload.patientId.trim() : "";
  const konfirmasi =
    typeof payload?.konfirmasi === "string" ? payload.konfirmasi.trim() : "";

  if (!patientId) {
    return { success: false, error: "ID pasien wajib diisi." };
  }

  if (konfirmasi !== KATA_KONFIRMASI_HAPUS_AKUN) {
    return {
      success: false,
      error: `Ketik ${KATA_KONFIRMASI_HAPUS_AKUN} dengan benar untuk mengonfirmasi penghapusan akun.`,
    };
  }

  try {
    await hapusAkunLoginPasien(patientId, bidanUser.id);
    revalidatePath("/bidan/pasien");
    revalidatePath(`/bidan/pasien/${patientId}`);
    revalidatePath("/bidan/akun-pasien");
    revalidatePath("/bidan");
    return { success: true };
  } catch (err) {
    const errCode = (err as { code?: string })?.code ?? "ACTION_ERROR";
    const errMsg =
      err instanceof Error ? err.message : "Terjadi kesalahan sistem";
    console.error(
      `[ACTION_HAPUS_AKUN_PASIEN] Gagal: code=${errCode} message=${errMsg}`,
    );
    return {
      success: false,
      error: petaGalatPrisma(err, "Gagal menghapus akun login pasien."),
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

export async function hapusAkunBelumTertautAction(
  profileId: string,
): Promise<{ success: boolean; message?: string; error?: string }> {
  const { user: bidanUser } = await requireBidan();

  const targetId = typeof profileId === "string" ? profileId.trim() : "";
  if (!targetId) {
    return { success: false, error: "ID akun wajib diisi." };
  }

  if (targetId === bidanUser.id) {
    return { success: false, error: "Bidan tidak dapat menghapus akunnya sendiri." };
  }

  try {
    const res = await hapusAkunBelumTertaut(targetId, bidanUser.id);
    revalidatePath("/bidan/akun-pasien");
    revalidatePath("/bidan/pasien");
    revalidatePath("/bidan");
    return {
      success: true,
      message: `Akun ${res.emailDihapus} berhasil dihapus.`,
    };
  } catch (err) {
    const errCode = (err as { code?: string })?.code ?? "ACTION_ERROR";
    const errMsg =
      err instanceof Error ? err.message : "Terjadi kesalahan sistem";
    console.error(
      `[ACTION_HAPUS_AKUN_BELUM_TERTAUT] Gagal: code=${errCode} message=${errMsg}`,
    );
    return {
      success: false,
      error: petaGalatPrisma(err, "Gagal menghapus akun belum tertaut."),
    };
  }
}
