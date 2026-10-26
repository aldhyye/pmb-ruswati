import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  tautkanAkunKePasien,
  lepasTautanAkunPasien,
  cariAkunBelumTertaut,
} from "../akun-pasien";
import type { Profile, Patient } from "@/generated/prisma/client";

const mockTx = {
  profile: {
    findUnique: vi.fn(),
  },
  patient: {
    findUnique: vi.fn(),
    update: vi.fn(),
  },
};

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: vi.fn().mockImplementation((cb: (tx: typeof mockTx) => Promise<unknown>) => cb(mockTx)),
    profile: {
      findMany: vi.fn(),
      count: vi.fn(),
    },
    patient: {
      findUnique: vi.fn(),
      update: vi.fn(),
      findMany: vi.fn(),
    },
  },
}));

import { prisma } from "@/lib/prisma";

describe("akun-pasien - Kueri Penautan Akun Pasien", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("tautkanAkunKePasien", () => {
    it("menolak jika akun berstatus BIDAN (bukan PASIEN)", async () => {
      mockTx.profile.findUnique.mockResolvedValue({
        id: "prof-bidan",
        email: "bidan@pmb.local",
        role: "BIDAN",
        patient: null,
      });

      await expect(
        tautkanAkunKePasien("pat-1", "prof-bidan"),
      ).rejects.toThrow("Hanya akun dengan peran Pasien yang dapat ditautkan");

      expect(mockTx.patient.update).not.toHaveBeenCalled();
    });

    it("mengizinkan akun ditautkan ke pasien kedua (anggota keluarga)", async () => {
      mockTx.profile.findUnique.mockResolvedValue({
        id: "prof-1",
        email: "ibu@pmb.local",
        role: "PASIEN",
      });

      mockTx.patient.findUnique.mockResolvedValue({
        id: "pat-anak",
        userId: null,
      });

      mockTx.patient.update.mockResolvedValue({
        id: "pat-anak",
        userId: "prof-1",
      });

      const res = await tautkanAkunKePasien("pat-anak", "prof-1");
      expect(res.success).toBe(true);
      expect(mockTx.patient.update).toHaveBeenCalledWith({
        where: { id: "pat-anak" },
        data: { userId: "prof-1" },
      });
    });

    it("menolak jika pasien target sudah tertaut ke akun lain (tautan ganda pasien)", async () => {
      mockTx.profile.findUnique.mockResolvedValue({
        id: "prof-1",
        email: "pasien@pmb.local",
        role: "PASIEN",
      });

      mockTx.patient.findUnique.mockResolvedValue({
        id: "pat-1",
        userId: "existing-user-id",
      });

      await expect(
        tautkanAkunKePasien("pat-1", "prof-1"),
      ).rejects.toThrow("Pasien ini sudah ditautkan ke akun lain");

      expect(mockTx.patient.update).not.toHaveBeenCalled();
    });

    it("berhasil menautkan akun PASIEN ke pasien yang belum tertaut", async () => {
      mockTx.profile.findUnique.mockResolvedValue({
        id: "prof-1",
        email: "pasien@pmb.local",
        role: "PASIEN",
      });

      mockTx.patient.findUnique.mockResolvedValue({
        id: "pat-1",
        userId: null,
      });

      mockTx.patient.update.mockResolvedValue({
        id: "pat-1",
        userId: "prof-1",
      });

      const res = await tautkanAkunKePasien("pat-1", "prof-1");
      expect(res.success).toBe(true);
      expect(mockTx.patient.update).toHaveBeenCalledWith({
        where: { id: "pat-1" },
        data: { userId: "prof-1" },
      });
    });
  });

  describe("cariAkunBelumTertaut", () => {
    it("mengembalikan array kosong jika query kurang dari 3 karakter", async () => {
      const res = await cariAkunBelumTertaut("ab");
      expect(res).toEqual([]);
      expect(prisma.profile.findMany).not.toHaveBeenCalled();
    });

    it("mencari akun PASIEN yang patients: { none: {} } dan email sesuai", async () => {
      vi.mocked(prisma.profile.findMany).mockResolvedValue([
        {
          id: "prof-1",
          email: "siti@gmail.com",
          role: "PASIEN",
          createdAt: new Date("2026-01-01"),
        },
      ] as unknown as Profile[]);

      const res = await cariAkunBelumTertaut("siti");
      expect(res).toHaveLength(1);
      expect(prisma.profile.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            role: "PASIEN",
            patients: { none: {} },
            email: {
              contains: "siti",
              mode: "insensitive",
            },
          },
        }),
      );
    });
  });

  describe("lepasTautanAkunPasien", () => {
    it("berhasil melepaskan tautan akun pasien dengan mengubah userId menjadi null", async () => {
      vi.mocked(prisma.patient.findUnique).mockResolvedValue({
        id: "pat-1",
        userId: "prof-1",
      } as unknown as Patient);

      vi.mocked(prisma.patient.update).mockResolvedValue({
        id: "pat-1",
        userId: null,
      } as unknown as Patient);

      const res = await lepasTautanAkunPasien("pat-1");
      expect(res.success).toBe(true);
      expect(prisma.patient.update).toHaveBeenCalledWith({
        where: { id: "pat-1" },
        data: { userId: null },
      });
    });
  });
});
