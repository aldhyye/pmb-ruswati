-- AlterTable
ALTER TABLE "medical_records" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateTable
CREATE TABLE "medical_record_revisions" (
    "id" UUID NOT NULL,
    "recordId" UUID NOT NULL,
    "diubahOlehId" UUID NOT NULL,
    "diubahPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "alasan" TEXT,
    "snapshotSebelum" JSONB NOT NULL,

    CONSTRAINT "medical_record_revisions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "medical_record_revisions_recordId_diubahPada_idx" ON "medical_record_revisions"("recordId", "diubahPada" DESC);

-- AddForeignKey
ALTER TABLE "medical_record_revisions" ADD CONSTRAINT "medical_record_revisions_recordId_fkey" FOREIGN KEY ("recordId") REFERENCES "medical_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "medical_record_revisions" ADD CONSTRAINT "medical_record_revisions_diubahOlehId_fkey" FOREIGN KEY ("diubahOlehId") REFERENCES "profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Dijalankan manual di Supabase: RLS aktif tanpa policy
ALTER TABLE "medical_record_revisions" ENABLE ROW LEVEL SECURITY;
