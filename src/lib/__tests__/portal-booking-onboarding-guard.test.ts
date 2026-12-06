import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const { mockTx, mockPrisma } = vi.hoisted(() => {
  const mockTx = {
    patient: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
    },
    $executeRaw: vi.fn(),
    clinicSetting: {
      findFirst: vi.fn(),
    },
    clinicClosure: {
      findUnique: vi.fn(),
    },
    appointment: {
      count: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
    },
  };

  const mockPrisma = {
    $transaction: vi.fn().mockImplementation((cb: (tx: typeof mockTx) => Promise<unknown>) => cb(mockTx)),
    patient: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
    },
    appointment: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
  };

  return { mockTx, mockPrisma };
});

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requirePasien: vi.fn().mockResolvedValue({
    user: { id: "user-123", email: "user@test.local" },
    profile: { id: "user-123", role: "PASIEN" },
  }),
}));

import { buatPasienBaruAction } from "@/app/pasien/actions";
import { buatBooking } from "@/lib/queries/booking";
import { transisiStatus } from "@/lib/booking/aturan";

describe("portal-booking-onboarding-guard - Uji Penjaga Onboarding & Booking Portal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Formulir 'Saya Pasien Baru'", () => {
    it("menolak dan mengembalikan pesan netral jika ada duplikat nama dan tanggal lahir", async () => {
      // Panggilan 1 (cek akun sudah punya pasien): null
      // Panggilan 2 (cek duplikat nama + tgl lahir): ada duplikat
      mockTx.patient.findFirst
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({
          id: "existing-patient-id",
          nama: "Siti Rahma",
          tanggalLahir: new Date("1995-05-10"),
        });

      const formData = new FormData();
      formData.append("nama", "siti rahma"); // case-insensitive
      formData.append("tanggalLahir", "1995-05-10");
      formData.append("jenisKelamin", "PEREMPUAN");
      formData.append("alamat", "Desa Dukuhwaluh");
      formData.append("telepon", "081234567890");

      const res = await buatPasienBaruAction({}, formData);

      expect(res.errors).toContain(
        "Data serupa sudah ada. Hubungi bidan untuk menautkan akun Anda.",
      );
      // Memastikan tidak membuat pasien baru di database
      expect(mockTx.patient.create).not.toHaveBeenCalled();
    });

    it("menolak pembuatan jika akun sudah terhubung dengan data pasien", async () => {
      mockTx.patient.findFirst.mockResolvedValue({
        id: "pat-already-created",
        userId: "user-123",
      });

      const formData = new FormData();
      formData.append("nama", "Dewi Sartika");
      formData.append("tanggalLahir", "1998-02-14");
      formData.append("jenisKelamin", "PEREMPUAN");
      formData.append("alamat", "Desa Ledug");

      const res = await buatPasienBaruAction({}, formData);

      expect(res.errors).toContain(
        "Akun Anda sudah terhubung dengan data pasien.",
      );
      expect(mockTx.patient.create).not.toHaveBeenCalled();
    });

    it("mewajibkan nama orang tua bila umur pasien di bawah 5 tahun (balita)", async () => {
      mockTx.patient.findUnique.mockResolvedValue(null);

      const formData = new FormData();
      formData.append("nama", "Bayi Arka");
      formData.append("tanggalLahir", "2024-01-01"); // Umur < 5 tahun
      formData.append("jenisKelamin", "LAKI_LAKI");
      formData.append("alamat", "Desa Dukuhwaluh");
      formData.append("telepon", "081234567890");
      // namaOrangTua sengaja dikosongkan

      const res = await buatPasienBaruAction({}, formData);

      expect(res.fieldErrors?.namaOrangTua).toBeDefined();
      expect(res.fieldErrors?.namaOrangTua?.[0]).toContain(
        "Nama orang tua atau wali wajib diisi",
      );
      expect(mockTx.patient.create).not.toHaveBeenCalled();
    });
  });

  describe("Booking Janji Temu dari Portal", () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-10-25T10:00:00+07:00"));
      mockTx.patient.findUnique.mockResolvedValue({
        id: "patient-1",
        jenisKelamin: "PEREMPUAN",
        tanggalLahir: new Date("1995-05-15"),
      });
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("menolak booking jika pasien sudah memiliki janji temu aktif pada tanggal yang sama", async () => {
      mockTx.clinicSetting.findFirst.mockResolvedValue({
        kuotaHarian: 10,
        hariBuka: "1,2,3,4,5,6",
        maksHariBooking: 14,
      });
      mockTx.appointment.count.mockResolvedValue(0);

      // Sudah ada janji aktif tanggal itu
      mockTx.appointment.findFirst.mockResolvedValue({
        id: "existing-appt",
        patientId: "patient-1",
        tanggal: new Date("2026-10-30"),
        status: "MENUNGGU",
      });

      await expect(
        buatBooking("patient-1", "UMUM", "2026-10-30"),
      ).rejects.toThrow("Pasien sudah memiliki janji temu aktif pada tanggal ini.");
    });

    it("menolak booking jika pasien sudah memiliki batas maksimal 3 janji aktif mendatang", async () => {
      mockTx.clinicSetting.findFirst.mockResolvedValue({
        kuotaHarian: 10,
        hariBuka: "1,2,3,4,5,6",
        maksHariBooking: 14,
      });
      mockTx.appointment.count
        .mockResolvedValueOnce(0) // terkonfirmasi = 0
        .mockResolvedValueOnce(0) // menunggu = 0
        .mockResolvedValueOnce(3); // activeCount pasien = 3
      mockTx.appointment.findFirst.mockResolvedValue(null);

      await expect(
        buatBooking("patient-1", "UMUM", "2026-10-30"),
      ).rejects.toThrow(
        "Pasien sudah memiliki batas maksimal 3 janji temu aktif mendatang.",
      );
    });

    it("berhasil membuat janji temu baru dengan status MENUNGGU dan jenis", async () => {
      mockTx.clinicSetting.findFirst.mockResolvedValue({
        kuotaHarian: 10,
        hariBuka: "1,2,3,4,5,6",
        maksHariBooking: 14,
      });
      mockTx.appointment.count
        .mockResolvedValueOnce(1) // terkonfirmasi = 1
        .mockResolvedValueOnce(0) // menunggu = 0
        .mockResolvedValueOnce(1); // activeCount pasien = 1
      mockTx.appointment.findFirst.mockResolvedValue(null);

      mockTx.appointment.create.mockResolvedValue({
        id: "appt-new",
        patientId: "patient-1",
        jenis: "UMUM",
        tanggal: new Date("2026-10-30"),
        status: "MENUNGGU",
      });

      const res = await buatBooking("patient-1", "UMUM", "2026-10-30", "Periksa tensi");

      expect(res.status).toBe("MENUNGGU");
      expect(mockTx.appointment.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            patientId: "patient-1",
            jenis: "UMUM",
            status: "MENUNGGU",
            keluhan: "Periksa tensi",
          }),
        }),
      );
    });

    it("menolak pembatalan oleh pasien pada hari-H atau tanggal lampau", () => {
      const hasil = transisiStatus("MENUNGGU", "BATAL", "PASIEN", {
        tanggal: "2026-10-26",
        hariIni: "2026-10-26", // hari yang sama (hari-H)
      });

      expect(hasil.ok).toBe(false);
      if (!hasil.ok) {
        expect(hasil.alasan).toBe("BATAL_HARI_H");
        expect(hasil.pesan).toContain("paling lambat H-1");
      }
    });

    it("mengizinkan pembatalan oleh pasien sebelum hari kunjungan (H-1 atau lebih)", () => {
      const hasil = transisiStatus("MENUNGGU", "BATAL", "PASIEN", {
        tanggal: "2026-10-28",
        hariIni: "2026-10-26", // H+2
      });

      expect(hasil.ok).toBe(true);
    });
  });
});
