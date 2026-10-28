import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

const SRC = path.resolve(__dirname, "../../");

function semuaBerkas(dir: string, ekstensi: string[], hasil: string[] = []): string[] {
  for (const nama of fs.readdirSync(dir)) {
    const p = path.join(dir, nama);
    if (fs.statSync(p).isDirectory()) {
      if (nama === "generated" || nama === "__tests__") continue;
      semuaBerkas(p, ekstensi, hasil);
    } else if (ekstensi.some((e) => nama.endsWith(e))) {
      hasil.push(p);
    }
  }
  return hasil;
}

const tsx = semuaBerkas(SRC, [".tsx"]);
const rel = (p: string) => path.relative(SRC, p);

describe("Penjaga responsif dan ukuran teks (Prompt 8)", () => {
  it("ukuran teks tidak boleh memakai px tetap (agar ikut skala Besar dan tidak di bawah 12px)", () => {
    const pelanggar = tsx.filter((f) => /text-\[\d+(\.\d+)?px\]/.test(fs.readFileSync(f, "utf-8")));
    expect(pelanggar.map(rel)).toEqual([]);
  });

  it("tidak memakai font-bold (hanya bobot 400/500/600 yang dipaketkan; 700 menjadi tebal palsu)", () => {
    const pelanggar = tsx.filter((f) => /\bfont-(bold|extrabold|black)\b/.test(fs.readFileSync(f, "utf-8")));
    expect(pelanggar.map(rel)).toEqual([]);
  });

  it("tidak ada min-h di bawah 44px (min-h-8/9/10) pada komponen", () => {
    const pelanggar = tsx.filter((f) => /\bmin-h-(8|9|10)\b/.test(fs.readFileSync(f, "utf-8")));
    expect(pelanggar.map(rel)).toEqual([]);
  });

  it("Toast berada dalam alur dokumen (tidak fixed) agar tidak menutupi isi", () => {
    const toast = fs.readFileSync(path.join(SRC, "components/ui/Toast.tsx"), "utf-8");
    expect(/\bfixed (top|bottom|inset|right|left)/.test(toast)).toBe(false);
  });

  it("brand di layout dan header HP bidan bukan <h1> (satu h1 per halaman)", () => {
    for (const f of ["app/bidan/layout.tsx", "components/navigation/BidanHeaderMobile.tsx"]) {
      expect(fs.readFileSync(path.join(SRC, f), "utf-8").includes("<h1"), f).toBe(false);
    }
  });

  it("globals.css memuat lantai target sentuh, placeholder berkontras, dan token header HP", () => {
    const css = fs.readFileSync(path.join(SRC, "app/globals.css"), "utf-8");
    expect(css).toContain("(pointer: coarse)");
    expect(css).toContain("::placeholder");
    expect(css).toContain("--tinggi-header-mobile");
  });

  it("fitur Ukuran Teks sudah dihapus total (tanpa sisa nama, komponen, atau cookie)", () => {
    // Kata dirakit agar berkas tes ini sendiri tidak ikut menjadi temuan grep.
    const kata = [
      ["ukuran", "teks"].join("-"),
      ["Ukuran", "Teks"].join(""),
      ["pmb", "ukuran", "teks"].join("_"),
      ["data", "ukuran"].join("-"),
    ];
    const berkas = semuaBerkas(SRC, [".ts", ".tsx", ".css"]);
    const sisa: string[] = [];
    for (const f of berkas) {
      const isi = fs.readFileSync(f, "utf-8");
      if (kata.some((k) => isi.includes(k))) sisa.push(rel(f));
    }
    expect(sisa).toEqual([]);
  });

  it("root layout tidak membaca cookie (rute tidak dipaksa dinamis tanpa alasan)", () => {
    const layout = fs.readFileSync(path.join(SRC, "app/layout.tsx"), "utf-8");
    expect(layout).not.toContain("cookies");
    expect(layout).not.toContain("next/headers");
  });

  it("navigasi HP bidan: tidak ada bar bawah fixed; daftar tujuan satu sumber (NAV_SEMUA)", () => {
    const layout = fs.readFileSync(path.join(SRC, "app/bidan/layout.tsx"), "utf-8");
    const header = fs.readFileSync(path.join(SRC, "components/navigation/BidanHeaderMobile.tsx"), "utf-8");
    const nav = fs.readFileSync(path.join(SRC, "components/navigation/BidanNav.tsx"), "utf-8");
    expect(/\bfixed\b[^"`]*\bbottom-/.test(layout + header + nav)).toBe(false);
    expect(header).toContain("NAV_SEMUA");
    expect(nav).toContain("NAV_SEMUA");
    expect(layout).not.toMatch(/pb-20/);
  });

  it("setiap error boundary memakai PanelGalat bersama (satu implementasi)", () => {
    const boundary = semuaBerkas(SRC, ["error.tsx"]);
    expect(boundary.length).toBeGreaterThanOrEqual(6);
    for (const f of boundary) {
      expect(fs.readFileSync(f, "utf-8"), rel(f)).toContain("PanelGalat");
    }
  });
});
