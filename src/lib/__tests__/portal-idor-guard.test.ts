import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockNotFound, mockPatient, mockPrisma } = vi.hoisted(() => {
  const mockNotFound = vi.fn(() => {
    const err = new Error("NEXT_NOT_FOUND");
    (err as unknown as { digest: string }).digest = "NEXT_NOT_FOUND";
    throw err;
  });

  const mockPatient = {
    id: "patient-own-id",
    userId: "user-123",
    nama: "Siti Rahma",
    rmSeq: 101,
    aktif: true,
  };

  const mockPrisma = {
    medicalRecord: {
      findFirst: vi.fn(),
    },
    appointment: {
      findUnique: vi.fn(),
    },
    patient: {
      update: vi.fn(),
    },
  };

  return { mockNotFound, mockPatient, mockPrisma };
});

vi.mock("next/navigation", () => ({
  notFound: () => mockNotFound(),
  redirect: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requirePasienTertaut: vi.fn().mockResolvedValue({
    user: { id: "user-123", email: "siti@test.local" },
    profile: { id: "user-123", role: "PASIEN" },
    patient: mockPatient,
  }),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

vi.mock("@/lib/queries/booking", () => ({
  ubahStatusBooking: vi.fn(),
}));

import { getDetailRiwayatPasien } from "@/lib/queries/pasien-riwayat";
import { batalkanJanjiPasienAction } from "@/app/pasien/janji/actions";
import { updateKontakPasienAction } from "@/app/pasien/profil/actions";
import { ubahStatusBooking } from "@/lib/queries/booking";

describe("portal-idor-guard - Uji Penjaga Keamanan IDOR Portal Pasien", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Detail Riwayat Pemeriksaan (IDOR)", () => {
    it("kueri SELALU menyertakan kondisi patient.userId = user.id", async () => {
      mockPrisma.medicalRecord.findFirst.mockResolvedValue(null);

      await getDetailRiwayatPasien("record-1", "user-123");

      expect(mockPrisma.medicalRecord.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: "record-1",
            patient: {
              userId: "user-123",
            },
          },
        }),
      );
    });

    it("mengembalikan null jika rekam medis milik pasien lain", async () => {
      // Ketika pasien A meminta id rekam medis milik pasien B, kueri database menghasilkan null
      mockPrisma.medicalRecord.findFirst.mockResolvedValue(null);

      const result = await getDetailRiwayatPasien("record-milik-pasien-b", "user-123");
      expect(result).toBeNull();
    });

    it("hasil kueri detail riwayat tidak memuat kolom catatan internal bidan", async () => {
      mockPrisma.medicalRecord.findFirst.mockResolvedValue({
        id: "record-1",
        tanggal: new Date(),
        jenis: "UMUM",
        keluhan: "Pusing",
        tindakan: "Pemberian obat",
        anc: null,
        imunisasi: null,
        kb: null,
        umum: { diagnosis: "Migrain" },
        obat: [],
      });

      const res = await getDetailRiwayatPasien("record-1", "user-123");
      expect(res).not.toBeNull();
      // Verifikasi tidak ada field catatan
      expect((res as unknown as Record<string, unknown>).catatan).toBeUndefined();

      // Verifikasi select kueri tidak menyertakan catatan
      const callArgs = mockPrisma.medicalRecord.findFirst.mock.calls[0][0];
      expect(callArgs.select.catatan).toBeUndefined();
    });
  });

  describe("Pembatalan Janji Temu (IDOR)", () => {
    it("menolak pembatalan janji temu milik pasien lain dengan notFound() (404)", async () => {
      // Janji temu ada di database, tetapi milik pasien lain (patientId: 'patient-b')
      mockPrisma.appointment.findUnique.mockResolvedValue({
        id: "appt-999",
        patientId: "patient-other-id",
        tanggal: new Date("2026-11-01"),
        status: "MENUNGGU",
      });

      const formData = new FormData();
      formData.append("appointmentId", "appt-999");

      await expect(batalkanJanjiPasienAction(formData)).rejects.toThrow("NEXT_NOT_FOUND");
      expect(mockNotFound).toHaveBeenCalled();
      expect(ubahStatusBooking).not.toHaveBeenCalled();
    });

    it("mengizinkan pembatalan janji temu milik pasien sendiri", async () => {
      mockPrisma.appointment.findUnique.mockResolvedValue({
        id: "appt-123",
        patientId: "patient-own-id", // Sesuai dengan mockPatient.id
        tanggal: new Date("2026-11-01"),
        status: "MENUNGGU",
      });

      const formData = new FormData();
      formData.append("appointmentId", "appt-123");

      await batalkanJanjiPasienAction(formData);
      expect(ubahStatusBooking).toHaveBeenCalledWith("appt-123", "BATAL", "PASIEN");
    });
  });

  describe("Pembaruan Kontak Profil (IDOR)", () => {
    it("hanya memperbarui data pasien yang ditautkan ke akun login", async () => {
      mockPrisma.patient.update.mockResolvedValue({
        id: "patient-own-id",
        alamat: "Jalan Melati No 5",
        telepon: "081234567890",
      });

      const formData = new FormData();
      formData.append("alamat", "Jalan Melati No 5");
      formData.append("telepon", "081234567890");

      const res = await updateKontakPasienAction({}, formData);
      expect(res.success).toBe(true);

      // Pastikan update hanya menargetkan patient.id milik akun login
      expect(mockPrisma.patient.update).toHaveBeenCalledWith({
        where: { id: "patient-own-id" },
        data: {
          alamat: "Jalan Melati No 5",
          telepon: "081234567890",
        },
      });
    });
  });
});
