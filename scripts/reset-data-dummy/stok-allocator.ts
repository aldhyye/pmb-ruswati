import { alokasiFefo, hitungStokTersedia } from "@/lib/stok";
import { hitungPenguranganStok } from "@/lib/obat/pengurangan-stok";
import type {
  DummyMedicine,
  DummyRecordMedicine,
  DummyStockBatch,
  DummyStockMovement,
} from "./types";
import { buatUuidDeterministik } from "./helpers";

export interface ResepObatInput {
  kodeObat?: string; // kosong = obat custom (non-stok)
  namaCustom?: string;
  jumlahNilai: string;
  satuanInput: string;
  kurangiStokManual?: number;
  aturanPakai: string;
}

/**
 * Pengelola alokasi stok FEFO selama proses generasi data dummy.
 * Menjamin Medicine.stok === sum(batches.jumlahSisa) === sum(MASUK) - sum(KELUAR).
 */
export class StokAllocator {
  private readonly medByKode = new Map<string, DummyMedicine>();
  private readonly batchesByMed = new Map<string, DummyStockBatch[]>();
  private readonly todayYmd: string;
  private recMedCounter = 1;
  private moveOutCounter = 1;

  readonly recordMedicines: DummyRecordMedicine[] = [];
  readonly stockMovements: DummyStockMovement[];

  constructor(
    medicines: DummyMedicine[],
    stockBatches: DummyStockBatch[],
    stockMovements: DummyStockMovement[],
    todayYmd: string,
  ) {
    this.todayYmd = todayYmd;
    this.stockMovements = stockMovements;

    for (const m of medicines) {
      this.medByKode.set(m.kode, m);
      this.batchesByMed.set(m.id, []);
    }
    for (const b of stockBatches) {
      const list = this.batchesByMed.get(b.medicineId);
      if (list) list.push(b);
    }
  }

  berikanObat(
    recordId: string,
    resep: ResepObatInput,
    waktuKunjungan: Date,
  ): DummyRecordMedicine {
    const recMedId = buatUuidDeterministik("rec-med", this.recMedCounter++);
    const jumlahTeks = `${resep.jumlahNilai} ${resep.satuanInput}`.trim();

    if (!resep.kodeObat) {
      const item: DummyRecordMedicine = {
        id: recMedId,
        recordId,
        medicineId: null,
        jumlahKeluar: null,
        namaObat: resep.namaCustom ?? "Obat luar praktik",
        jumlah: jumlahTeks,
        aturanPakai: resep.aturanPakai,
      };
      this.recordMedicines.push(item);
      return item;
    }

    const med = this.medByKode.get(resep.kodeObat);
    if (!med) {
      throw new Error(`Kode obat tidak ditemukan: ${resep.kodeObat}`);
    }
    const batches = this.batchesByMed.get(med.id) ?? [];
    const tersedia = hitungStokTersedia(
      batches.map((b) => ({
        id: b.id,
        jumlahSisa: b.jumlahSisa,
        kedaluwarsa: b.kedaluwarsaYmd,
      })),
      this.todayYmd,
    );

    const hasil = hitungPenguranganStok({
      isCustom: false,
      satuanStok: med.satuan,
      stokTersedia: tersedia,
      jumlahInput: resep.jumlahNilai,
      satuanInput: resep.satuanInput,
      kurangiStokManual: resep.kurangiStokManual,
    });

    if (hasil.galat || hasil.jumlahKeluar === null) {
      throw new Error(
        `Gagal menghitung pengurangan stok ${med.nama}: ${hasil.galat ?? "null"}`,
      );
    }

    const item: DummyRecordMedicine = {
      id: recMedId,
      recordId,
      medicineId: med.id,
      jumlahKeluar: hasil.jumlahKeluar,
      namaObat: med.nama,
      jumlah: jumlahTeks,
      aturanPakai: resep.aturanPakai,
    };
    this.recordMedicines.push(item);

    if (hasil.jumlahKeluar > 0) {
      this.keluarkanFefo(
        med,
        batches,
        hasil.jumlahKeluar,
        "PEMAKAIAN_PASIEN",
        recMedId,
        `Pemberian obat kunjungan (${jumlahTeks})`,
        waktuKunjungan,
      );
    }

    return item;
  }

  catatKoreksiKeluar(
    kodeObat: string,
    jumlah: number,
    catatan: string,
    waktu: Date,
  ): void {
    const med = this.medByKode.get(kodeObat);
    if (!med) {
      throw new Error(`Kode obat tidak ditemukan untuk koreksi: ${kodeObat}`);
    }
    const batches = this.batchesByMed.get(med.id) ?? [];
    this.keluarkanFefo(med, batches, jumlah, "KOREKSI", null, catatan, waktu);
  }

  private keluarkanFefo(
    med: DummyMedicine,
    batches: DummyStockBatch[],
    jumlah: number,
    alasan: "PEMAKAIAN_PASIEN" | "KOREKSI",
    recordMedicineId: string | null,
    catatan: string,
    waktu: Date,
  ): void {
    const alokasi = alokasiFefo(
      batches.map((b) => ({
        id: b.id,
        jumlahSisa: b.jumlahSisa,
        kedaluwarsa: b.kedaluwarsaYmd,
      })),
      jumlah,
      this.todayYmd,
    );

    const batchById = new Map(batches.map((b) => [b.id, b]));
    for (const item of alokasi) {
      const target = batchById.get(item.batchId);
      if (!target) throw new Error(`Batch tidak ditemukan: ${item.batchId}`);
      target.jumlahSisa -= item.ambil;
      med.stok -= item.ambil;

      this.stockMovements.push({
        id: buatUuidDeterministik("move-out", this.moveOutCounter++),
        medicineId: med.id,
        batchId: target.id,
        recordMedicineId,
        tipe: "KELUAR",
        alasan,
        jumlah: item.ambil,
        kedaluwarsaYmd: target.kedaluwarsaYmd,
        catatan,
        createdAt: waktu,
      });
    }
  }
}
