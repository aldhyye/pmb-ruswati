import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import fs from "fs";
import path from "path";

const { mockTx, mockPrisma, mockCookieStore } = vi.hoisted(() => {
  const mockTx = {
    patient: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      count: vi.fn(),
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
      findMany: vi.fn(),
      create: vi.fn(),
      count: vi.fn(),
    },
    appointment: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
  };

  const mockCookieStore = {
    get: vi.fn(),
    set: vi.fn(),
  };

  return { mockTx, mockPrisma, mockCookieStore };
});

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn().mockResolvedValue(mockCookieStore),
}));

const mockPatientDefault = {
  id: "pat-1",
  userId: "user-1",
  nama: "Siti Rahma",
  jenisKelamin: "PEREMPUAN",
  tanggalLahir: new Date("1998-05-20"),
  aktif: true,
};

vi.mock("@/lib/auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/auth")>();
  return {
    ...actual,
    requirePasien: vi.fn().mockResolvedValue({
      user: { id: "user-1", email: "siti@test.local" },
      profile: { id: "user-1", role: "PASIEN" },
    }),
    requirePasienTertaut: vi.fn().mockImplementation(async () => {
      const activeId = mockCookieStore.get("pasien_aktif_id")?.value;
      if (activeId === "pat-anak") {
        return {
          user: { id: "user-1", email: "siti@test.local" },
          profile: { id: "user-1", role: "PASIEN" },
          patient: {
            id: "pat-anak",
            userId: "user-1",
            nama: "Anak Doni",
            jenisKelamin: "LAKI_LAKI",
            tanggalLahir: new Date("2026-04-01"), // umur 6 bulan
            aktif: true,
          },
        };
      }
      return {
        user: { id: "user-1", email: "siti@test.local" },
        profile: { id: "user-1", role: "PASIEN" },
        patient: mockPatientDefault,
      };
    }),
  };
});

import { buatJanjiPasienAction } from "@/app/pasien/janji/actions";
import { tambahAnggotaKeluargaAction } from "@/app/pasien/keluarga/actions";
import { bookingJanjiSchema, bentukPayloadBooking } from "@/lib/validation/janji";
import { buatBooking } from "@/lib/queries/booking";

