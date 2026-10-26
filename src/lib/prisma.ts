/**
 * Singleton PrismaClient dengan driver adapter @prisma/adapter-pg.
 * HANYA untuk diimpor di server (Server Component, Server Action, Route Handler).
 * Jangan pernah diimpor di Client Component.
 */
import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL tidak terdefinisi di environment variables.");
  }
  // Batas koneksi kecil (max: 5) pada adapter pg untuk menjaga kuota koneksi Supabase
  const adapter = new PrismaPg({
    connectionString,
    max: 5,
  });
  return new PrismaClient({ adapter });
}

const SCHEMA_VERSION = "2026-10-26-v2-appointment-jenis";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  prismaSchemaVersion: string | undefined;
};

function getPrismaClient(): PrismaClient {
  const cached = globalForPrisma.prisma;
  const currentVersion = globalForPrisma.prismaSchemaVersion;

  // Deteksi dan segarkan instance cache jika model atau field baru (seperti Appointment.jenis) belum terdaftar
  const isStale =
    !cached ||
    currentVersion !== SCHEMA_VERSION ||
    !("clinicClosure" in cached) ||
    !("clinicSetting" in cached) ||
    !(cached as unknown as { clinicClosure?: unknown }).clinicClosure ||
    !(cached as unknown as { clinicSetting?: unknown }).clinicSetting;

  if (isStale) {
    const fresh = createPrismaClient();
    if (process.env.NODE_ENV !== "production") {
      globalForPrisma.prisma = fresh;
      globalForPrisma.prismaSchemaVersion = SCHEMA_VERSION;
    }
    return fresh;
  }

  return cached;
}

export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getPrismaClient();
    const value = (client as unknown as Record<string | symbol, unknown>)[prop];
    if (typeof value === "function") {
      return value.bind(client);
    }
    return value;
  },
});
