import { describe, expect, it } from "vitest";
import {
  DEFAULT_DATABASE_POOL_MAX,
  DEFAULT_IDLE_TIMEOUT_MS,
  bacaDatabasePoolMax,
  buatKonfigurasiPool,
} from "@/lib/prisma";

describe("Konfigurasi Pool Database Serverless (src/lib/prisma.ts)", () => {
  it("mengembalikan default 3 bila DATABASE_POOL_MAX kosong atau tidak terdefinisi", () => {
    expect(bacaDatabasePoolMax(undefined)).toBe(3);
    expect(bacaDatabasePoolMax("")).toBe(3);
    expect(bacaDatabasePoolMax("   ")).toBe(3);
    expect(DEFAULT_DATABASE_POOL_MAX).toBe(3);
  });

  it("mengembalikan default 3 bila DATABASE_POOL_MAX bukan angka bulat, nol, atau negatif", () => {
    expect(bacaDatabasePoolMax("abc")).toBe(3);
    expect(bacaDatabasePoolMax("NaN")).toBe(3);
    expect(bacaDatabasePoolMax("2.5")).toBe(3);
    expect(bacaDatabasePoolMax("3abc")).toBe(3);
    expect(bacaDatabasePoolMax("0")).toBe(3);
    expect(bacaDatabasePoolMax("-1")).toBe(3);
    expect(bacaDatabasePoolMax("-5")).toBe(3);
  });

  it("membaca nilai bulat positif yang valid dari DATABASE_POOL_MAX", () => {
    expect(bacaDatabasePoolMax("1")).toBe(1);
    expect(bacaDatabasePoolMax("2")).toBe(2);
    expect(bacaDatabasePoolMax("3")).toBe(3);
    expect(bacaDatabasePoolMax(" 4 ")).toBe(4);
  });

  it("menyusun konfigurasi pool dengan batas max dan idleTimeoutMillis pendek", () => {
    const dummyUrl = "postgresql://user:pass@localhost:6543/postgres";

    const defaultPool = buatKonfigurasiPool(dummyUrl, undefined);
    expect(defaultPool).toEqual({
      connectionString: dummyUrl,
      max: 3,
      idleTimeoutMillis: 10_000,
    });
    expect(DEFAULT_IDLE_TIMEOUT_MS).toBe(10_000);

    const customPool = buatKonfigurasiPool(dummyUrl, "2");
    expect(customPool).toEqual({
      connectionString: dummyUrl,
      max: 2,
      idleTimeoutMillis: 10_000,
    });

    const invalidPool = buatKonfigurasiPool(dummyUrl, "-3");
    expect(invalidPool).toEqual({
      connectionString: dummyUrl,
      max: 3,
      idleTimeoutMillis: 10_000,
    });
  });
});

