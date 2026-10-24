import { describe, it, expect } from "vitest";
import { formatNomorRm, parseSearchRm } from "../nomor-rm";

describe("formatNomorRm", () => {
  it("format rmSeq 1 menjadi 00-00-01", () => {
    expect(formatNomorRm(1)).toBe("00-00-01");
  });

  it("format rmSeq 1234 menjadi 00-12-34", () => {
    expect(formatNomorRm(1234)).toBe("00-12-34");
  });

  it("format rmSeq 123456 menjadi 12-34-56", () => {
    expect(formatNomorRm(123456)).toBe("12-34-56");
  });
});

describe("parseSearchRm", () => {
  it("pencarian dengan angka murni '1234' menghasilkan rmSeq 1234", () => {
    expect(parseSearchRm("1234")).toBe(1234);
  });

  it("pencarian dengan nol di depan '001234' menghasilkan rmSeq 1234", () => {
    expect(parseSearchRm("001234")).toBe(1234);
  });

  it("pencarian dengan tanda hubung '00-12-34' menghasilkan rmSeq 1234", () => {
    expect(parseSearchRm("00-12-34")).toBe(1234);
  });

  it("pencarian '1234', '001234', dan '00-12-34' menemukan pasien yang sama (rmSeq 1234)", () => {
    const resA = parseSearchRm("1234");
    const resB = parseSearchRm("001234");
    const resC = parseSearchRm("00-12-34");
    expect(resA).toBe(1234);
    expect(resB).toBe(1234);
    expect(resC).toBe(1234);
    expect(resA).toBe(resB);
    expect(resB).toBe(resC);
  });

  it("pencarian '00-00-01' dan '1' menghasilkan rmSeq 1", () => {
    expect(parseSearchRm("00-00-01")).toBe(1);
    expect(parseSearchRm("1")).toBe(1);
  });

  it("menerima awalan RM seperti 'RM-00-12-34' dan 'RM 1234'", () => {
    expect(parseSearchRm("RM-00-12-34")).toBe(1234);
    expect(parseSearchRm("RM 1234")).toBe(1234);
  });

  it("mengembalikan null untuk pencarian nama atau teks bukan angka", () => {
    expect(parseSearchRm("Siti Aminah")).toBeNull();
    expect(parseSearchRm("")).toBeNull();
    expect(parseSearchRm("   ")).toBeNull();
    expect(parseSearchRm("---")).toBeNull();
  });
});
