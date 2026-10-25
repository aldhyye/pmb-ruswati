"use server";

import { redirect } from "next/navigation";
import { requireBidan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generalVisitSchema } from "@/lib/validation/umum";
import { parsePureUtcDate } from "@/lib/pregnancy";
import { keluarkanStok } from "@/lib/queries/stok";

export interface GeneralActionState {
  errors?: string[];
  fieldErrors?: Record<string, string[]>;
}

export async function createGeneralVisitAction(
  patientId: string,
  _prevState: GeneralActionState,
  formData: FormData,
): Promise<GeneralActionState> {
  // 1. Keamanan: wajib peran BIDAN di baris pertama
  await requireBidan();

  // 2. Pastikan pasien valid dan aktif di server
  const patient = await prisma.patient.findUnique({
    where: { id: patientId },
    select: {
      id: true,
      aktif: true,
    },
  });

  if (!patient || !patient.aktif) {
    return {
      errors: ["Pasien nonaktif. Aktifkan kembali untuk mencatat kunjungan."],
    };
  }

  // 3. Ekstraksi dan parsing FormData
  let rawMedicines: unknown = [];
  const medicinesJson = formData.get("medicinesJson");
  if (typeof medicinesJson === "string" && medicinesJson.trim()) {
    try {
      rawMedicines = JSON.parse(medicinesJson);
    } catch {
      rawMedicines = [];
    }
  }

  const rawData: Record<string, unknown> = {
    tanggalKunjungan: formData.get("tanggalKunjungan"),
    keluhan: formData.get("keluhan") || undefined,
    sistolik: formData.get("sistolik") || undefined,
    diastolik: formData.get("diastolik") || undefined,
    suhuC: formData.get("suhuC") || undefined,
    nadi: formData.get("nadi") || undefined,
    napas: formData.get("napas") || undefined,
    beratBadanKg: formData.get("beratBadanKg") || undefined,
    diagnosis: formData.get("diagnosis") || undefined,
    tindakan: formData.get("tindakan") || undefined,
    medicines: rawMedicines,
  };

  // 4. Validasi Zod di server
  const parsed = generalVisitSchema.safeParse(rawData);
  if (!parsed.success) {
    const flat = parsed.error.flatten();
    return {
      errors: flat.formErrors,
      fieldErrors: flat.fieldErrors as Record<string, string[]>,
    };
  }

  const kunjunganDate = parsePureUtcDate(parsed.data.tanggalKunjungan);
  const validMedicines = parsed.data.medicines.filter((m) =>
    Boolean(m.namaObat?.trim()),
  );

  // 5. Simpan transaksi MedicalRecord + GeneralExamRecord + RecordMedicine + keluarkanStok
  try {
    await prisma.$transaction(async (tx) => {
      const record = await tx.medicalRecord.create({
        data: {
          patientId,
          jenis: "UMUM",
          tanggal: kunjunganDate,
          keluhan: parsed.data.keluhan,
          tindakan: parsed.data.tindakan || null,
          catatan: null,
          umum: {
            create: {
              sistolik: parsed.data.sistolik
                ? parseInt(String(parsed.data.sistolik), 10)
                : null,
              diastolik: parsed.data.diastolik
                ? parseInt(String(parsed.data.diastolik), 10)
                : null,
              suhuC: parsed.data.suhuC
                ? parseFloat(String(parsed.data.suhuC).replace(",", "."))
                : null,
              nadi: parsed.data.nadi
                ? parseInt(String(parsed.data.nadi), 10)
                : null,
              napas: parsed.data.napas
                ? parseInt(String(parsed.data.napas), 10)
                : null,
              beratBadanKg: parsed.data.beratBadanKg
                ? parseFloat(String(parsed.data.beratBadanKg).replace(",", "."))
                : null,
              diagnosis: parsed.data.diagnosis || null,
            },
          },
        },
        select: { id: true },
      });

      for (const m of validMedicines) {
        if (m.medicineId) {
          // Obat dari inventaris
          const med = await tx.medicine.findUnique({
            where: { id: m.medicineId },
            select: { id: true, nama: true, satuan: true, aktif: true },
          });

          if (!med || !med.aktif) {
            throw new Error(
              `Obat "${m.namaObat}" tidak ditemukan atau sudah tidak aktif.`,
            );
          }

          const jumlahKeluar = m.jumlahKeluar ? Number(m.jumlahKeluar) : 1;
          const namaObat = med.nama;
          const jumlahText = `${jumlahKeluar} ${med.satuan}`;

          const recMed = await tx.recordMedicine.create({
            data: {
              recordId: record.id,
              medicineId: med.id,
              jumlahKeluar,
              namaObat,
              jumlah: jumlahText,
              aturanPakai: m.aturanPakai?.trim() || null,
            },
            select: { id: true },
          });

          // Keluarkan stok FEFO di dalam transaksi ini
          await keluarkanStok(tx, med.id, jumlahKeluar, recMed.id);
        } else {
          // Obat lain (tidak mengurangi stok)
          await tx.recordMedicine.create({
            data: {
              recordId: record.id,
              medicineId: null,
              jumlahKeluar: null,
              namaObat: m.namaObat.trim(),
              jumlah: m.jumlah?.trim() || null,
              aturanPakai: m.aturanPakai?.trim() || null,
            },
          });
        }
      }
    });
  } catch (error) {
    if (error instanceof Error) {
      return {
        errors: [error.message],
      };
    }
    return {
      errors: [
        "Gagal menyimpan data rekam medis pemeriksaan umum. Silakan coba lagi.",
      ],
    };
  }

  // 6. Redirect ke halaman detail pasien setelah berhasil
  redirect(`/bidan/pasien/${patientId}`);
}
