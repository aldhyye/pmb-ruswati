import type {
  DummyMedicine,
  DummyStockBatch,
  DummyStockMovement,
} from "./types";
import {
  buatTimestampWib,
  buatUuidDeterministik,
  tambahHariYmd,
} from "./helpers";

interface SpesifikasiBatch {
  jumlahAwal: number;
  beliHariLalu: number;
  expDeltaHari: number | null; // positif = masa depan, negatif = sudah kedaluwarsa
}

interface SpesifikasiObat {
  kode: string;
  nama: string;
  satuan: string;
  batasMinimum: number;
  batches: SpesifikasiBatch[];
}

const SPESIFIKASI_OBAT: SpesifikasiObat[] = [
  // 1. ANC & suplemen kehamilan
  { kode: "FE", nama: "Tablet Tambah Darah (Fe 60 mg)", satuan: "Tablet", batasMinimum: 100, batches: [{ jumlahAwal: 220, beliHariLalu: 58, expDeltaHari: 240 }, { jumlahAwal: 200, beliHariLalu: 42, expDeltaHari: 420 }] },
  { kode: "ASFOL", nama: "Asam Folat 400 mcg", satuan: "Tablet", batasMinimum: 80, batches: [{ jumlahAwal: 180, beliHariLalu: 56, expDeltaHari: 210 }, { jumlahAwal: 150, beliHariLalu: 44, expDeltaHari: 390 }] },
  { kode: "KALK", nama: "Kalsium Laktat 500 mg", satuan: "Tablet", batasMinimum: 80, batches: [{ jumlahAwal: 160, beliHariLalu: 55, expDeltaHari: 200 }, { jumlahAwal: 180, beliHariLalu: 41, expDeltaHari: 380 }] },
  // Menipis setelah dipakai kunjungan (di bawah batasMinimum 60)
  { kode: "VITB6", nama: "Vitamin B6 (Piridoksin) 10 mg", satuan: "Tablet", batasMinimum: 60, batches: [{ jumlahAwal: 72, beliHariLalu: 52, expDeltaHari: 180 }] },
  // 1 batch sudah kedaluwarsa (sisa 10, dilewati FEFO) + 1 batch aktif
  { kode: "VITBK", nama: "Vitamin B Kompleks", satuan: "Tablet", batasMinimum: 50, batches: [{ jumlahAwal: 10, beliHariLalu: 60, expDeltaHari: -12 }, { jumlahAwal: 140, beliHariLalu: 43, expDeltaHari: 260 }] },
  { kode: "VITC", nama: "Vitamin C 250 mg", satuan: "Tablet", batasMinimum: 50, batches: [{ jumlahAwal: 120, beliHariLalu: 50, expDeltaHari: 290 }, { jumlahAwal: 100, beliHariLalu: 40, expDeltaHari: 450 }] },
  { kode: "VITA_BIRU", nama: "Vitamin A 100.000 IU (Biru)", satuan: "Kapsul", batasMinimum: 20, batches: [{ jumlahAwal: 50, beliHariLalu: 54, expDeltaHari: 220 }] },
  { kode: "VITA_MERAH", nama: "Vitamin A 200.000 IU (Merah)", satuan: "Kapsul", batasMinimum: 20, batches: [{ jumlahAwal: 60, beliHariLalu: 54, expDeltaHari: 230 }] },

  // 2. Analgesik, antipiretik, dan obat umum
  { kode: "PCT_TAB", nama: "Parasetamol 500 mg", satuan: "Tablet", batasMinimum: 80, batches: [{ jumlahAwal: 200, beliHariLalu: 59, expDeltaHari: 190 }, { jumlahAwal: 180, beliHariLalu: 45, expDeltaHari: 365 }, { jumlahAwal: 120, beliHariLalu: 40, expDeltaHari: 510 }] },
  { kode: "PCT_SYR", nama: "Parasetamol Sirup 120 mg/5 ml", satuan: "Botol", batasMinimum: 10, batches: [{ jumlahAwal: 24, beliHariLalu: 53, expDeltaHari: 210 }, { jumlahAwal: 20, beliHariLalu: 42, expDeltaHari: 360 }] },
  // Satuan stok Strip, akan diberikan sebagian dalam satuan Tablet (kasus beda satuan)
  { kode: "PCT_STRIP", nama: "Parasetamol 500 mg Kemasan Strip", satuan: "Strip", batasMinimum: 10, batches: [{ jumlahAwal: 25, beliHariLalu: 51, expDeltaHari: 270 }] },
  // Akan menjadi stok 0 setelah dipakai kunjungan
  { kode: "ASMEF", nama: "Asam Mefenamat 500 mg", satuan: "Tablet", batasMinimum: 20, batches: [{ jumlahAwal: 20, beliHariLalu: 57, expDeltaHari: 250 }] },
  { kode: "IBUPROFEN", nama: "Ibuprofen 400 mg", satuan: "Tablet", batasMinimum: 40, batches: [{ jumlahAwal: 120, beliHariLalu: 49, expDeltaHari: 310 }] },
  // Hampir kedaluwarsa #1 (<= 30 hari)
  { kode: "AMOX_KAP", nama: "Amoksisilin 500 mg", satuan: "Kapsul", batasMinimum: 30, batches: [{ jumlahAwal: 40, beliHariLalu: 58, expDeltaHari: 16 }, { jumlahAwal: 120, beliHariLalu: 41, expDeltaHari: 320 }] },
  { kode: "AMOX_SYR", nama: "Amoksisilin Sirup Kering 125 mg/5 ml", satuan: "Botol", batasMinimum: 8, batches: [{ jumlahAwal: 20, beliHariLalu: 48, expDeltaHari: 260 }] },
  { kode: "ANTASIDA", nama: "Antasida DOEN Kunyah", satuan: "Tablet", batasMinimum: 40, batches: [{ jumlahAwal: 140, beliHariLalu: 55, expDeltaHari: 295 }] },
  { kode: "OBH", nama: "OBH Sirup 100 ml", satuan: "Botol", batasMinimum: 8, batches: [{ jumlahAwal: 22, beliHariLalu: 47, expDeltaHari: 240 }] },
  { kode: "CTM", nama: "Klorfeniramin Maleat (CTM) 4 mg", satuan: "Tablet", batasMinimum: 40, batches: [{ jumlahAwal: 150, beliHariLalu: 52, expDeltaHari: 330 }] },
  // Akan dikenai 1 transaksi KOREKSI stok
  { kode: "ORALIT", nama: "Oralit 200 ml", satuan: "Sachet", batasMinimum: 30, batches: [{ jumlahAwal: 80, beliHariLalu: 56, expDeltaHari: 310 }, { jumlahAwal: 60, beliHariLalu: 42, expDeltaHari: 480 }] },
  { kode: "ZINC", nama: "Zinc Sulfat 20 mg Dispersible", satuan: "Tablet", batasMinimum: 30, batches: [{ jumlahAwal: 90, beliHariLalu: 46, expDeltaHari: 285 }] },
  { kode: "DOMPERIDON", nama: "Domperidon 10 mg", satuan: "Tablet", batasMinimum: 25, batches: [{ jumlahAwal: 80, beliHariLalu: 50, expDeltaHari: 270 }] },
  // Hampir kedaluwarsa #2 (<= 30 hari)
  { kode: "SALEP_MATA", nama: "Oksitetrasiklin Salep Kulit 3%", satuan: "Tube", batasMinimum: 6, batches: [{ jumlahAwal: 12, beliHariLalu: 59, expDeltaHari: 24 }, { jumlahAwal: 15, beliHariLalu: 43, expDeltaHari: 340 }] },

  // 3. Logistik KB & penunjang kebidanan
  { kode: "KB_1BLN", nama: "KB Suntik 1 Bulan (Cyclofem)", satuan: "Vial", batasMinimum: 10, batches: [{ jumlahAwal: 30, beliHariLalu: 54, expDeltaHari: 260 }, { jumlahAwal: 25, beliHariLalu: 41, expDeltaHari: 420 }] },
  { kode: "KB_3BLN", nama: "KB Suntik 3 Bulan (DMPA 150 mg)", satuan: "Vial", batasMinimum: 10, batches: [{ jumlahAwal: 35, beliHariLalu: 53, expDeltaHari: 280 }, { jumlahAwal: 30, beliHariLalu: 40, expDeltaHari: 440 }] },
  { kode: "PIL_KB", nama: "Pil KB Kombinasi 28 Tablet", satuan: "Strip", batasMinimum: 15, batches: [{ jumlahAwal: 40, beliHariLalu: 51, expDeltaHari: 300 }] },
  { kode: "OKSITOSIN", nama: "Oksitosin Injeksi 10 IU/ml", satuan: "Ampul", batasMinimum: 10, batches: [{ jumlahAwal: 30, beliHariLalu: 49, expDeltaHari: 290 }] },
  { kode: "KONDOM", nama: "Kondom Lateks (Isi 3)", satuan: "Box", batasMinimum: 10, batches: [{ jumlahAwal: 28, beliHariLalu: 45, expDeltaHari: 400 }] },
];

