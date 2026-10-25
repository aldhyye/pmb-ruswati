import { describe, it, expect } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import {
  adalahGalatKoneksiDb,
  PESAN_GALAT_KONEKSI_DB,
  catatGalatTanpaDataPasien,
} from "../galat-db";

describe("adalahGalatKoneksiDb", () => {
  it("mengenali galat Prisma P1001 (Can't reach database server)", () => {
    const error = new Prisma.PrismaClientKnownRequestError(
      "Can't reach database server at `aws-0-ap-southeast-1.pooler.supabase.com:5432`",
      {
        code: "P1001",
        clientVersion: "7.10.1",
      },
    );
    expect(adalahGalatKoneksiDb(error)).toBe(true);
  });

  it("mengenali galat Prisma P1002 (Database server was reached but timed out)", () => {
    const error = new Prisma.PrismaClientKnownRequestError("Database server timed out", {
      code: "P1002",
      clientVersion: "7.10.1",
    });
    expect(adalahGalatKoneksiDb(error)).toBe(true);
  });

  it("mengenali galat Prisma P1008 (Operations timed out)", () => {
    const error = new Prisma.PrismaClientKnownRequestError("Operations timed out", {
      code: "P1008",
      clientVersion: "7.10.1",
    });
    expect(adalahGalatKoneksiDb(error)).toBe(true);
  });

  it("mengenali galat Prisma P1017 (Server has closed the connection)", () => {
    const error = new Prisma.PrismaClientKnownRequestError("Server closed connection", {
      code: "P1017",
      clientVersion: "7.10.1",
    });
    expect(adalahGalatKoneksiDb(error)).toBe(true);
  });

  it("mengenali kode jaringan ECONNREFUSED", () => {
    const error = Object.assign(new Error("connect ECONNREFUSED 127.0.0.1:5432"), {
      code: "ECONNREFUSED",
    });
    expect(adalahGalatKoneksiDb(error)).toBe(true);
  });

  it("mengenali kode jaringan ETIMEDOUT", () => {
    const error = Object.assign(new Error("connection ETIMEDOUT"), {
      code: "ETIMEDOUT",
    });
    expect(adalahGalatKoneksiDb(error)).toBe(true);
  });

  it("mengenali kode jaringan ENOTFOUND", () => {
    const error = Object.assign(new Error("getaddrinfo ENOTFOUND supabase.co"), {
      code: "ENOTFOUND",
    });
    expect(adalahGalatKoneksiDb(error)).toBe(true);
  });

  it("mengenali kode jaringan di dalam properti cause", () => {
    const cause = { code: "ECONNREFUSED" };
    const error = new Error("Database query failed");
    (error as unknown as { cause: unknown }).cause = cause;
    expect(adalahGalatKoneksiDb(error)).toBe(true);
  });

  it("mengenali kode error koneksi yang termuat dalam pesan error biasa", () => {
    const error = new Error("Network connection error: ETIMEDOUT occurred while connecting");
    expect(adalahGalatKoneksiDb(error)).toBe(true);
  });

  it("mengembalikan false untuk galat bisnis normal atau validasi", () => {
    const errorBisnis = new Error("Stok obat tidak mencukupi");
    expect(adalahGalatKoneksiDb(errorBisnis)).toBe(false);

    const errorP2002 = new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
      code: "P2002",
      clientVersion: "7.10.1",
    });
    expect(adalahGalatKoneksiDb(errorP2002)).toBe(false);

    expect(adalahGalatKoneksiDb(null)).toBe(false);
    expect(adalahGalatKoneksiDb(undefined)).toBe(false);
  });

  it("memiliki teks pesan ramah pengguna yang tepat", () => {
    expect(PESAN_GALAT_KONEKSI_DB).toBe(
      "Database tidak dapat dijangkau. Periksa koneksi internet lalu coba lagi.",
    );
  });
});

describe("catatGalatTanpaDataPasien", () => {
  it("hanya mengembalikan kode error tanpa teks data pasien", () => {
    const error = new Prisma.PrismaClientKnownRequestError(
      "Sensitive patient data Ibu Siti failed unique",
      {
        code: "P1001",
        clientVersion: "7.10.1",
      },
    );
    const kode = catatGalatTanpaDataPasien(error);
    expect(kode).toBe("P1001");
    expect(kode).not.toContain("Ibu Siti");
  });
});
