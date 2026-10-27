import { NextResponse } from "next/server";
import { requireBidan } from "@/lib/auth";
import { getClinicSetting } from "@/lib/queries/pengaturan";
import { eksporQuerySchema } from "@/lib/laporan/types";
import { dapatkanLaporanDefinisi } from "@/lib/laporan/registry";
import { generateLaporanPdf } from "@/lib/laporan/pdf";
import { generateLaporanExcel } from "@/lib/laporan/excel";

export const MAKS_BARIS_EKSPOR = 5000;

export async function GET(request: Request) {
  // 1. Otorisasi ketat: hanya peran BIDAN
  await requireBidan();

  const url = new URL(request.url);
  const rawParams: Record<string, string> = {};
  url.searchParams.forEach((val, key) => {
    rawParams[key] = val;
  });

  // 2. Validasi parameter input dengan Zod
  const parsed = eksporQuerySchema.safeParse(rawParams);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Parameter ekspor tidak valid.",
        detail: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const { jenis, format, ...filter } = parsed.data;

  // 3. Ambil definisi laporan dari registry
  const def = dapatkanLaporanDefinisi(jenis);
  if (!def) {
    return NextResponse.json(
      { error: "Jenis laporan tidak ditemukan." },
      { status: 404 },
    );
  }

  // 4. Ambil data dengan batas maksimal 5.000 baris
  const dataResult = await def.ambilData(filter, {
    limit: MAKS_BARIS_EKSPOR + 1,
  });

  if (dataResult.totalRows > MAKS_BARIS_EKSPOR) {
    return NextResponse.json(
      {
        error: `Jumlah data (${dataResult.totalRows} baris) melebihi batas maksimal ekspor (${MAKS_BARIS_EKSPOR} baris). Silakan persempit rentang tanggal atau gunakan filter laporan.`,
      },
      { status: 400 },
    );
  }

  // 5. Ambil data profil klinik dari ClinicSetting
  const clinicSetting = await getClinicSetting();

  const filename = `laporan-${jenis}-${dataResult.periode.slug}.${format}`;

  if (format === "pdf") {
    const pdfBuffer = generateLaporanPdf({
      laporan: def,
      dataResult,
      clinicSetting,
    });

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  }

  // Format Excel (.xlsx)
  const excelBuffer = await generateLaporanExcel({
    laporan: def,
    dataResult,
    clinicSetting,
  });

  return new NextResponse(new Uint8Array(excelBuffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
