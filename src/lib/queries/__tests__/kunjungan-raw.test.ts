import { describe, it, expect, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $queryRaw: vi.fn(),
  },
}));

import { prisma } from "@/lib/prisma";
import { getSqlKondisiUmur, getKunjunganIdsWithAgeFilter } from "../kunjungan-raw";

describe("getSqlKondisiUmur (Pembangun SQL Kondisi Umur Terparameter)", () => {
  it("menghasilkan potongan SQL yang sesuai untuk balita (< 5 years)", () => {
    const sql = getSqlKondisiUmur("balita");
    const sqlText = sql.strings.join("");
    expect(sqlText).toContain('m.tanggal < (p."tanggalLahir" + interval \'5 years\')');
  });

  it("menghasilkan potongan SQL yang sesuai untuk anak (5 <= usia < 12)", () => {
    const sql = getSqlKondisiUmur("anak");
    const sqlText = sql.strings.join("");
    expect(sqlText).toContain('m.tanggal >= (p."tanggalLahir" + interval \'5 years\')');
    expect(sqlText).toContain('m.tanggal < (p."tanggalLahir" + interval \'12 years\')');
  });

  it("menghasilkan potongan SQL yang sesuai untuk remaja (12 <= usia < 18)", () => {
    const sql = getSqlKondisiUmur("remaja");
    const sqlText = sql.strings.join("");
    expect(sqlText).toContain('m.tanggal >= (p."tanggalLahir" + interval \'12 years\')');
    expect(sqlText).toContain('m.tanggal < (p."tanggalLahir" + interval \'18 years\')');
  });

  it("menghasilkan potongan SQL yang sesuai untuk dewasa (18 <= usia < 60)", () => {
    const sql = getSqlKondisiUmur("dewasa");
    const sqlText = sql.strings.join("");
    expect(sqlText).toContain('m.tanggal >= (p."tanggalLahir" + interval \'18 years\')');
    expect(sqlText).toContain('m.tanggal < (p."tanggalLahir" + interval \'60 years\')');
  });

  it("menghasilkan potongan SQL yang sesuai untuk lansia (>= 60 years)", () => {
    const sql = getSqlKondisiUmur("lansia");
    const sqlText = sql.strings.join("");
    expect(sqlText).toContain('m.tanggal >= (p."tanggalLahir" + interval \'60 years\')');
  });
});

describe("getKunjunganIdsWithAgeFilter", () => {
  it("memanggil prisma.$queryRaw dengan parameter terikat dan mengembalikan ID dan totalCount", async () => {
    vi.mocked(prisma.$queryRaw).mockResolvedValueOnce([
      { id: "visit-1", total_count: 2 },
      { id: "visit-2", total_count: 2 },
    ] as unknown as Array<{ id: string | null; total_count: number | bigint }>);

    const res = await getKunjunganIdsWithAgeFilter({
      kategori: "dewasa",
      q: "Siti",
      skip: 0,
      take: 10,
    });

    expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);
    expect(res.ids).toEqual(["visit-1", "visit-2"]);
    expect(res.totalCount).toBe(2);
  });

  it("mengembalikan array kosong jika tidak ada hasil", async () => {
    vi.mocked(prisma.$queryRaw).mockResolvedValueOnce([]);

    const res = await getKunjunganIdsWithAgeFilter({
      kategori: "balita",
      skip: 0,
      take: 10,
    });

    expect(res.ids).toEqual([]);
    expect(res.totalCount).toBe(0);
  });
});
