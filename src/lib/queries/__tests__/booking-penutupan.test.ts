import { describe, it, expect, vi, beforeEach } from "vitest";
import { parsePureUtcDate } from "@/lib/pregnancy";

const mockAppointmentFindMany = vi.fn();
const mockAppointmentUpdateMany = vi.fn();
const mockMedicalRecordFindMany = vi.fn();

vi.mock("@/lib/prisma", () => ({
  prisma: {
    appointment: {
      findMany: (...args: unknown[]) => mockAppointmentFindMany(...args),
      updateMany: (...args: unknown[]) => mockAppointmentUpdateMany(...args),
    },
    medicalRecord: {
      findMany: (...args: unknown[]) => mockMedicalRecordFindMany(...args),
    },
  },
}));

import {
  tandaiJanjiSelesaiOtomatis,
  tutupJanjiLampau,
  formatDateToJakartaYmd,
  ALASAN_TIDAK_HADIR_OTOMATIS,
  ALASAN_TIDAK_DIPROSES_OTOMATIS,
} from "../booking-penutupan";

describe("booking-penutupan — Penutupan Otomatis Janji Temu (Masalah 1)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAppointmentFindMany.mockResolvedValue([]);
    mockMedicalRecordFindMany.mockResolvedValue([]);
    mockAppointmentUpdateMany.mockResolvedValue({ count: 0 });
  });

  describe("formatDateToJakartaYmd & batas tengah malam WIB", () => {
    it("23:59 WIB (16:59 UTC) tetap tanggal hari itu, 00:01 WIB (17:01 UTC) sudah hari berikutnya", () => {
      const wib2359 = new Date("2026-10-27T16:59:00.000Z"); // 2026-10-27 23:59 WIB
      const wib0001 = new Date("2026-10-27T17:01:00.000Z"); // 2026-10-28 00:01 WIB

      expect(formatDateToJakartaYmd(wib2359)).toBe("2026-10-27");
      expect(formatDateToJakartaYmd(wib0001)).toBe("2026-10-28");
    });
  });

  describe("tandaiJanjiSelesaiOtomatis", () => {
    it("mengubah janji DIKONFIRMASI atau MENUNGGU pasien pada tanggal kunjungan WIB menjadi SELESAI", async () => {
      const txUpdateMany = vi.fn().mockResolvedValue({ count: 1 });
      const tx = { appointment: { updateMany: txUpdateMany } };

      const count = await tandaiJanjiSelesaiOtomatis(
        tx,
        "pat-1",
        parsePureUtcDate("2026-10-28"),
      );

      expect(count).toBe(1);
      expect(txUpdateMany).toHaveBeenCalledWith({
        where: {
          patientId: "pat-1",
          tanggal: parsePureUtcDate("2026-10-28"),
          status: { in: ["DIKONFIRMASI", "MENUNGGU"] },
        },
        data: { status: "SELESAI" },
      });
    });

    it("menangani batas tengah malam WIB 23:59 dan 00:01 secara akurat dari timestamp UTC", async () => {
      const txUpdateMany = vi.fn().mockResolvedValue({ count: 1 });
      const tx = { appointment: { updateMany: txUpdateMany } };

      // 2026-10-27 23:59 WIB -> 2026-10-27
      await tandaiJanjiSelesaiOtomatis(
        tx,
        "pat-1",
        new Date("2026-10-27T16:59:00.000Z"),
      );
      expect(txUpdateMany).toHaveBeenLastCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            tanggal: parsePureUtcDate("2026-10-27"),
          }),
        }),
      );

      // 2026-10-28 00:01 WIB -> 2026-10-28
      await tandaiJanjiSelesaiOtomatis(
        tx,
        "pat-1",
        new Date("2026-10-27T17:01:00.000Z"),
      );
      expect(txUpdateMany).toHaveBeenLastCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            tanggal: parsePureUtcDate("2026-10-28"),
          }),
        }),
      );
    });
  });

  describe("tutupJanjiLampau", () => {
    it("menutup DIKONFIRMASI dengan kunjungan -> SELESAI, tanpa kunjungan -> BATAL tidak hadir, MENUNGGU -> BATAL tidak diproses", async () => {
      const now = new Date("2026-10-28T03:00:00.000Z"); // 2026-10-28 10:00 WIB

      mockAppointmentFindMany.mockResolvedValue([
        { id: "appt-hadir", patientId: "pat-1", tanggal: parsePureUtcDate("2026-10-27") },
        { id: "appt-absen", patientId: "pat-2", tanggal: parsePureUtcDate("2026-10-27") },
      ]);

      // pat-1 berkunjung pada 2026-10-27 pukul 23:59 WIB; pat-2 baru berkunjung 2026-10-28 pukul 00:01 WIB (beda hari!)
      mockMedicalRecordFindMany.mockResolvedValue([
        { patientId: "pat-1", tanggal: new Date("2026-10-27T16:59:00.000Z") },
        { patientId: "pat-2", tanggal: new Date("2026-10-27T17:01:00.000Z") },
      ]);

      mockAppointmentUpdateMany
        .mockResolvedValueOnce({ count: 1 }) // SELESAI
        .mockResolvedValueOnce({ count: 1 }) // BATAL tidak hadir
        .mockResolvedValueOnce({ count: 2 }); // BATAL menunggu

      const res = await tutupJanjiLampau(now);

      expect(res).toEqual({
        selesai: 1,
        batalTidakHadir: 1,
        batalTidakDiproses: 2,
      });

      expect(mockAppointmentUpdateMany).toHaveBeenNthCalledWith(1, {
        where: { id: { in: ["appt-hadir"] }, status: "DIKONFIRMASI" },
        data: { status: "SELESAI" },
      });

      expect(mockAppointmentUpdateMany).toHaveBeenNthCalledWith(2, {
        where: { id: { in: ["appt-absen"] }, status: "DIKONFIRMASI" },
        data: { status: "BATAL", alasanTolak: ALASAN_TIDAK_HADIR_OTOMATIS },
      });

      expect(mockAppointmentUpdateMany).toHaveBeenNthCalledWith(3, {
        where: { tanggal: { lt: parsePureUtcDate("2026-10-28") }, status: "MENUNGGU" },
        data: { status: "BATAL", alasanTolak: ALASAN_TIDAK_DIPROSES_OTOMATIS },
      });
    });

    it("batas tengah malam WIB: pada 23:59 WIB hari 27 belum menutup tanggal 27; pada 00:01 WIB hari 28 mulai menutup tanggal 27", async () => {
      // 2026-10-27 23:59 WIB -> batas lt adalah 2026-10-27
      await tutupJanjiLampau(new Date("2026-10-27T16:59:00.000Z"));
      expect(mockAppointmentFindMany).toHaveBeenLastCalledWith(
        expect.objectContaining({
          where: { tanggal: { lt: parsePureUtcDate("2026-10-27") }, status: "DIKONFIRMASI" },
        }),
      );

      // 2026-10-28 00:01 WIB -> batas lt adalah 2026-10-28 (tanggal 27 sudah lampau)
      await tutupJanjiLampau(new Date("2026-10-27T17:01:00.000Z"));
      expect(mockAppointmentFindMany).toHaveBeenLastCalledWith(
        expect.objectContaining({
          where: { tanggal: { lt: parsePureUtcDate("2026-10-28") }, status: "DIKONFIRMASI" },
        }),
      );
    });

    it("idempotent: pemanggilan kedua setelah seluruh janji lampau ditutup tidak mengubah baris apa pun", async () => {
      const now = new Date("2026-10-28T01:00:00.000Z");

      // Panggilan pertama: ada 1 janji menunggu lampau
      mockAppointmentFindMany.mockResolvedValueOnce([]);
      mockAppointmentUpdateMany.mockResolvedValueOnce({ count: 1 });
      const first = await tutupJanjiLampau(now);
      expect(first).toEqual({ selesai: 0, batalTidakHadir: 0, batalTidakDiproses: 1 });

      // Panggilan kedua: semua sudah tertutup (0 baris)
      mockAppointmentFindMany.mockResolvedValueOnce([]);
      mockAppointmentUpdateMany.mockResolvedValueOnce({ count: 0 });
      const second = await tutupJanjiLampau(now);
      expect(second).toEqual({ selesai: 0, batalTidakHadir: 0, batalTidakDiproses: 0 });
    });
  });
});
