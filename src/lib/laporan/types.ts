import { z } from "zod";

export type JenisLaporan =
  | "kunjungan-bulanan"
  | "anc"
  | "imunisasi"
  | "kb"
  | "umum"
  | "stok-obat"
  | "mutasi-obat"
  | "pasien"
  | "janji";

export type KategoriLaporan = "Pelayanan" | "Logistik" | "Administrasi";

export interface LaporanColumn<TRow = unknown> {
  id: string;
  header: string;
  align?: "left" | "center" | "right";
  width?: number;
  excelType?: "string" | "number" | "date";
  getValue?: (row: TRow) => unknown;
  format?: (value: unknown, row: TRow) => string;
}

export interface RingkasanCard {
  label: string;
  value: string | number;
  detail?: string;
  warna?: "neutral" | "teal" | "warning" | "danger" | "success";
}

export interface LaporanFilter {
  periodeTipe?: "bulan" | "rentang" | "tahun";
  bulan?: string; // YYYY-MM
  tahun?: number; // YYYY
  dari?: string; // YYYY-MM-DD
  sampai?: string; // YYYY-MM-DD
  jenisLayanan?: string;
  kategoriUmur?: string;
  status?: string;
  metode?: string;
  tipeStok?: string;
  q?: string;
  page?: number;
  limit?: number;
}

export interface PeriodeResolved {
  label: string;
  slug: string;
  dari: string;
  sampai: string;
  awalUtc: Date;
  akhirUtc: Date;
}

export interface LaporanDataResult<TRow = unknown> {
  rows: TRow[];
  totalRows: number;
  cards: RingkasanCard[];
  periode: PeriodeResolved;
}

export interface FilterFieldOption {
  value: string;
  label: string;
}

export interface FilterFieldDef {
  name: keyof LaporanFilter;
  label: string;
  options: FilterFieldOption[];
}

export interface LaporanDefinisi<TRow = unknown> {
  id: JenisLaporan;
  judul: string;
  judulDokumen: string;
  deskripsi: string;
  kategori: KategoriLaporan;
  iconName: string;
  filterFields?: FilterFieldDef[];
  columns: LaporanColumn<TRow>[];
  ambilData: (
    filter: LaporanFilter,
    options?: { limit?: number; skip?: number },
  ) => Promise<LaporanDataResult<TRow>>;
}

export const eksporQuerySchema = z.object({
  jenis: z.enum([
    "kunjungan-bulanan",
    "anc",
    "imunisasi",
    "kb",
    "umum",
    "stok-obat",
    "mutasi-obat",
    "pasien",
    "janji",
  ]),
  format: z.enum(["pdf", "xlsx"]),
  periodeTipe: z.enum(["bulan", "rentang", "tahun"]).optional(),
  bulan: z.string().regex(/^\d{4}-\d{2}$/).optional(),
  tahun: z.coerce.number().int().min(2020).max(2040).optional(),
  dari: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  sampai: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  jenisLayanan: z.string().optional(),
  kategoriUmur: z.string().optional(),
  status: z.string().optional(),
  metode: z.string().optional(),
  tipeStok: z.string().optional(),
  q: z.string().optional(),
});

export interface ClientLaporanColumn {
  id: string;
  header: string;
  align?: "left" | "center" | "right";
  width?: number;
}

export interface ClientLaporanDefinisi {
  id: JenisLaporan;
  judul: string;
  judulDokumen: string;
  deskripsi: string;
  kategori: KategoriLaporan;
  iconName: string;
  filterFields?: FilterFieldDef[];
  columns: ClientLaporanColumn[];
}

export function toClientLaporanDefinisi(
  def: LaporanDefinisi<unknown>,
): ClientLaporanDefinisi {
  return {
    id: def.id,
    judul: def.judul,
    judulDokumen: def.judulDokumen,
    deskripsi: def.deskripsi,
    kategori: def.kategori,
    iconName: def.iconName,
    filterFields: def.filterFields,
    columns: def.columns.map((c) => ({
      id: c.id,
      header: c.header,
      align: c.align,
      width: c.width,
    })),
  };
}
