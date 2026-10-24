import { describe, it, expect } from "vitest";
import { addMonths } from "../tanggal";

describe("Aritmetika Tanggal addMonths", () => {
  it("menambahkan 1 bulan kalender normal (2026-10-24 + 1 -> 2026-11-24)", () => {
    expect(addMonths("2026-10-24", 1)).toBe("2026-11-24");
  });

  it("menyesuaikan hari terakhir pada bulan Februari bukan kabisat (2026-01-31 + 1 -> 2026-02-28)", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
  });

  it("menyesuaikan hari terakhir pada bulan Februari kabisat (2028-01-31 + 1 -> 2028-02-29)", () => {
    expect(addMonths("2028-01-31", 1)).toBe("2028-02-29");
  });

  it("menambahkan 6 bulan kalender melintasi pergantian tahun (2026-10-24 + 6 -> 2027-04-24)", () => {
    expect(addMonths("2026-10-24", 6)).toBe("2027-04-24");
  });

  it("menambahkan 2 dan 3 bulan", () => {
    expect(addMonths("2026-10-24", 2)).toBe("2026-12-24");
    expect(addMonths("2026-10-24", 3)).toBe("2027-01-24");
  });
});
