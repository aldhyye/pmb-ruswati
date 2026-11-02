/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { requirePasien } from "@/lib/auth";
import { masukAction } from "@/app/(auth)/masuk/actions";

// Mock redirect Next.js
const mockRedirect = vi.fn();
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    mockRedirect(url);
    throw new Error(`REDIRECT:${url}`);
  },
}));

// Mock Supabase server
const mockSignOut = vi.fn();
const mockGetUser = vi.fn();
const mockSignInWithPassword = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn().mockResolvedValue({
    auth: {
      getUser: () => mockGetUser(),
      signOut: () => mockSignOut(),
      signInWithPassword: (params: any) => mockSignInWithPassword(params),
    },
  }),
}));

// Mock Prisma
const mockProfileFindUnique = vi.fn();
const mockProfileUpdate = vi.fn();

vi.mock("@/lib/prisma", () => ({
  prisma: {
    profile: {
      findUnique: (args: any) => mockProfileFindUnique(args),
      update: (args: any) => mockProfileUpdate(args),
    },
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("Prompt 20 & 21 (Bagian B) — Pengerasan Autentikasi & Pencegahan Loop Redirect", () => {
  describe("1. Sinkronisasi Email Gagal Tidak Pernah Menggagalkan requirePasien", () => {
    it("requirePasien tetap berhasil meskipun update email profil melempar error (mis. unique constraint)", async () => {
      mockGetUser.mockResolvedValue({
        data: {
          user: {
            id: "user-123",
            email: "baru@gmail.com",
          },
        },
        error: null,
      });

      mockProfileFindUnique.mockResolvedValue({
        id: "user-123",
        email: "lama@gmail.com",
        role: "PASIEN",
      });

      // Simulasikan update email melempar error (mis. P2002 duplicate email)
      mockProfileUpdate.mockRejectedValue(new Error("Unique constraint failed on email"));

      const auth = await requirePasien();
      expect(auth).toBeDefined();
      expect(auth.user.id).toBe("user-123");
      // Profil tetap dikembalikan dengan data lama tanpa melempar 500
      expect(auth.profile.id).toBe("user-123");
    });
  });

  describe("2. Jalur Pengguna dengan Token Valid tetapi Profile Terhapus", () => {
    it("requirePasien mengalihkan ke /auth/keluar jika Profile terhapus (bukan redirect loop)", async () => {
      mockGetUser.mockResolvedValue({
        data: {
          user: { id: "user-deleted", email: "terhapus@gmail.com" },
        },
        error: null,
      });

      // Profile di database sudah dihapus (null)
      mockProfileFindUnique.mockResolvedValue(null);

      await expect(requirePasien()).rejects.toThrow("REDIRECT:/auth/keluar");
      expect(mockRedirect).toHaveBeenCalledWith("/auth/keluar");
    });

    it("masukAction tidak mengalihkan ke /pasien bila profile null, melainkan signOut dan mengembalikan error", async () => {
      mockSignInWithPassword.mockResolvedValue({
        data: { user: { id: "user-deleted", email: "terhapus@gmail.com" } },
        error: null,
      });
      mockGetUser.mockResolvedValue({
        data: { user: { id: "user-deleted", email: "terhapus@gmail.com" } },
        error: null,
      });

      // Profile tidak ada di database
      mockProfileFindUnique.mockResolvedValue(null);

      const formData = new FormData();
      formData.set("email", "terhapus@gmail.com");
      formData.set("password", "sandi12345");

      const result = await masukAction({}, formData);
      expect(mockSignOut).toHaveBeenCalledTimes(1);
      expect(mockRedirect).not.toHaveBeenCalled();
      expect(result.errors).toBeDefined();
      expect(result.errors?.[0]).toContain("tidak ditemukan atau telah dihapus");
    });
  });
});
