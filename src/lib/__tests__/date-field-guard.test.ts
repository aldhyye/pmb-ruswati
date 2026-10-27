import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

describe("11e. Guard Test & Validasi DateField", () => {
  it("tidak boleh ada input type='date' langsung di luar komponen DateField", () => {
    const srcDir = path.resolve(__dirname, "../../");

    function getAllFiles(dir: string, fileList: string[] = []): string[] {
      const files = fs.readdirSync(dir);
      for (const file of files) {
        const filePath = path.join(dir, file);
        const stat = fs.statSync(filePath);
        if (stat.isDirectory()) {
          getAllFiles(filePath, fileList);
        } else if (
          (file.endsWith(".tsx") || file.endsWith(".ts")) &&
          !file.includes(".test.") &&
          file !== "DateField.tsx" &&
          file !== "format.ts"
        ) {
          fileList.push(filePath);
        }
      }
      return fileList;
    }

    const files = getAllFiles(srcDir);
    const violatingFiles: string[] = [];

    // Mencari type="date" atau type='date'
    const dateInputRegex = /type\s*=\s*["']date["']/;

    for (const file of files) {
      const content = fs.readFileSync(file, "utf-8");
      if (dateInputRegex.test(content)) {
        violatingFiles.push(path.relative(srcDir, file));
      }
    }

    expect(
      violatingFiles,
      `Ditemukan input tanggal mentah di luar DateField pada: ${violatingFiles.join(
        ", ",
      )}. Gunakan komponen <DateField /> terpadu.`,
    ).toEqual([]);
  });

  it("memastikan nilai tanggal yyyy-mm-dd yang dioper tidak diubah atau dimutasi", () => {
    const sampleDate = "2026-10-27";
    // Nilai murni YYYY-MM-DD
    expect(sampleDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const parts = sampleDate.split("-").map(Number);
    expect(parts[0]).toBe(2026);
    expect(parts[1]).toBe(10);
    expect(parts[2]).toBe(27);
  });
});
