import type { JenisLaporan, LaporanDefinisi } from "./types";
import { laporanKunjunganBulanan } from "./definisi/kunjungan-bulanan";
import { laporanAnc } from "./definisi/anc";
import { laporanImunisasi } from "./definisi/imunisasi";
import { laporanKb } from "./definisi/kb";
import { laporanUmum } from "./definisi/umum";
import { laporanStokObat } from "./definisi/stok-obat";
import { laporanMutasiObat } from "./definisi/mutasi-obat";
import { laporanPasien } from "./definisi/pasien";
import { laporanJanji } from "./definisi/janji";

const REGISTRY: Record<JenisLaporan, LaporanDefinisi<unknown>> = {
  "kunjungan-bulanan": laporanKunjunganBulanan as unknown as LaporanDefinisi<unknown>,
  anc: laporanAnc as unknown as LaporanDefinisi<unknown>,
  imunisasi: laporanImunisasi as unknown as LaporanDefinisi<unknown>,
  kb: laporanKb as unknown as LaporanDefinisi<unknown>,
  umum: laporanUmum as unknown as LaporanDefinisi<unknown>,
  "stok-obat": laporanStokObat as unknown as LaporanDefinisi<unknown>,
  "mutasi-obat": laporanMutasiObat as unknown as LaporanDefinisi<unknown>,
  pasien: laporanPasien as unknown as LaporanDefinisi<unknown>,
  janji: laporanJanji as unknown as LaporanDefinisi<unknown>,
};

/**
 * Mengambil definisi laporan berdasarkan id jenis laporan.
 * Mengembalikan undefined jika jenis laporan tidak terdaftar.
 */
export function dapatkanLaporanDefinisi(
  id: string,
): LaporanDefinisi<unknown> | undefined {
  if (Object.prototype.hasOwnProperty.call(REGISTRY, id)) {
    return REGISTRY[id as JenisLaporan];
  }
  return undefined;
}

/**
 * Mengembalikan daftar seluruh jenis laporan yang terdaftar di sistem.
 */
export function daftarSemuaLaporan(): LaporanDefinisi<unknown>[] {
  return Object.values(REGISTRY);
}

/**
 * Mengembalikan daftar jenis laporan dikelompokkan menurut kategori.
 */
export function daftarLaporanPerKategori(): Record<
  string,
  LaporanDefinisi<unknown>[]
> {
  const result: Record<string, LaporanDefinisi<unknown>[]> = {
    Pelayanan: [],
    Logistik: [],
    Administrasi: [],
  };

  for (const lap of Object.values(REGISTRY)) {
    if (!result[lap.kategori]) {
      result[lap.kategori] = [];
    }
    result[lap.kategori].push(lap);
  }

  return result;
}
