-- CreateTable
CREATE TABLE "login_throttle" (
    "kunci" TEXT NOT NULL,
    "gagal" INTEGER NOT NULL DEFAULT 0,
    "jendelaMulai" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "terkunciHingga" TIMESTAMP(3),

    CONSTRAINT "login_throttle_pkey" PRIMARY KEY ("kunci")
);

-- Dijalankan manual di Supabase: RLS aktif tanpa policy (akses hanya lewat Prisma di server)
ALTER TABLE "login_throttle" ENABLE ROW LEVEL SECURITY;
