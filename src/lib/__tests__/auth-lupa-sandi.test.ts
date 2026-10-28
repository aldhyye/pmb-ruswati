import { describe, it, expect, vi, beforeEach } from "vitest";
import { lupaSandiSchema, aturUlangSandiSchema } from "@/lib/validation/auth";

const { mockSupabase, mockHeaders } = vi.hoisted(() => {
  const mockSupabase = {
    auth: {
      resetPasswordForEmail: vi.fn(),
      getUser: vi.fn(),
      updateUser: vi.fn(),
      signOut: vi.fn(),
      exchangeCodeForSession: vi.fn(),
    },
  };
  const mockHeaders = {
    get: vi.fn(),
  };
  return { mockSupabase, mockHeaders };
});

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn().mockResolvedValue(mockSupabase),
}));

vi.mock("next/headers", () => ({
  headers: vi.fn().mockResolvedValue(mockHeaders),
  cookies: vi.fn().mockResolvedValue({
    getAll: vi.fn().mockReturnValue([]),
    set: vi.fn(),
  }),
}));

import { kirimResetPasswordAction } from "@/app/(auth)/lupa-sandi/actions";
import { aturUlangSandiAction } from "@/app/(auth)/atur-ulang-sandi/actions";
import { GET as authCallbackGet } from "@/app/auth/callback/route";

describe("11b. Validasi & Alur Lupa Kata Sandi", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockHeaders.get.mockImplementation((key: string) => {
      if (key === "host") return "localhost:3000";
      if (key === "x-forwarded-proto") return "http";
      return null;
    });
  });

  describe("Skema Validasi lupaSandiSchema & aturUlangSandiSchema", () => {
    it("lupaSandiSchema: validasi format email", () => {
      expect(lupaSandiSchema.safeParse({ email: "pasien@contoh.com" }).success).toBe(true);
      expect(lupaSandiSchema.safeParse({ email: "" }).success).toBe(false);
      expect(lupaSandiSchema.safeParse({ email: "bukan-email" }).success).toBe(false);
    });

    it("aturUlangSandiSchema: aturan sandi minimal 8 karakter dan konfirmasi wajib cocok", () => {
      // Kurang dari 8 karakter
      expect(
        aturUlangSandiSchema.safeParse({
          password: "pendek",
          konfirmasiPassword: "pendek",
        }).success,
      ).toBe(false);

      // Konfirmasi tidak cocok
      const mismatch = aturUlangSandiSchema.safeParse({
        password: "password123",
        konfirmasiPassword: "password999",
      });
      expect(mismatch.success).toBe(false);
      if (!mismatch.success) {
        expect(mismatch.error.flatten().fieldErrors.konfirmasiPassword?.[0]).toBe(
          "Konfirmasi kata sandi tidak cocok.",
        );
      }

      // Valid
      expect(
        aturUlangSandiSchema.safeParse({
          password: "password123",
          konfirmasiPassword: "password123",
        }).success,
      ).toBe(true);
    });
  });

  describe("kirimResetPasswordAction", () => {
    it("mengembalikan pesan netral berhasil jika permintaan terkirim", async () => {
      mockSupabase.auth.resetPasswordForEmail.mockResolvedValue({ error: null });

      const formData = new FormData();
      formData.set("email", "ada@contoh.com");

      const res = await kirimResetPasswordAction({}, formData);
      expect(res.success).toBe(true);
      expect(res.message).toContain("Jika email terdaftar");
      expect(mockSupabase.auth.resetPasswordForEmail).toHaveBeenCalledWith(
        "ada@contoh.com",
        expect.objectContaining({
          redirectTo: "http://localhost:3000/auth/callback?next=/atur-ulang-sandi",
        }),
      );
    });

    it("menangani error rate limit dengan pesan ramah bahasa Indonesia", async () => {
      mockSupabase.auth.resetPasswordForEmail.mockResolvedValue({
        error: { status: 429, message: "For security purposes, you can only request this once every 60 seconds" },
      });

      const formData = new FormData();
      formData.set("email", "spam@contoh.com");

      const res = await kirimResetPasswordAction({}, formData);
      expect(res.success).toBeUndefined();
      expect(res.errors?.[0]).toBe("Terlalu banyak percobaan. Coba lagi beberapa menit lagi.");
    });
  });

  describe("aturUlangSandiAction", () => {
    it("menolak pembaruan jika tidak ada sesi pemulihan aktif", async () => {
      mockSupabase.auth.getUser.mockResolvedValue({ data: { user: null } });

      const formData = new FormData();
      formData.set("password", "sandiBaru123");
      formData.set("konfirmasiPassword", "sandiBaru123");

      const res = await aturUlangSandiAction({}, formData);
      expect(res.errors?.[0]).toContain("Sesi pemulihan kata sandi tidak valid atau telah kedaluwarsa");
    });
  });

  describe("Auth Callback PKCE Route Handler", () => {
    it("menukar kode dengan sesi dan mengarahkan ke internal safeNext", async () => {
      mockSupabase.auth.exchangeCodeForSession.mockResolvedValue({ error: null });

      const request = new Request("http://localhost:3000/auth/callback?code=pkce123&next=/atur-ulang-sandi");
      const response = await authCallbackGet(request);

      expect(response.status).toBe(307);
      expect(response.headers.get("Location")).toBe("http://localhost:3000/atur-ulang-sandi");
      expect(mockSupabase.auth.exchangeCodeForSession).toHaveBeenCalledWith("pkce123");
    });

    it("mencegah open redirect ketika parameter next berisi domain eksternal", async () => {
      mockSupabase.auth.exchangeCodeForSession.mockResolvedValue({ error: null });

      const request = new Request("http://localhost:3000/auth/callback?code=pkce123&next=https://evil.com");
      const response = await authCallbackGet(request);

      expect(response.status).toBe(307);
      // Dialihkan ke /atur-ulang-sandi internal, bukan ke evil.com
      expect(response.headers.get("Location")).toBe("http://localhost:3000/atur-ulang-sandi");
    });

    it("mengarahkan ke /lupa-sandi dengan pesan sesi_habis jika kode tidak valid", async () => {
      mockSupabase.auth.exchangeCodeForSession.mockResolvedValue({
        error: { message: "Invalid code" },
      });

      const request = new Request("http://localhost:3000/auth/callback?code=invalid");
      const response = await authCallbackGet(request);

      expect(response.status).toBe(307);
      expect(response.headers.get("Location")).toBe("http://localhost:3000/lupa-sandi?pesan=sesi_habis");
    });
  });
});