export interface HasilGenerateObat {
  medicines: DummyMedicine[];
  stockBatches: DummyStockBatch[];
  stockMovements: DummyStockMovement[];
}

export function generateDataObat(todayYmd: string): HasilGenerateObat {
  const medicines: DummyMedicine[] = [];
  const stockBatches: DummyStockBatch[] = [];
  const stockMovements: DummyStockMovement[] = [];

  let batchCounter = 1;
  let moveCounter = 1;

  SPESIFIKASI_OBAT.forEach((sp, medIdx) => {
    const medicineId = buatUuidDeterministik("medicine", medIdx + 1);
    let totalStok = 0;

    sp.batches.forEach((b, bIdx) => {
      const batchId = buatUuidDeterministik("batch", batchCounter++);
      const beliYmd = tambahHariYmd(todayYmd, -b.beliHariLalu);
      const expYmd =
        b.expDeltaHari === null
          ? null
          : tambahHariYmd(todayYmd, b.expDeltaHari);
      const createdAt = buatTimestampWib(beliYmd, 9 + (bIdx % 3), (medIdx * 5) % 60);

      totalStok += b.jumlahAwal;

      stockBatches.push({
        id: batchId,
        medicineId,
        kedaluwarsaYmd: expYmd,
        jumlahAwal: b.jumlahAwal,
        jumlahSisa: b.jumlahAwal,
        createdAt,
      });

      stockMovements.push({
        id: buatUuidDeterministik("move-in", moveCounter++),
        medicineId,
        batchId,
        recordMedicineId: null,
        tipe: "MASUK",
        alasan: "PEMBELIAN",
        jumlah: b.jumlahAwal,
        kedaluwarsaYmd: expYmd,
        catatan: `Pembelian stok awal batch ${bIdx + 1} (supplier PBF)`,
        createdAt,
      });
    });

    medicines.push({
      id: medicineId,
      kode: sp.kode,
      nama: sp.nama,
      satuan: sp.satuan,
      stok: totalStok,
      batasMinimum: sp.batasMinimum,
      aktif: true,
    });
  });

  return { medicines, stockBatches, stockMovements };
}
