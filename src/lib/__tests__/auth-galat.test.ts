import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  PESAN_GALAT_AUTH,
  PESAN_KONFIRMASI_DAFTAR,
  petaGalatAuthSupabase,
} from "@/lib/auth-galat";

const { mockSupabase, mockHeaders } = vi.hoisted(() => {
  const mockSupabase = {
    auth: {
      signInWithPassword: vi.fn(),
      signUp: vi.fn(),
      resetPasswordForEmail: vi.fn(),
      getUser: vi.fn(),
      updateUser: vi.fn(),
      signOut: vi.fn(),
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

vi.mock("@/lib/prisma", () => ({
  prisma: {
    profile: {
      findUnique: vi.fn(),
    },
  },
}));

vi.mock("next/headers", () => ({
  headers: vi.fn().mockResolvedValue(mockHeaders),
}));

import { masukAction } from "@/app/(auth)/masuk/actions";
import { daftarAction } from "@/app/(auth)/daftar/actions";
import { kirimResetPasswordAction } from "@/app/(auth)/lupa-sandi/actions";
import { aturUlangSandiAction } from "@/app/(auth)/atur-ulang-sandi/actions";

describe("Prompt 17A — Pemetaan Galat Autentikasi Seragam & Anti-Enumerasi", () => {
  const originalSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  beforeEach(() => {
    vi.clearAllMocks();
    delete process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    mockHeaders.get.mockImplementation((key: string) => {
      if (key === "host") return "localhost:3000";
      if (key === "x-forwarded-proto") return "http";
      return null;
    });
  });

  afterEach(() => {
    if (originalSiteKey === undefined) {
      delete process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    } else {
      process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = originalSiteKey;
    }
  });

  describe("Tabel kasus petaGalatAuthSupabase", () => {
    const tabelKasus = [
      {
        nama: "kredensial salah (invalid_credentials)",
        input: { code: "invalid_credentials", message: "Invalid login credentials" },
        expected: PESAN_GALAT_AUTH.KREDENSIAL_SALAH,
      },
      {
        nama: "akun tidak ditemukan (user_not_found) disamakan dengan kredensial salah",
        input: { code: "user_not_found", message: "User not found" },
        expected: PESAN_GALAT_AUTH.KREDENSIAL_SALAH,
      },
      {
        nama: "terlalu banyak percobaan berdasarkan status 429",
        input: { status: 429, message: "Too many requests" },
        expected: PESAN_GALAT_AUTH.RATE_LIMIT,
      },
      {
        nama: "terlalu banyak percobaan berdasarkan kode over_email_send_rate_limit",
        input: {
          code: "over_email_send_rate_limit",
          message: "For security purposes, you can only request this once every 60 seconds",
        },
        expected: PESAN_GALAT_AUTH.RATE_LIMIT,
      },
      {
        nama: "CAPTCHA gagal berdasarkan kode captcha_failed",
        input: {
          code: "captcha_failed",
          message: "captcha verification process failed",
        },
        expected: PESAN_GALAT_AUTH.CAPTCHA_GAGAL,
      },
      {
        nama: "CAPTCHA kedaluwarsa berdasarkan pesan turnstile",
        input: { message: "Cloudflare Turnstile token expired" },
        expected: PESAN_GALAT_AUTH.CAPTCHA_GAGAL,
      },
      {
        nama: "email belum dikonfirmasi (email_not_confirmed)",
        input: { code: "email_not_confirmed", message: "Email not confirmed" },
        expected: PESAN_GALAT_AUTH.EMAIL_BELUM_DIKONFIRMASI,
      },
      {
        nama: "galat internal mentah dipetakan ke pesan kendala umum",
        input: {
          code: "unexpected_failure",
          message: "Database error saving new user rahasia@contoh.com",
        },
        expected: PESAN_GALAT_AUTH.UMUM,
      },
      {
        nama: "objek galat kosong / null",
        input: null,
        expected: PESAN_GALAT_AUTH.UMUM,
      },
    ];

    it.each(tabelKasus)("$nama -> '$expected'", ({ input, expected }) => {
      const hasil = petaGalatAuthSupabase(input);
      expect(hasil).toBe(expected);
      if (input?.message) {
        expect(hasil).not.toContain(input.message);
      }
    });
  });

  describe("Jalur nyata Server Actions: teks mentah tidak pernah sampai ke UI", () => {
    it("masukAction menyamarkan galat kredensial, rate limit, captcha, dan galat mentah", async () => {
      mockSupabase.auth.signInWithPassword.mockResolvedValueOnce({
        error: {
          code: "unexpected_failure",
          message: "FATAL: connection to auth.users failed for ibu@contoh.com",
        },
      });

      const fd = new FormData();
      fd.set("email", "ibu@contoh.com");
      fd.set("password", "rahasia123");

      const res = await masukAction({}, fd);
      expect(res.errors).toEqual([PESAN_GALAT_AUTH.UMUM]);
      expect(JSON.stringify(res)).not.toContain("FATAL");
      expect(JSON.stringify(res)).not.toContain("ibu@contoh.com");
    });

    it("daftarAction tidak membocorkan keberadaan akun saat email sudah terdaftar", async () => {
      // Kasus 1: Supabase mengembalikan kode user_already_exists
      mockSupabase.auth.signUp.mockResolvedValueOnce({
        data: { user: null, session: null },
        error: {
          code: "user_already_exists",
          message: "User already registered",
        },
      });

      const fd1 = new FormData();
      fd1.set("nama", "Siti Aminah");
      fd1.set("email", "terdaftar@contoh.com");
      fd1.set("password", "rahasia123");

      const resExisting = await daftarAction({}, fd1);
      expect(resExisting).toEqual({
        success: true,
        message: PESAN_KONFIRMASI_DAFTAR,
      });

      // Kasus 2: Pendaftaran baru dengan konfirmasi email aktif (session: null)
      mockSupabase.auth.signUp.mockResolvedValueOnce({
        data: { user: { id: "u-1" }, session: null },
        error: null,
      });

      const fd2 = new FormData();
      fd2.set("nama", "Siti Aminah");
      fd2.set("email", "baru@contoh.com");
      fd2.set("password", "rahasia123");

      const resNew = await daftarAction({}, fd2);
      expect(resNew).toEqual(resExisting);

      // Pastikan options.data hanya berisi nama dan TIDAK pernah mengirim role
      expect(mockSupabase.auth.signUp).toHaveBeenCalledWith(
        expect.objectContaining({
          options: expect.objectContaining({
            data: { nama: "Siti Aminah" },
          }),
        }),
      );
      const sentData = mockSupabase.auth.signUp.mock.calls[0][0].options.data;
      expect(sentData).not.toHaveProperty("role");
    });

    it("daftarAction dan aturUlangSandiAction tidak pernah meneruskan error.message mentah ke UI", async () => {
      mockSupabase.auth.signUp.mockResolvedValueOnce({
        data: { user: null, session: null },
        error: {
          code: "weak_password",
          message: "Password should contain at least one special character (raw)",
        },
      });

      const fdDaftar = new FormData();
      fdDaftar.set("nama", "Budi");
      fdDaftar.set("email", "budi@contoh.com");
      fdDaftar.set("password", "rahasia123");

      const resDaftar = await daftarAction({}, fdDaftar);
      expect(resDaftar.errors).toEqual([PESAN_GALAT_AUTH.UMUM]);
      expect(JSON.stringify(resDaftar)).not.toContain("raw");

      mockSupabase.auth.getUser.mockResolvedValueOnce({
        data: { user: { id: "u-1" } },
      });
      mockSupabase.auth.updateUser.mockResolvedValueOnce({
        error: {
          code: "same_password",
          message: "New password should be different from the old password (raw)",
        },
      });

      const fdReset = new FormData();
      fdReset.set("password", "sandiBaru123");
      fdReset.set("konfirmasiPassword", "sandiBaru123");

      const resReset = await aturUlangSandiAction({}, fdReset);
      expect(resReset.errors).toEqual([PESAN_GALAT_AUTH.UMUM]);
      expect(JSON.stringify(resReset)).not.toContain("raw");
    });

    it("kirimResetPasswordAction mengembalikan pesan CAPTCHA seragam bila verifikasi CAPTCHA gagal", async () => {
      mockSupabase.auth.resetPasswordForEmail.mockResolvedValueOnce({
        error: {
          code: "captcha_failed",
          message: "captcha verification process failed",
        },
      });

      const fd = new FormData();
      fd.set("email", "pasien@contoh.com");

      const res = await kirimResetPasswordAction({}, fd);
      expect(res.errors).toEqual([PESAN_GALAT_AUTH.CAPTCHA_GAGAL]);
    });
  });
});
