"use server";

import { requireBidan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { obatFormSchema, type ObatFormValues } from "@/lib/validation/obat";
import {
  catatStokMasukSchema,
  koreksiStokSchema,
  type CatatStokMasukValues,
  type KoreksiStokValues,
} from "@/lib/validation/stok";
import { catatStokMasuk, koreksiStok } from "@/lib/queries/stok";
import { normalisasiNamaObat } from "@/lib/obat/nama";
import { petaGalatPrisma } from "@/lib/galat-prisma";

export interface CreateMedicineResult {
  success: boolean;
  error?: string;
  id?: string;
  conflict?: "AKTIF" | "NONAKTIF";
  conflictMedicine?: {
    id: string;
    nama: string;
    aktif: boolean;
  };
}

export async function createMedicineAction(data: ObatFormValues): Promise<CreateMedicineResult> {
  await requireBidan();

  const validated = obatFormSchema.safeParse(data);
  if (!validated.success) {
    return {
      success: false,
      error: validated.error.issues[0]?.message || "Data obat tidak valid",
    };
  }

  const { nama, satuan, batasMinimum, stokAwalJumlah, stokAwalKedaluwarsa } =
    validated.data;
  const namaNormal = normalisasiNamaObat(nama);

  // Cek keunikan nama case-insensitive dan spasi ternormalisasi
  const existing = await prisma.medicine.findFirst({
    where: {
      nama: {
        equals: namaNormal,
        mode: "insensitive",
      },
    },
    select: { id: true, nama: true, aktif: true },
  });

  if (existing) {
    if (!existing.aktif) {
      return {
        success: false,
        error: `Obat '${existing.nama}' pernah dibuat dan sedang nonaktif.`,
        conflict: "NONAKTIF",
        conflictMedicine: {
          id: existing.id,
          nama: existing.nama,
          aktif: false,
        },
      };
    }

    return {
      success: false,
      error: `Obat '${existing.nama}' sudah ada.`,
      conflict: "AKTIF",
      conflictMedicine: {
        id: existing.id,
        nama: existing.nama,
        aktif: true,
      },
    };
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const medicine = await tx.medicine.create({
        data: {
          nama: namaNormal,
          satuan: satuan.trim(),
          batasMinimum,
          stok: 0,
          aktif: true,
        },
      });

      if (stokAwalJumlah && stokAwalJumlah > 0) {
        await catatStokMasuk(
          {
            medicineId: medicine.id,
            jumlah: stokAwalJumlah,
            kedaluwarsa: stokAwalKedaluwarsa,
            alasan: "STOK_AWAL",
            catatan: "Stok awal saat obat ditambahkan",
          },
          tx,
        );
      }

      return medicine;
    });

    revalidatePath("/bidan/obat");
    revalidatePath("/bidan");

    return { success: true, id: result.id };
  } catch (error) {
    return {
      success: false,
      error: petaGalatPrisma(error, "Gagal menambahkan obat baru"),
    };
  }
}

export async function updateMedicineAction(id: string, data: ObatFormValues) {
  await requireBidan();

  const validated = obatFormSchema.safeParse(data);
  if (!validated.success) {
    return {
      success: false,
      error: validated.error.issues[0]?.message || "Data obat tidak valid",
    };
  }

  const { nama, satuan, batasMinimum } = validated.data;
  const namaNormal = normalisasiNamaObat(nama);

  // Cek keunikan nama case-insensitive untuk id lain
  const existing = await prisma.medicine.findFirst({
    where: {
      id: { not: id },
      nama: {
        equals: namaNormal,
        mode: "insensitive",
      },
    },
    select: { id: true, nama: true, aktif: true },
  });

  if (existing) {
    return {
      success: false,
      error: `Obat dengan nama "${existing.nama}" sudah digunakan oleh obat lain.`,
    };
  }

  try {
    await prisma.medicine.update({
      where: { id },
      data: {
        nama: namaNormal,
        satuan: satuan.trim(),
        batasMinimum,
      },
    });

    revalidatePath("/bidan/obat");
    revalidatePath(`/bidan/obat/${id}`);
    revalidatePath("/bidan");

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: petaGalatPrisma(error, "Gagal memperbarui data obat"),
    };
  }
}

export async function toggleMedicineActiveAction(id: string, aktif: boolean) {
  await requireBidan();

  try {
    await prisma.medicine.update({
      where: { id },
      data: { aktif },
    });

    revalidatePath("/bidan/obat");
    revalidatePath(`/bidan/obat/${id}`);
    revalidatePath("/bidan");

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: petaGalatPrisma(error, "Gagal mengubah status obat"),
    };
  }
}

export async function catatStokMasukAction(data: CatatStokMasukValues) {
  await requireBidan();

  const validated = catatStokMasukSchema.safeParse(data);
  if (!validated.success) {
    return {
      success: false,
      error: validated.error.issues[0]?.message || "Data stok masuk tidak valid",
    };
  }

  try {
    await catatStokMasuk(validated.data);
    revalidatePath("/bidan/obat");
    revalidatePath(`/bidan/obat/${validated.data.medicineId}`);
    revalidatePath("/bidan");
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Gagal mencatat stok masuk",
    };
  }
}

export async function koreksiStokAction(data: KoreksiStokValues) {
  await requireBidan();

  const validated = koreksiStokSchema.safeParse(data);
  if (!validated.success) {
    return {
      success: false,
      error: validated.error.issues[0]?.message || "Data koreksi stok tidak valid",
    };
  }

  try {
    const res = await koreksiStok(validated.data);
    revalidatePath("/bidan/obat");
    revalidatePath(`/bidan/obat/${res.batch.medicineId}`);
    revalidatePath("/bidan");
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Gagal melakukan koreksi stok",
    };
  }
}
