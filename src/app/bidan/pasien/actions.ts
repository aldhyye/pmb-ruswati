"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireBidan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { patientSchema } from "@/lib/validation/patient";
import { petaGalatPrisma } from "@/lib/galat-prisma";

export interface DuplicatePatientInfo {
  id: string;
  rmSeq: number;
  nama: string;
  aktif?: boolean;
}

export interface PatientActionState {
  success?: boolean;
  errors?: string[];
  fieldErrors?: Record<string, string[]>;
  duplicateWarning?: DuplicatePatientInfo;
}

/**
 * Server Action: Tambah Pasien Baru
 * Baris pertama memanggil requireBidan() untuk keamanan server-side.
 */
export async function tambahPasienAction(
  _prevState: PatientActionState,
  formData: FormData,
): Promise<PatientActionState> {
  // 1. Keamanan: wajib peran BIDAN
  await requireBidan();

  const rawData: Record<string, unknown> = {
    nama: formData.get("nama"),
    tanggalLahir: formData.get("tanggalLahir"),
    jenisKelamin: formData.get("jenisKelamin"),
    alamat: formData.get("alamat"),
    telepon: formData.get("telepon") || undefined,
    namaOrangTua: formData.get("namaOrangTua") || undefined,
    konfirmasiDuplikat: formData.get("konfirmasiDuplikat") === "true",
  };

  // 2. Validasi dengan Zod
  const parsed = patientSchema.safeParse(rawData);
  if (!parsed.success) {
    const flat = parsed.error.flatten();
    return {
      errors: flat.formErrors,
      fieldErrors: flat.fieldErrors,
    };
  }

  const { nama, tanggalLahir, jenisKelamin, alamat, telepon, namaOrangTua, konfirmasiDuplikat } = parsed.data;
  const birthDate = new Date(tanggalLahir);

  // 3. Deteksi duplikat sederhana: nama dan tanggal lahir sama
  if (!konfirmasiDuplikat) {
    const duplicate = await prisma.patient.findFirst({
      where: {
        nama: { equals: nama, mode: "insensitive" },
        tanggalLahir: birthDate,
      },
      select: {
        id: true,
        rmSeq: true,
        nama: true,
        aktif: true,
      },
    });

    if (duplicate) {
      return {
        duplicateWarning: {
          id: duplicate.id,
          rmSeq: duplicate.rmSeq,
          nama: duplicate.nama,
          aktif: duplicate.aktif,
        },
      };
    }
  }

  // 4. Buat record pasien baru di database
  let newPatientId: string;
  let newPatientNama: string;
  try {
    const newPatient = await prisma.patient.create({
      data: {
        nama,
        tanggalLahir: birthDate,
        jenisKelamin,
        alamat,
        telepon: telepon || null,
        namaOrangTua: namaOrangTua ? namaOrangTua.trim() : null,
        aktif: true,
      },
      select: {
        id: true,
        nama: true,
      },
    });
    newPatientId = newPatient.id;
    newPatientNama = newPatient.nama;
  } catch (err) {
    return {
      errors: [petaGalatPrisma(err, "Gagal menyimpan data pasien baru. Silakan coba lagi.")],
    };
  }

  // 5. Redirect ke halaman detail pasien dengan parameter toast
  const toastMsg = encodeURIComponent(`Pasien ${newPatientNama} ditambahkan`);
  redirect(`/bidan/pasien/${newPatientId}?toast=${toastMsg}`);
}

/**
 * Server Action: Ubah Data Pasien
 */
export async function ubahPasienAction(
  id: string,
  _prevState: PatientActionState,
  formData: FormData,
): Promise<PatientActionState> {
  // 1. Keamanan: wajib peran BIDAN
  await requireBidan();

  const rawData: Record<string, unknown> = {
    nama: formData.get("nama"),
    tanggalLahir: formData.get("tanggalLahir"),
    jenisKelamin: formData.get("jenisKelamin"),
    alamat: formData.get("alamat"),
    telepon: formData.get("telepon") || undefined,
    namaOrangTua: formData.get("namaOrangTua") || undefined,
    konfirmasiDuplikat: formData.get("konfirmasiDuplikat") === "true",
  };

  // 2. Validasi dengan Zod
  const parsed = patientSchema.safeParse(rawData);
  if (!parsed.success) {
    const flat = parsed.error.flatten();
    return {
      errors: flat.formErrors,
      fieldErrors: flat.fieldErrors,
    };
  }

  const { nama, tanggalLahir, jenisKelamin, alamat, telepon, namaOrangTua, konfirmasiDuplikat } = parsed.data;
  const birthDate = new Date(tanggalLahir);

  // 3. Deteksi duplikat nama & tanggal lahir dengan pasien lain
  if (!konfirmasiDuplikat) {
    const duplicate = await prisma.patient.findFirst({
      where: {
        id: { not: id },
        nama: { equals: nama, mode: "insensitive" },
        tanggalLahir: birthDate,
      },
      select: {
        id: true,
        rmSeq: true,
        nama: true,
        aktif: true,
      },
    });

    if (duplicate) {
      return {
        duplicateWarning: {
          id: duplicate.id,
          rmSeq: duplicate.rmSeq,
          nama: duplicate.nama,
          aktif: duplicate.aktif,
        },
      };
    }
  }

  // 4. Update pasien di database
  try {
    await prisma.patient.update({
      where: { id },
      data: {
        nama,
        tanggalLahir: birthDate,
        jenisKelamin,
        alamat,
        telepon: telepon || null,
        namaOrangTua: namaOrangTua ? namaOrangTua.trim() : null,
      },
    });
  } catch (err) {
    return {
      errors: [petaGalatPrisma(err, "Gagal memperbarui data pasien. Silakan coba lagi.")],
    };
  }

  // 5. Redirect ke halaman detail pasien dengan parameter toast
  const toastMsg = encodeURIComponent(`Data pasien ${nama} berhasil diperbarui`);
  redirect(`/bidan/pasien/${id}?toast=${toastMsg}`);
}

/**
 * Server Action: Nonaktifkan Pasien (Hapus Lunak)
 * DILARANG menghapus permanen rekam medis; hanya mengubah aktif = false.
 */
export async function nonaktifkanPasienAction(id: string): Promise<void> {
  // 1. Keamanan: wajib peran BIDAN
  await requireBidan();

  await prisma.patient.update({
    where: { id },
    data: { aktif: false },
  });

  revalidatePath("/bidan/pasien");
  revalidatePath(`/bidan/pasien/${id}`);

  const toastMsg = encodeURIComponent("Pasien berhasil dinonaktifkan");
  redirect(`/bidan/pasien/${id}?toast=${toastMsg}`);
}

/**
 * Server Action: Aktifkan Kembali Pasien
 * Wajib peran BIDAN, set aktif = true.
 */
export async function aktifkanPasienAction(id: string): Promise<void> {
  // 1. Keamanan: wajib peran BIDAN
  await requireBidan();

  await prisma.patient.update({
    where: { id },
    data: { aktif: true },
  });

  revalidatePath("/bidan/pasien");
  revalidatePath(`/bidan/pasien/${id}`);

  const toastMsg = encodeURIComponent("Pasien berhasil diaktifkan kembali");
  redirect(`/bidan/pasien/${id}?toast=${toastMsg}`);
}

