/**
 * Singleton PrismaClient dengan driver adapter @prisma/adapter-pg.
 * HANYA untuk diimpor di server (Server Component, Server Action, Route Handler).
 * Jangan pernah diimpor di Client Component.
 */
import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

function createPrismaClient() {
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
  prisma: ReturnType<typeof createPrismaClient> | undefined;
};

export const prisma =
  globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
