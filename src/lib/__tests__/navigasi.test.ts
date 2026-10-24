import { describe, it, expect } from "vitest";
import { denganKembali, bacaKembali, labelKembali } from "../navigasi";

describe("bacaKembali", () => {
  const fallback = "/bidan/pasien";

  it("menerima URL internal yang aman dengan query parameters", () => {
    const input = "/bidan/kunjungan?hal=2&jenis=anc";
    expect(bacaKembali(input, fallback)).toBe("/bidan/kunjungan?hal=2&jenis=anc");
  });

  it("menolak protocol-relative URL (//evil.com)", () => {
    expect(bacaKembali("//evil.com", fallback)).toBe(fallback);
    expect(bacaKembali("//bidan.evil.com", fallback)).toBe(fallback);
  });

  it("menolak URL dengan skema eksternal (https://evil.com)", () => {
    expect(bacaKembali("https://evil.com", fallback)).toBe(fallback);
    expect(bacaKembali("http://evil.com", fallback)).toBe(fallback);
  });

  it("menolak javascript scheme (javascript:alert(1))", () => {
    expect(bacaKembali("javascript:alert(1)", fallback)).toBe(fallback);
  });

  it("menolak rute di luar /bidan (/pasien/x)", () => {
    expect(bacaKembali("/pasien/x", fallback)).toBe(fallback);
    expect(bacaKembali("/auth/login", fallback)).toBe(fallback);
  });

  it("menolak path traversal (/bidan/../x)", () => {
    expect(bacaKembali("/bidan/../x", fallback)).toBe(fallback);
    expect(bacaKembali("/bidan/pasien/../../evil", fallback)).toBe(fallback);
  });

  it("menolak backslash (\\)", () => {
    expect(bacaKembali("/bidan\\evil", fallback)).toBe(fallback);
  });

  it("membersihkan parameter kembali bersarang", () => {
    const nested = "/bidan/kunjungan?hal=2&kembali=/bidan";
    expect(bacaKembali(nested, fallback)).toBe("/bidan/kunjungan?hal=2");

    const singleNested = "/bidan/kunjungan?kembali=/bidan";
    expect(bacaKembali(singleNested, fallback)).toBe("/bidan/kunjungan");
  });

  it("menolak input melebihi 500 karakter", () => {
    const longString = `/bidan/kunjungan?data=${"a".repeat(600)}`;
    expect(bacaKembali(longString, fallback)).toBe(fallback);
  });

  it("menggunakan fallback untuk nilai kosong, null, atau undefined", () => {
    expect(bacaKembali(null, fallback)).toBe(fallback);
    expect(bacaKembali(undefined, fallback)).toBe(fallback);
    expect(bacaKembali("", fallback)).toBe(fallback);
    expect(bacaKembali("   ", fallback)).toBe(fallback);
  });
});

describe("denganKembali", () => {
  it("menambahkan parameter kembali dengan encoding yang tepat", () => {
    const result = denganKembali("/bidan/kunjungan/123", "/bidan/kunjungan?hal=2");
    expect(result).toBe("/bidan/kunjungan/123?kembali=%2Fbidan%2Fkunjungan%3Fhal%3D2");
  });

  it("menambahkan dengan & jika href sudah memiliki query", () => {
    const result = denganKembali("/bidan/kunjungan/123?mode=edit", "/bidan/kunjungan");
    expect(result).toBe("/bidan/kunjungan/123?mode=edit&kembali=%2Fbidan%2Fkunjungan");
  });

  it("membuang kembali bersarang dari alamat asal sebelum di-encode", () => {
    const result = denganKembali(
      "/bidan/kunjungan/123",
      "/bidan/kunjungan?hal=2&kembali=%2Fbidan",
    );
    expect(result).toBe("/bidan/kunjungan/123?kembali=%2Fbidan%2Fkunjungan%3Fhal%3D2");
  });
});

describe("labelKembali", () => {
  it("memberikan label yang tepat sesuai pola URL", () => {
    expect(labelKembali("/bidan")).toBe("Beranda");
    expect(labelKembali("/bidan?toast=sukses")).toBe("Beranda");
    expect(labelKembali("/bidan/kunjungan")).toBe("Register kunjungan");
    expect(labelKembali("/bidan/kunjungan?hal=2&jenis=ANC")).toBe("Register kunjungan");
    expect(labelKembali("/bidan/pasien")).toBe("Daftar pasien");
    expect(labelKembali("/bidan/pasien?q=siti")).toBe("Daftar pasien");
    expect(labelKembali("/bidan/pasien/clx123")).toBe("Riwayat pasien");
    expect(labelKembali("/bidan/pasien/clx123?tab=riwayat")).toBe("Riwayat pasien");
    expect(labelKembali("/bidan/obat")).toBe("Obat");
    expect(labelKembali("/bidan/obat/clx999")).toBe("Obat");
    expect(labelKembali("/bidan/obat/pergerakan")).toBe("Obat");
    expect(labelKembali("/bidan/laporan")).toBe("Kembali");
  });
});
