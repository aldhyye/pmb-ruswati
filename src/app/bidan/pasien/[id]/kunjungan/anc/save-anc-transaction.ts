import { prisma } from "@/lib/prisma";
import type { AncVisitInput } from "@/lib/validation/anc";
import type { PrescribedMedicineItem } from "@/lib/validation/obat-diberikan";
import { hitungStokTersedia } from "@/lib/stok";
import { keluarkanStok } from "@/lib/queries/stok";
import type { DraftHistoryToSave } from "./parse-draft-histories";

export interface SaveAncTransactionParams {
  patientId: string;
  parsedData: AncVisitInput;
  kunjunganDate: Date;
  hphtDate: Date;
  hplDate: Date;
  usiaKehamilanMinggu: number;
  isFirstAnc: boolean;
  draftHistoriesToSave: DraftHistoryToSave[];
  validMedicines: PrescribedMedicineItem[];
}

export async function saveAncTransaction(params: SaveAncTransactionParams) {
  const {
    patientId,
    parsedData,
    kunjunganDate,
    hphtDate,
    hplDate,
    usiaKehamilanMinggu,
    isFirstAnc,
    draftHistoriesToSave,
    validMedicines,
  } = params;

  return await prisma.$transaction(
    async (tx) => {
      const rec = await tx.medicalRecord.create({
        data: {
          patientId,
          jenis: "ANC",
          tanggal: kunjunganDate,
          keluhan: parsedData.keluhan || null,
          tindakan: parsedData.tindakan || null,
          catatan: parsedData.catatan || null,
          anc: {
            create: {
              hpht: hphtDate,
              hpl: hplDate,
              usiaKehamilanMinggu,
              sistolik: parseInt(parsedData.sistolik, 10),
              diastolik: parseInt(parsedData.diastolik, 10),
              beratBadanKg: parseFloat(parsedData.beratBadanKg.replace(",", ".")),
              tinggiBadanCm: parseFloat(parsedData.tinggiBadanCm.replace(",", ".")),
              lilaCm: parsedData.lilaCm
                ? parseFloat(parsedData.lilaCm.replace(",", "."))
                : null,
              statusTd: parsedData.statusTd || null,
              tinggiFundusCm: parsedData.tinggiFundusCm
                ? parseFloat(parsedData.tinggiFundusCm.replace(",", "."))
                : null,
              djj: parsedData.djj ? parseInt(parsedData.djj, 10) : null,
            },
          },
        },
        select: { id: true },
      });

      // Simpan riwayat kehamilan jika ANC pertama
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

      // Simpan resep obat dan kurangi stok inventaris secara FEFO
      for (const m of validMedicines) {
        if (m.medicineId) {
          const med = await tx.medicine.findUnique({
            where: { id: m.medicineId },
            include: {
              batches: {
                where: { jumlahSisa: { gt: 0 } },
                select: { id: true, kedaluwarsa: true, jumlahSisa: true },
              },
            },
          });

          if (!med || !med.aktif) {
            throw new Error(
              `Obat "${m.namaObat}" tidak ditemukan atau sudah tidak aktif.`,
            );
          }

          const stokTersedia = hitungStokTersedia(med.batches);
          const jumlahKeluar = m.jumlahKeluar ? Number(m.jumlahKeluar) : 1;

          if (jumlahKeluar > stokTersedia) {
            throw new Error(
              `Stok obat "${med.nama}" tidak mencukupi. Tersedia: ${stokTersedia} ${med.satuan}, diminta: ${jumlahKeluar} ${med.satuan}.`,
            );
          }

          const namaObat = med.nama;
          const jumlahText = `${jumlahKeluar} ${med.satuan}`;

          const recMed = await tx.recordMedicine.create({
            data: {
              recordId: rec.id,
              medicineId: med.id,
              jumlahKeluar,
              namaObat,
              jumlah: jumlahText,
              aturanPakai: m.aturanPakai?.trim() || null,
            },
            select: { id: true },
          });

          // Pengeluaran stok FEFO atomik
          await keluarkanStok(tx, med.id, jumlahKeluar, recMed.id);
        } else {
          // Obat lain (tidak mengurangi stok)
          await tx.recordMedicine.create({
            data: {
              recordId: rec.id,
              medicineId: null,
              jumlahKeluar: null,
              namaObat: m.namaObat.trim(),
              jumlah: m.jumlah?.trim() || null,
              aturanPakai: m.aturanPakai?.trim() || null,
            },
          });
        }
      }

      return rec;
    },
    {
      maxWait: 15000,
      timeout: 15000,
    },
  );
}
