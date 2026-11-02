/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  editGeneralVisitQuery,
  editKbVisitQuery,
  DataSudahBerubahError,
} from "@/lib/queries/edit-kunjungan";

// Mock prisma
vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: vi.fn(async (callback: any) => callback(mockTx)),
  },
}));

let mockTx: any;

beforeEach(() => {
  vi.clearAllMocks();
  mockTx = {
    medicalRecord: { findUnique: vi.fn(), update: vi.fn() },
    medicalRecordRevision: { create: vi.fn().mockResolvedValue({ id: "rev-1" }) },
    recordMedicine: { findMany: vi.fn().mockResolvedValue([]) },
  };
});

describe("Prompt 21 — Edit Kunjungan & Revisi", () => {
  describe("1. Validasi Kepemilikan (IDOR) & Tabrakan updatedAt", () => {
    it("menolak jika recordId bukan milik patientId pada alamat", async () => {
      mockTx.medicalRecord.findUnique.mockResolvedValue({
        id: "rec-1",
        patientId: "patient-asli",
        updatedAt: new Date("2026-11-01T10:00:00.000Z"),
      });

      await expect(
        editGeneralVisitQuery({
          patientId: "patient-lain",
          recordId: "rec-1",
          diubahOlehId: "bidan-1",
          parsedData: { tanggalKunjungan: "2026-11-02", keluhan: "Pusing", medicines: [] },
          kunjunganDate: new Date("2026-11-02"),
          validMedicines: [],
        }),
      ).rejects.toThrow("Rekam medis kunjungan tidak ditemukan.");
    });

    it("menolak jika updatedAt berbeda (pencegahan tabrakan)", async () => {
      mockTx.medicalRecord.findUnique.mockResolvedValue({
        id: "rec-1",
        patientId: "patient-1",
        updatedAt: new Date("2026-11-01T12:00:00.000Z"),
      });

      await expect(
        editGeneralVisitQuery({
          patientId: "patient-1",
          recordId: "rec-1",
          diubahOlehId: "bidan-1",
          terakhirDiperbarui: "2026-11-01T10:00:00.000Z",
          parsedData: { tanggalKunjungan: "2026-11-02", keluhan: "Pusing", medicines: [] },
          kunjunganDate: new Date("2026-11-02"),
          validMedicines: [],
        }),
      ).rejects.toThrow(DataSudahBerubahError);
    });
  });

  describe("2. Edit Kunjungan & Pembuatan Revisi", () => {
    it("menyimpan nilai baru dan membuat revisi dengan snapshot data lama", async () => {
      const oldDate = new Date("2026-11-01T10:00:00.000Z");
      mockTx.medicalRecord.findUnique.mockResolvedValue({
        id: "rec-1",
        patientId: "patient-1",
        jenis: "UMUM",
        tanggal: oldDate,
        keluhan: "Batuk pilek",
        tindakan: "Observasi",
        catatan: null,
        updatedAt: oldDate,
        umum: { sistolik: 110, diastolik: 70, diagnosis: "ISPA" },
        obat: [],
      });

      const res = await editGeneralVisitQuery({
        patientId: "patient-1",
        recordId: "rec-1",
        diubahOlehId: "bidan-1",
        alasanKoreksi: "Koreksi diagnosis dan tensi",
        terakhirDiperbarui: oldDate.toISOString(),
        parsedData: {
          tanggalKunjungan: "2026-11-01",
          keluhan: "Batuk pilek berat",
          sistolik: 120,
          diastolik: 80,
          diagnosis: "Faringitis akut",
          medicines: [],
        },
        kunjunganDate: oldDate,
        validMedicines: [],
      });

      expect(res.success).toBe(true);
      expect(res.noChange).toBe(false);
      expect(mockTx.medicalRecordRevision.create).toHaveBeenCalledTimes(1);
      const revCall = mockTx.medicalRecordRevision.create.mock.calls[0][0];
      expect(revCall.data.recordId).toBe("rec-1");
      expect(revCall.data.diubahOlehId).toBe("bidan-1");
      expect(revCall.data.alasan).toBe("Koreksi diagnosis dan tensi");
      expect(revCall.data.snapshotSebelum.keluhan).toBe("Batuk pilek");
      expect(revCall.data.snapshotSebelum.umum.sistolik).toBe(110);
      expect(mockTx.medicalRecord.update).toHaveBeenCalledTimes(1);
    });

    it("tidak membuat revisi jika data sama persis (tanpa perubahan)", async () => {
      const oldDate = new Date("2026-11-01T10:00:00.000Z");
      mockTx.medicalRecord.findUnique.mockResolvedValue({
        id: "rec-1",
        patientId: "patient-1",
        jenis: "KB",
        tanggal: oldDate,
        keluhan: "Kontrol rutin",
        catatan: null,
        updatedAt: oldDate,
        kb: {
          metode: "Suntik 3 bulan",
          statusAkseptor: "ULANG",
          sistolik: 120,
          diastolik: 80,
          tanggalKembali: new Date("2026-12-01"),
          dipastikanTidakHamil: true,
        },
      });

      const res = await editKbVisitQuery({
        patientId: "patient-1",
        recordId: "rec-1",
        diubahOlehId: "bidan-1",
        terakhirDiperbarui: oldDate.toISOString(),
        parsedData: {
          tanggalKunjungan: "2026-11-01",
          keluhan: "Kontrol rutin",
          metode: "Suntik 3 bulan",
          statusAkseptor: "ULANG",
          hphtTerakhir: undefined,
          sistolik: 120,
          diastolik: 80,
          tanggalKembali: "2026-12-01",
          dipastikanTidakHamil: true,
        },
        kunjunganDate: oldDate,
        tanggalKembaliDate: new Date("2026-12-01"),
        hphtTerakhirDate: null,
      });

      expect(res.success).toBe(true);
      expect(res.noChange).toBe(true);
      expect(mockTx.medicalRecordRevision.create).not.toHaveBeenCalled();
      expect(mockTx.medicalRecord.update).not.toHaveBeenCalled();
    });
  });
});
