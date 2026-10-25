"use server";

import { redirect } from "next/navigation";
import { requireBidan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ancVisitSchema } from "@/lib/validation/anc";
import { pregnancyHistorySchema } from "@/lib/validation/riwayat-kehamilan";
import {
  hitungHplNaegele,
  hitungUsiaKehamilan,
  parsePureUtcDate,
} from "@/lib/pregnancy";
import { bolehAnc, MIN_UMUR_ANC } from "@/lib/kelayakan";
import type {
  HasilKehamilan,
  CaraPersalinan,
  PenolongPersalinan,
} from "@/lib/pregnancy-history-utils";

export interface AncActionState {
  errors?: string[];
  fieldErrors?: Record<string, string[]>;
}

interface DraftHistoryToSave {
  tahun: number;
  hasil: HasilKehamilan;
  usiaKehamilanMinggu: number | null;
  kembar: boolean;
  beratLahirGram: number | null;
  caraPersalinan: CaraPersalinan | null;
  penolong: PenolongPersalinan | null;
  masalah: string | null;
}

export async function createAncVisitAction(
  patientId: string,
  _prevState: AncActionState,
  formData: FormData,
): Promise<AncActionState> {
  // 1. Keamanan: wajib peran BIDAN
  await requireBidan();

  const rawData: Record<string, unknown> = {
    tanggalKunjungan: formData.get("tanggalKunjungan"),
    sistolik: formData.get("sistolik"),
    diastolik: formData.get("diastolik"),
    beratBadanKg: formData.get("beratBadanKg"),
    tinggiBadanCm: formData.get("tinggiBadanCm"),
    lilaCm: formData.get("lilaCm") || undefined,
    statusTd: formData.get("statusTd") || undefined,
    tinggiFundusCm: formData.get("tinggiFundusCm") || undefined,
    djj: formData.get("djj") || undefined,
    keluhan: formData.get("keluhan") || undefined,
    hpht: formData.get("hpht"),
    tindakan: formData.get("tindakan") || undefined,
    catatan: formData.get("catatan") || undefined,
  };

  // 2. Validasi dengan Zod di server
  const parsed = ancVisitSchema.safeParse(rawData);
  if (!parsed.success) {
    const flat = parsed.error.flatten();
    return {
      errors: flat.formErrors,
      fieldErrors: flat.fieldErrors,
    };
  }

  // 3. Pastikan pasien valid, aktif, dan memenuhi syarat ANC
  const patient = await prisma.patient.findUnique({
    where: { id: patientId },
    select: {
      id: true,
      jenisKelamin: true,
      tanggalLahir: true,
      aktif: true,
    },
  });

  if (!patient || !patient.aktif) {
    return {
      errors: ["Pasien nonaktif. Aktifkan kembali untuk mencatat kunjungan."],
    };
  }

  if (
    !bolehAnc({
      jenisKelamin: patient.jenisKelamin,
      tanggalLahir: patient.tanggalLahir,
    })
  ) {
    return {
      errors: [
        `Pasien tidak memenuhi syarat layanan ANC (layanan hanya untuk perempuan usia minimal ${MIN_UMUR_ANC} tahun).`,
      ],
    };
  }

  // Cek apakah ini ANC pertama
  const ancCount = await prisma.medicalRecord.count({
    where: { patientId, jenis: "ANC" },
  });
  const isFirstAnc = ancCount === 0;

  const riwayatPilihan = formData.get("riwayatPilihan") as string | null;
  const draftHistoriesRaw = formData.get("draftHistories") as string | null;

  const draftHistoriesToSave: DraftHistoryToSave[] = [];

  if (isFirstAnc) {
    const existingHistoriesCount = await prisma.pregnancyHistory.count({
      where: { patientId },
    });

    if (existingHistoriesCount === 0 && !riwayatPilihan) {
      return {
        errors: [
          "Pilih apakah pasien memiliki riwayat kehamilan sebelumnya atau merupakan kehamilan pertama.",
        ],
      };
    }

    if (draftHistoriesRaw) {
      try {
        const parsedDrafts = JSON.parse(draftHistoriesRaw);
        if (Array.isArray(parsedDrafts) && parsedDrafts.length > 0) {
          const patientTahunLahir = new Date(patient.tanggalLahir).getFullYear();
          for (let i = 0; i < parsedDrafts.length; i++) {
            const item = parsedDrafts[i];
            const parsedItem = pregnancyHistorySchema.safeParse({
              tahun: String(item.tahun ?? ""),
              hasil: item.hasil,
              usiaKehamilanMinggu:
                item.usiaKehamilanMinggu !== null &&
                item.usiaKehamilanMinggu !== undefined
                  ? String(item.usiaKehamilanMinggu)
                  : undefined,
              kembar: item.kembar,
              beratLahirGram:
                item.beratLahirGram !== null && item.beratLahirGram !== undefined
                  ? String(item.beratLahirGram)
                  : undefined,
              caraPersalinan: item.caraPersalinan || undefined,
              penolong: item.penolong || undefined,
              masalah: item.masalah || undefined,
              tahunLahirPasien: patientTahunLahir,
            });

            if (!parsedItem.success) {
              const flat = parsedItem.error.flatten();
              const itemErrors = [
                ...flat.formErrors,
                ...Object.values(flat.fieldErrors).flat(),
              ];
              return {
                errors: [
                  `Data riwayat kehamilan ke-${i + 1} tidak valid: ${itemErrors.join(", ")}`,
                ],
              };
            }

            draftHistoriesToSave.push({
              tahun: parseInt(parsedItem.data.tahun, 10),
              hasil: parsedItem.data.hasil as HasilKehamilan,
              usiaKehamilanMinggu: parsedItem.data.usiaKehamilanMinggu
                ? parseInt(parsedItem.data.usiaKehamilanMinggu, 10)
                : null,
              kembar: Boolean(parsedItem.data.kembar),
              beratLahirGram: parsedItem.data.beratLahirGram
                ? parseInt(parsedItem.data.beratLahirGram, 10)
                : null,
              caraPersalinan: (parsedItem.data.caraPersalinan as CaraPersalinan) || null,
              penolong: (parsedItem.data.penolong as PenolongPersalinan) || null,
              masalah: parsedItem.data.masalah || null,
            });
          }
        }
      } catch {
        return {
          errors: ["Format data riwayat kehamilan tidak valid."],
        };
      }
    }

    if (
      riwayatPilihan === "ADA_RIWAYAT" &&
      existingHistoriesCount === 0 &&
      draftHistoriesToSave.length === 0
    ) {
      return {
        errors: [
          "Tambahkan minimal satu riwayat kehamilan sebelumnya atau pilih kehamilan pertama.",
        ],
      };
    }
  }

  // 4. Hitung ulang HPL dan usia kehamilan di server (jangan percaya nilai klien)
  const hplDate = hitungHplNaegele(parsed.data.hpht);
  const usiaKehamilan = hitungUsiaKehamilan(
    parsed.data.hpht,
    parsed.data.tanggalKunjungan,
  );
  const kunjunganDate = parsePureUtcDate(parsed.data.tanggalKunjungan);
  const hphtDate = parsePureUtcDate(parsed.data.hpht);

  // 5. Simpan transaksi MedicalRecord + AncRecord (+ PregnancyHistory pada ANC pertama)
  let newRecordId: string;
  try {
    const record = await prisma.$transaction(async (tx) => {
      const rec = await tx.medicalRecord.create({
        data: {
          patientId,
          jenis: "ANC",
          tanggal: kunjunganDate,
          keluhan: parsed.data.keluhan || null,
          tindakan: parsed.data.tindakan || null,
          catatan: parsed.data.catatan || null,
          anc: {
            create: {
              hpht: hphtDate,
              hpl: hplDate,
              usiaKehamilanMinggu: usiaKehamilan.minggu,
              sistolik: parseInt(parsed.data.sistolik, 10),
              diastolik: parseInt(parsed.data.diastolik, 10),
              beratBadanKg: parseFloat(parsed.data.beratBadanKg.replace(",", ".")),
              tinggiBadanCm: parseFloat(parsed.data.tinggiBadanCm.replace(",", ".")),
              lilaCm: parsed.data.lilaCm ? parseFloat(parsed.data.lilaCm.replace(",", ".")) : null,
              statusTd: parsed.data.statusTd || null,
              tinggiFundusCm: parsed.data.tinggiFundusCm
                ? parseFloat(parsed.data.tinggiFundusCm.replace(",", "."))
                : null,
              djj: parsed.data.djj ? parseInt(parsed.data.djj, 10) : null,
            },
          },
        },
        select: { id: true },
      });

      if (isFirstAnc && draftHistoriesToSave.length > 0) {
        for (const h of draftHistoriesToSave) {
          await tx.pregnancyHistory.create({
            data: {
              patientId,
              tahun: h.tahun,
              hasil: h.hasil,
              usiaKehamilanMinggu: h.usiaKehamilanMinggu,
              kembar: h.kembar,
              beratLahirGram: h.beratLahirGram,
              caraPersalinan: h.caraPersalinan,
              penolong: h.penolong,
              masalah: h.masalah,
            },
          });
        }
      }

      return rec;
    });
    newRecordId = record.id;
  } catch {
    return {
      errors: ["Gagal menyimpan kunjungan ANC ke database. Silakan coba lagi."],
    };
  }

  // 6. Alihkan ke halaman sukses kunjungan
  redirect(`/bidan/pasien/${patientId}/kunjungan/anc/sukses?recordId=${newRecordId}`);
}
