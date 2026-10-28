/**
 * Singleton PrismaClient dengan driver adapter @prisma/adapter-pg.
 * HANYA untuk diimpor di server (Server Component, Server Action, Route Handler).
 * Jangan pernah diimpor di Client Component.
 */
import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

export const DEFAULT_DATABASE_POOL_MAX = 3;
export const DEFAULT_IDLE_TIMEOUT_MS = 10_000;

/**
 * Membaca batas maksimal koneksi pool dari DATABASE_POOL_MAX.
 * Aman terhadap nilai kosong, bukan angka bulat, nol, atau negatif (jatuh ke default 3).
 */
export function bacaDatabasePoolMax(
  raw: string | undefined = process.env.DATABASE_POOL_MAX,
): number {
  if (!raw) return DEFAULT_DATABASE_POOL_MAX;
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return DEFAULT_DATABASE_POOL_MAX;
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    return DEFAULT_DATABASE_POOL_MAX;
  }
  return parsed;
}

/**
 * Menyusun konfigurasi pool @prisma/adapter-pg untuk lingkungan serverless.
 */
export function buatKonfigurasiPool(
  connectionString: string,
  rawPoolMax: string | undefined = process.env.DATABASE_POOL_MAX,
) {
  return {
    connectionString,
    max: bacaDatabasePoolMax(rawPoolMax),
    idleTimeoutMillis: DEFAULT_IDLE_TIMEOUT_MS,
  };
}

function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL tidak terdefinisi di environment variables.");
  }
  const adapter = new PrismaPg(buatKonfigurasiPool(connectionString));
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
    globalForPrisma.prisma = fresh;
    globalForPrisma.prismaSchemaVersion = SCHEMA_VERSION;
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
