import { NextResponse } from "next/server";
import { requireBidan } from "@/lib/auth";
import { getExportPergerakanStok } from "@/lib/queries/pergerakan-stok";
import { generateKartuStokCsv } from "@/lib/csv";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  // 1. Keamanan: wajib peran BIDAN
  await requireBidan();

  const { searchParams } = new URL(request.url);
  const medicineId = searchParams.get("medicineId") || searchParams.get("id");
  const dari = searchParams.get("dari") || undefined;
  const sampai = searchParams.get("sampai") || undefined;
  const q = searchParams.get("q") || undefined;
  const tipe = searchParams.get("tipe") || undefined;
  const alasan = searchParams.get("alasan") || undefined;

  const [med, rows] = await Promise.all([
    medicineId
      ? prisma.medicine.findUnique({
          where: { id: medicineId },
          select: { nama: true },
        })
      : Promise.resolve(null),
    getExportPergerakanStok({
      medicineId,
      dari,
      sampai,
      q,
      tipe,
      alasan,
    }),
  ]);

  let obatSlug = "semua";
  if (med) {
    obatSlug = med.nama
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  const csvContent = generateKartuStokCsv(rows);
  const dariSafe = dari || "awal";
  const sampaiSafe = sampai || "akhir";
  const filename = `kartu-stok-${obatSlug}-${dariSafe}-${sampaiSafe}.csv`;

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