describe("portal-real-path-booking - Uji Jalur Nyata Alur Janji dan Integritas Portal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-25T10:00:00+07:00"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("Kontrak Tunggal dan Alur Booking Janji", () => {
    it("menolak jika jenis pelayanan kosong (tanpa memilih di langkah 1)", async () => {
      const formData = new FormData();
      formData.append("tanggal", "2026-10-30");

      const result = await buatJanjiPasienAction({}, formData);

      expect(result.errors).toBeDefined();
      expect(result.errors).toContain("Silakan pilih jenis pelayanan.");
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });

    it("memvalidasi schema secara ketat jika jenis tidak valid", () => {
      const parsed = bookingJanjiSchema.safeParse({
        jenis: "KONSULTASI_LAIN",
        tanggal: "2026-10-30",
      });
      expect(parsed.success).toBe(false);
    });

    it("berhasil membuat janji temu status MENUNGGU dengan payload terisi", async () => {
      mockTx.patient.findUnique.mockResolvedValue(mockPatientDefault);
      mockTx.clinicSetting.findFirst.mockResolvedValue({
        kuotaHarian: 10,
        hariBuka: "1,2,3,4,5,6",
        maksHariBooking: 14,
      });
      mockTx.appointment.count.mockResolvedValue(0);
      mockTx.appointment.findFirst.mockResolvedValue(null);
      mockTx.appointment.create.mockResolvedValue({
        id: "appt-sukses",
        patientId: "pat-1",
        jenis: "ANC",
        tanggal: new Date("2026-10-30"),
        status: "MENUNGGU",
      });

      const payload = bentukPayloadBooking({
        jenis: "ANC",
        tanggal: "2026-10-30",
        keluhan: "Pemeriksaan trimester kedua",
      });

      const res = await buatJanjiPasienAction({}, payload);

      expect(res.success).toBe(true);
      expect(res.message).toBe("Permintaan terkirim. Menunggu konfirmasi bidan.");
    });
  });

  describe("Validasi Kelayakan Pelayanan Klinis di Sisi Server", () => {
    it("menolak ANC untuk pasien laki-laki", async () => {
      mockTx.patient.findUnique.mockResolvedValue({
        id: "pat-pria",
        jenisKelamin: "LAKI_LAKI",
        tanggalLahir: new Date("1995-01-01"),
      });

      await expect(
        buatBooking("pat-pria", "ANC", "2026-10-30"),
      ).rejects.toThrow("Pasien tidak memenuhi kriteria untuk pelayanan ANC.");
    });

    it("menolak Imunisasi untuk anak berusia 3 tahun (> 18 bulan)", async () => {
      mockTx.patient.findUnique.mockResolvedValue({
        id: "pat-anak-3th",
        jenisKelamin: "LAKI_LAKI",
        tanggalLahir: new Date("2023-01-01"), // 3 tahun
      });

      await expect(
        buatBooking("pat-anak-3th", "IMUNISASI", "2026-10-30"),
      ).rejects.toThrow("Pasien tidak memenuhi kriteria untuk pelayanan Imunisasi.");
    });

    it("menolak KB untuk perempuan berusia 14 tahun (< 15 tahun)", async () => {
      mockTx.patient.findUnique.mockResolvedValue({
        id: "pat-remaja-14th",
        jenisKelamin: "PEREMPUAN",
        tanggalLahir: new Date("2012-06-01"), // 14 tahun
      });

      await expect(
        buatBooking("pat-remaja-14th", "KB", "2026-10-30"),
      ).rejects.toThrow("Pasien tidak memenuhi kriteria untuk pelayanan KB.");
    });
  });

  describe("Integritas Portal & Penghapusan Kartu Berobat", () => {
    it("memastikan berkas kartu-berobat.tsx sudah terhapus permanen", () => {
      const filePath = path.join(
        process.cwd(),
        "src/app/pasien/profil/_components/kartu-berobat.tsx",
      );
      expect(fs.existsSync(filePath)).toBe(false);
    });

    it("memastikan tidak ada rujukan kartu berobat di seluruh src/app/pasien", () => {
      const folderPasien = path.join(process.cwd(), "src/app/pasien");
      function checkDir(dir: string) {
        const files = fs.readdirSync(dir);
        for (const file of files) {
          const fullPath = path.join(dir, file);
          const stat = fs.statSync(fullPath);
          if (stat.isDirectory()) {
            checkDir(fullPath);
          } else if (file.endsWith(".tsx") || file.endsWith(".ts")) {
            const content = fs.readFileSync(fullPath, "utf-8");
            expect(content).not.toMatch(/kartu-berobat/i);
            expect(content).not.toMatch(/KartuBerobat/);
          }
        }
      }
      checkDir(folderPasien);
    });
  });

  describe("Batas 6 Anggota Keluarga dan Duplikat Netral", () => {
    it("menolak penambahan anggota jika sudah mencapai 6 pasien", async () => {
      mockTx.patient.count.mockResolvedValue(6);

      const fd = new FormData();
      fd.append("nama", "Adik Baru");
      fd.append("tanggalLahir", "2026-01-01");
      fd.append("jenisKelamin", "PEREMPUAN");
      fd.append("alamat", "Desa Dukuhwaluh");
      fd.append("namaOrangTua", "Ibu Siti");

      const res = await tambahAnggotaKeluargaAction({}, fd);

      expect(res.errors).toContain(
        "Batas maksimal 6 anggota keluarga telah tercapai.",
      );
      expect(mockTx.patient.create).not.toHaveBeenCalled();
    });

    it("menolak duplikat nama dan tanggal lahir dengan pesan netral", async () => {
      mockTx.patient.count.mockResolvedValue(2);
      mockTx.patient.findFirst.mockResolvedValue({
        id: "existing-pat",
        nama: "Siti Rahma",
      });

      const fd = new FormData();
      fd.append("nama", "siti rahma");
      fd.append("tanggalLahir", "1998-05-20");
      fd.append("jenisKelamin", "PEREMPUAN");
      fd.append("alamat", "Desa Dukuhwaluh");

      const res = await tambahAnggotaKeluargaAction({}, fd);

      expect(res.errors).toContain(
        "Data serupa sudah ada. Hubungi bidan untuk menautkan akun Anda.",
      );
      expect(mockTx.patient.create).not.toHaveBeenCalled();
    });
  });
});
