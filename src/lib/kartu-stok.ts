export interface MovementForKartuStok {
  tipe: "MASUK" | "KELUAR" | string;
  jumlah: number;
}

export interface KartuStokResult {
  saldoAwal: number;
  totalMasuk: number;
  totalKeluar: number;
  saldoAkhir: number;
}

/**
 * Menghitung ringkasan kartu stok untuk periode terpilih:
 * - Saldo awal: saldo sebelum awal periode (jumlah MASUK - KELUAR)
 * - Total masuk: total mutasi MASUK dalam periode
 * - Total keluar: total mutasi KELUAR dalam periode
 * - Saldo akhir: saldoAwal + totalMasuk - totalKeluar
 */
export function hitungKartuStok(
  movements: MovementForKartuStok[],
  saldoAwal = 0,
): KartuStokResult {
  const safeAwal = Math.max(0, Math.floor(saldoAwal || 0));
  let totalMasuk = 0;
  let totalKeluar = 0;

  for (const m of movements) {
    const qty = Math.max(0, Math.floor(m.jumlah || 0));
    if (m.tipe === "MASUK") {
      totalMasuk += qty;
    } else if (m.tipe === "KELUAR") {
      totalKeluar += qty;
    }
  }

  const saldoAkhir = safeAwal + totalMasuk - totalKeluar;

  return {
    saldoAwal: safeAwal,
    totalMasuk,
    totalKeluar,
    saldoAkhir,
  };
}
