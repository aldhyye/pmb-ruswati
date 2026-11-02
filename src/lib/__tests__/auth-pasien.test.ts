import { describe, it, expect, vi, beforeEach } from "vitest";

const mockRedirect = vi.fn((url: string) => {
  const error = new Error(`NEXT_REDIRECT: ${url}`);
  (error as unknown as { digest: string }).digest = `NEXT_REDIRECT;replace;${url};307;`;
  throw error;
});

vi.mock("next/navigation", () => ({
  redirect: (url: string) => mockRedirect(url),
}));

const mockGetUser = vi.fn();
vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn().mockResolvedValue({
    auth: {
      getUser: () => mockGetUser(),
    },
  }),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    profile: {
      findUnique: vi.fn(),
    },
    patient: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
    },
  },
}));

import { prisma } from "@/lib/prisma";
import { requirePasien, requirePasienTertaut } from "../auth";

describe("auth-pasien - Helper Akses Portal Pasien", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("requirePasien", () => {
    it("redirect ke /masuk bila pengguna belum login", async () => {
      mockGetUser.mockResolvedValue({ data: { user: null }, error: null });

      await expect(requirePasien()).rejects.toThrow("NEXT_REDIRECT: /masuk");
      expect(mockRedirect).toHaveBeenCalledWith("/masuk");
    });

    it("redirect ke /auth/keluar bila profil tidak ditemukan untuk membersihkan sesi", async () => {
      mockGetUser.mockResolvedValue({
        data: { user: { id: "user-1", email: "user@test.local" } },
        error: null,
      });
      vi.mocked(prisma.profile.findUnique).mockResolvedValue(null);

      await expect(requirePasien()).rejects.toThrow("NEXT_REDIRECT: /auth/keluar");
      expect(mockRedirect).toHaveBeenCalledWith("/auth/keluar");
    });

    it("redirect ke /bidan bila peran adalah BIDAN", async () => {
      mockGetUser.mockResolvedValue({
        data: { user: { id: "bidan-1", email: "bidan@test.local" } },
        error: null,
      });
      vi.mocked(prisma.profile.findUnique).mockResolvedValue({
        id: "bidan-1",
        email: "bidan@test.local",
        role: "BIDAN",
        createdAt: new Date(),
      } as never);

      await expect(requirePasien()).rejects.toThrow("NEXT_REDIRECT: /bidan");
      expect(mockRedirect).toHaveBeenCalledWith("/bidan");
    });

    it("mengembalikan { user, profile } bila peran adalah PASIEN", async () => {
      const mockUser = { id: "pasien-1", email: "pasien@test.local" };
      const mockProfile = {
        id: "pasien-1",
        email: "pasien@test.local",
        role: "PASIEN",
        createdAt: new Date(),
      };
      mockGetUser.mockResolvedValue({ data: { user: mockUser }, error: null });
      vi.mocked(prisma.profile.findUnique).mockResolvedValue(mockProfile as never);

      const result = await requirePasien();
      expect(result.user).toEqual(mockUser);
      expect(result.profile).toEqual(mockProfile);
    });
  });

  describe("requirePasienTertaut", () => {
    it("redirect ke /pasien bila pasien belum tertaut ke rekam medis", async () => {
      const mockUser = { id: "pasien-unlinked", email: "unlinked@test.local" };
      const mockProfile = {
        id: "pasien-unlinked",
        email: "unlinked@test.local",
        role: "PASIEN",
        createdAt: new Date(),
      };
      mockGetUser.mockResolvedValue({ data: { user: mockUser }, error: null });
      vi.mocked(prisma.profile.findUnique).mockResolvedValue(mockProfile as never);
      vi.mocked(prisma.patient.findFirst).mockResolvedValue(null);

      await expect(requirePasienTertaut()).rejects.toThrow("NEXT_REDIRECT: /pasien");
      expect(mockRedirect).toHaveBeenCalledWith("/pasien");
      expect(prisma.patient.findFirst).toHaveBeenCalledWith({
        where: { userId: "pasien-unlinked" },
      });
    });

    it("redirect ke /pasien?status=nonaktif bila rekam medis pasien dinonaktifkan", async () => {
      const mockUser = { id: "pasien-nonaktif", email: "nonaktif@test.local" };
      const mockProfile = {
        id: "pasien-nonaktif",
        email: "nonaktif@test.local",
        role: "PASIEN",
        createdAt: new Date(),
      };
      mockGetUser.mockResolvedValue({ data: { user: mockUser }, error: null });
      vi.mocked(prisma.profile.findUnique).mockResolvedValue(mockProfile as never);
      vi.mocked(prisma.patient.findFirst).mockResolvedValue({
        id: "pat-nonaktif",
        userId: "pasien-nonaktif",
        nama: "Ibu Siti",
        aktif: false,
      } as never);

      await expect(requirePasienTertaut()).rejects.toThrow("NEXT_REDIRECT: /pasien?status=nonaktif");
      expect(mockRedirect).toHaveBeenCalledWith("/pasien?status=nonaktif");
    });

    it("mengembalikan { user, profile, patient } bila pasien tertaut dan aktif", async () => {
      const mockUser = { id: "pasien-active", email: "active@test.local" };
      const mockProfile = {
        id: "pasien-active",
        email: "active@test.local",
        role: "PASIEN",
        createdAt: new Date(),
      };
      const mockPatient = {
        id: "pat-active",
        userId: "pasien-active",
        nama: "Ibu Siti",
        aktif: true,
      };
      mockGetUser.mockResolvedValue({ data: { user: mockUser }, error: null });
      vi.mocked(prisma.profile.findUnique).mockResolvedValue(mockProfile as never);
      vi.mocked(prisma.patient.findFirst).mockResolvedValue(mockPatient as never);

      const result = await requirePasienTertaut();
      expect(result.user).toEqual(mockUser);
      expect(result.profile).toEqual(mockProfile);
      expect(result.patient).toEqual(mockPatient);
    });
  });
});
