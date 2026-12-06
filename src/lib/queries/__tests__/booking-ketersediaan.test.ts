import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { parsePureUtcDate } from "@/lib/pregnancy";

const mockClosureFindMany = vi.fn();
const mockAppointmentGroupBy = vi.fn();

vi.mock("@/lib/prisma", () => ({
  prisma: {
    clinicClosure: {
      findMany: (...args: unknown[]) => mockClosureFindMany(...args),
    },
    appointment: {
      groupBy: (...args: unknown[]) => mockAppointmentGroupBy(...args),
    },
  },
}));

import { ketersediaanTanggal } from "../booking-ketersediaan";

describe("ketersediaanTanggal — Kursi Pasti & Daftar Tunggu", () => {
  const setting = {
    id: 1,
    kuotaHarian: 3,
    hariBuka: "1,2,3,4,5,6",
    maksHariBooking: 14,
    noWhatsapp: null,
    alamatPraktik: null,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    // Senin, 26 Okt 2026 10:00 WIB
    vi.setSystemTime(new Date("2026-10-26T03:00:00.000Z"));
    mockClosureFindMany.mockResolvedValue([]);
    mockAppointmentGroupBy.mockResolvedValue([]);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("membedakan kursi pasti (DIKONFIRMASI+SELESAI), daftar tunggu (MENUNGGU), dan penuh", async () => {
    // 2026-10-27: 1 DIKONFIRMASI + 1 MENUNGGU (total 2 < 3) -> buka normal, sisa 1
    // 2026-10-28: 0 DIKONFIRMASI + 3 MENUNGGU (total 3 >= 3, < 6) -> daftarTunggu: true, sisaDaftarTunggu: 3
    // 2026-10-29: 2 DIKONFIRMASI + 1 SELESAI (kursi pasti = 3 == kuota) -> penuh (buka: false)
    // 2026-10-30: 1 DIKONFIRMASI + 5 MENUNGGU (total 6 == kuota + 3) -> penuh (buka: false)
    mockAppointmentGroupBy.mockResolvedValue([
      { tanggal: parsePureUtcDate("2026-10-27"), status: "DIKONFIRMASI", _count: { id: 1 } },
      { tanggal: parsePureUtcDate("2026-10-27"), status: "MENUNGGU", _count: { id: 1 } },
      { tanggal: parsePureUtcDate("2026-10-28"), status: "MENUNGGU", _count: { id: 3 } },
      { tanggal: parsePureUtcDate("2026-10-29"), status: "DIKONFIRMASI", _count: { id: 2 } },
      { tanggal: parsePureUtcDate("2026-10-29"), status: "SELESAI", _count: { id: 1 } },
      { tanggal: parsePureUtcDate("2026-10-30"), status: "DIKONFIRMASI", _count: { id: 1 } },
      { tanggal: parsePureUtcDate("2026-10-30"), status: "MENUNGGU", _count: { id: 5 } },
    ]);

    const res = await ketersediaanTanggal(
      ["2026-10-27", "2026-10-28", "2026-10-29", "2026-10-30"],
      setting,
    );

    expect(res[0]).toMatchObject({
      tanggal: "2026-10-27",
      buka: true,
      daftarTunggu: false,
      sisa: 1,
      terkonfirmasi: 1,
      menunggu: 1,
    });

    expect(res[1]).toMatchObject({
      tanggal: "2026-10-28",
      buka: true,
      daftarTunggu: true,
      sisa: 0,
      sisaDaftarTunggu: 3,
      terkonfirmasi: 0,
      menunggu: 3,
    });

    expect(res[2]).toMatchObject({
      tanggal: "2026-10-29",
      buka: false,
      daftarTunggu: false,
      sisa: 0,
      terkonfirmasi: 3,
      menunggu: 0,
    });
    expect(res[2].alasanTutup).toContain("penuh");

    expect(res[3]).toMatchObject({
      tanggal: "2026-10-30",
      buka: false,
      daftarTunggu: false,
      sisa: 0,
      terkonfirmasi: 1,
      menunggu: 5,
    });
    expect(res[3].alasanTutup).toContain("penuh");
  });
});
