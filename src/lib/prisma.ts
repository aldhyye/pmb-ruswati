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

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function getPrismaClient(): PrismaClient {
  const cached = globalForPrisma.prisma;
  // Deteksi dan segarkan instance cache jika model baru belum terdaftar
  if (
    cached &&
    (!("clinicClosure" in cached) ||
      !("clinicSetting" in cached) ||
      !(cached as unknown as { clinicClosure?: unknown }).clinicClosure ||
      !(cached as unknown as { clinicSetting?: unknown }).clinicSetting)
  ) {
    const fresh = createPrismaClient();
    if (process.env.NODE_ENV !== "production") {
      globalForPrisma.prisma = fresh;
    }
    return fresh;
  }

  if (cached) {
    return cached;
  }

  const client = createPrismaClient();
  if (process.env.NODE_ENV !== "production") {
    globalForPrisma.prisma = client;
  }
  return client;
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
