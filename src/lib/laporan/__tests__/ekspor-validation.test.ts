import { describe, it, expect, vi } from "vitest";
import { eksporQuerySchema } from "../types";
import { GET } from "@/app/api/laporan/ekspor/route";
import * as authLib from "@/lib/auth";

describe("Validasi Parameter Ekspor Laporan", () => {
  it("menerima parameter ekspor yang valid untuk PDF dan Excel", () => {
    const validPdf = eksporQuerySchema.safeParse({
      jenis: "kunjungan-bulanan",
      format: "pdf",
      periodeTipe: "bulan",
      bulan: "2026-10",
    });
    expect(validPdf.success).toBe(true);

    const validXlsx = eksporQuerySchema.safeParse({
      jenis: "anc",
      format: "xlsx",
      periodeTipe: "rentang",
      dari: "2026-10-01",
      sampai: "2026-10-15",
    });
    expect(validXlsx.success).toBe(true);
  });

  it("menolak format selain pdf dan xlsx (mis. csv mentah atau html)", () => {
    const invalidFormat = eksporQuerySchema.safeParse({
      jenis: "anc",
      format: "csv",
    });
    expect(invalidFormat.success).toBe(false);
  });

  it("menolak jenis laporan yang tidak terdaftar", () => {
    const invalidJenis = eksporQuerySchema.safeParse({
      jenis: "laporan-palsu",
      format: "pdf",
    });
    expect(invalidJenis.success).toBe(false);
  });

  it("menolak rentang tanggal dengan format salah", () => {
    const invalidDate = eksporQuerySchema.safeParse({
      jenis: "stok-obat",
      format: "xlsx",
      dari: "10-2026-01", // format salah
    });
    expect(invalidDate.success).toBe(false);
  });
});

describe("Keamanan Route Ekspor Laporan (requireBidan)", () => {
  it("menolak akses ekspor bagi pengguna non-bidan", async () => {
    // Mock requireBidan agar melemparkan galat hak akses
    vi.spyOn(authLib, "requireBidan").mockRejectedValueOnce(
      new Error("Akses ditolak: Hanya bidan yang memiliki izin"),
    );

    const req = new Request("http://localhost:3000/api/laporan/ekspor?jenis=anc&format=pdf");
    await expect(GET(req)).rejects.toThrow("Akses ditolak");
  });

  it("mengembalikan status 400 jika parameter ekspor tidak valid bagi bidan", async () => {
    vi.spyOn(authLib, "requireBidan").mockResolvedValueOnce({
      user: {
        id: "bidan-1",
        app_metadata: {},
        user_metadata: {},
        aud: "authenticated",
        created_at: new Date().toISOString(),
      } as unknown as import("@supabase/supabase-js").User,
      profile: {
        id: "bidan-1",
        email: "bidan@pmb.local",
        role: "BIDAN",
        createdAt: new Date(),
      },
    });

    const req = new Request("http://localhost:3000/api/laporan/ekspor?jenis=anc&format=invalid_format");
    const res = await GET(req);
    expect(res.status).toBe(400);

    const json = await res.json();
    expect(json.error).toBe("Parameter ekspor tidak valid.");
  });
});
