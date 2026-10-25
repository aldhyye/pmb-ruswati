import { describe, it, expect } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { petaGalatPrisma } from "../galat-prisma";

describe("petaGalatPrisma", () => {
  it("memetakan P2002 target 'nama' ke pesan duplikat obat/nama yang ramah", () => {
    const error = new Prisma.PrismaClientKnownRequestError(
      "Unique constraint failed",
      {
        code: "P2002",
        clientVersion: "7.10.1",
        meta: { target: ["nama"] },
      },
    );

    const pesan = petaGalatPrisma(error);
    expect(pesan).toBe("Obat dengan nama tersebut sudah terdaftar di sistem.");
  });

  it("memetakan P2002 target 'rmSeq' ke pesan nomor RM duplikat", () => {
    const error = new Prisma.PrismaClientKnownRequestError(
      "Unique constraint failed",
      {
        code: "P2002",
        clientVersion: "7.10.1",
        meta: { target: ["rmSeq"] },
      },
    );

    const pesan = petaGalatPrisma(error);
    expect(pesan).toBe("Nomor rekam medis sudah digunakan oleh pasien lain.");
  });

  it("memetakan P2002 target 'email' ke pesan email duplikat", () => {
    const error = new Prisma.PrismaClientKnownRequestError(
      "Unique constraint failed",
      {
        code: "P2002",
        clientVersion: "7.10.1",
        meta: { target: ["email"] },
      },
    );

    const pesan = petaGalatPrisma(error);
    expect(pesan).toBe("Alamat email sudah digunakan oleh akun lain.");
  });

  it("memetakan P2002 target 'userId' ke pesan akun terhubung duplikat", () => {
    const error = new Prisma.PrismaClientKnownRequestError(
      "Unique constraint failed",
      {
        code: "P2002",
        clientVersion: "7.10.1",
        meta: { target: "userId" },
      },
    );

    const pesan = petaGalatPrisma(error);
    expect(pesan).toBe("Akun pengguna sudah terhubung dengan data pasien lain.");
  });

  it("memetakan P2025 ke pesan data tidak ditemukan", () => {
    const error = new Prisma.PrismaClientKnownRequestError(
      "Record not found",
      {
        code: "P2025",
        clientVersion: "7.10.1",
      },
    );

    const pesan = petaGalatPrisma(error);
    expect(pesan).toBe("Data yang dituju tidak ditemukan atau telah dihapus.");
  });

  it("memetakan P2003 ke pesan foreign key constraint", () => {
    const error = new Prisma.PrismaClientKnownRequestError(
      "Foreign key constraint failed",
      {
        code: "P2003",
        clientVersion: "7.10.1",
      },
    );

    const pesan = petaGalatPrisma(error);
    expect(pesan).toBe("Operasi gagal karena data masih terhubung dengan catatan lain.");
  });

  it("mengembalikan error.message untuk Error biasa", () => {
    const error = new Error("Stok obat tidak mencukupi");
    expect(petaGalatPrisma(error)).toBe("Stok obat tidak mencukupi");
  });

  it("mengembalikan fallback message untuk galat tak dikenal", () => {
    expect(petaGalatPrisma(null)).toBe("Terjadi kesalahan pada sistem. Silakan coba lagi.");
    expect(petaGalatPrisma(undefined, "Kustom fallback")).toBe("Kustom fallback");
  });
});
