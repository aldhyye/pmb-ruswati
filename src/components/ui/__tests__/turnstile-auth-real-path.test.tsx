// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, cleanup, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { TurnstileRenderOptions } from "@/components/ui/TurnstileWidget";

const { mockSupabase, mockHeaders } = vi.hoisted(() => {
  const mockSupabase = {
    auth: {
      signInWithPassword: vi.fn(),
      signUp: vi.fn(),
      resetPasswordForEmail: vi.fn(),
      getUser: vi.fn(),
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

vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
  useSearchParams: () => new URLSearchParams(),
}));

import MasukPage from "@/app/(auth)/masuk/page";
import DaftarPage from "@/app/(auth)/daftar/page";
import { FormLupaSandi } from "@/app/(auth)/lupa-sandi/_components/form-lupa-sandi";

describe("Prompt 17C — Jalur Nyata TurnstileWidget pada Masuk, Daftar, & Lupa Sandi", () => {
  const originalSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  let capturedOptions: TurnstileRenderOptions | null = null;
  let mockRender: ReturnType<typeof vi.fn>;
  let mockReset: ReturnType<typeof vi.fn>;
  let mockRemove: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    capturedOptions = null;

    mockRender = vi.fn(
      (_container: HTMLElement | string, options: TurnstileRenderOptions) => {
        capturedOptions = options;
        return "widget-turnstile-1";
      },
    );
    mockReset = vi.fn();
    mockRemove = vi.fn();

    window.turnstile = {
      render: mockRender,
      reset: mockReset,
      remove: mockRemove,
    };

    mockHeaders.get.mockImplementation((key: string) => {
      if (key === "host") return "localhost:3000";
      if (key === "x-forwarded-proto") return "http";
      return null;
    });
  });

  afterEach(() => {
    cleanup();
    delete window.turnstile;
    if (originalSiteKey === undefined) {
      delete process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    } else {
      process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = originalSiteKey;
    }
  });

  it("tanpa NEXT_PUBLIC_TURNSTILE_SITE_KEY: widget tidak dirender dan form langsung dikirim tanpa captchaToken", async () => {
    delete process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    mockSupabase.auth.signInWithPassword.mockResolvedValueOnce({
      error: { code: "invalid_credentials", message: "Invalid login credentials" },
    });

    const user = userEvent.setup();
    render(<MasukPage />);

    expect(screen.queryByTestId("turnstile-wrapper")).toBeNull();
    expect(mockRender).not.toHaveBeenCalled();

    const submitBtn = screen.getByRole("button", { name: "Masuk" });
    expect(submitBtn.hasAttribute("disabled")).toBe(false);

    await user.type(screen.getByLabelText("Email"), "pasien@contoh.com");
    await user.type(screen.getByLabelText("Kata Sandi"), "rahasia123");
    await user.click(submitBtn);

    await waitFor(() => {
      expect(mockSupabase.auth.signInWithPassword).toHaveBeenCalledWith({
        email: "pasien@contoh.com",
        password: "rahasia123",
      });
    });

    expect(
      await screen.findByText("Email atau kata sandi salah."),
    ).toBeDefined();
  });

  it("dengan NEXT_PUBLIC_TURNSTILE_SITE_KEY pada Masuk: tombol nonaktif sampai token ada, token diteruskan ke aksi, dan widget di-reset setelah percobaan", async () => {
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = "0x4AAAAAA_site_key_uji";
    mockSupabase.auth.signInWithPassword.mockResolvedValueOnce({
      error: { code: "invalid_credentials", message: "Invalid login credentials" },
    });

    const user = userEvent.setup();
    const { unmount } = render(<MasukPage />);

    expect(mockRender).toHaveBeenCalledTimes(1);
    expect(capturedOptions?.sitekey).toBe("0x4AAAAAA_site_key_uji");
    expect(capturedOptions?.appearance).toBe("interaction-only");

    const submitBtn = screen.getByRole("button", { name: "Masuk" });
    // Sebelum token ada, tombol kirim wajib nonaktif
    expect(submitBtn.hasAttribute("disabled")).toBe(true);

    // Simulasikan callback token dari Cloudflare Turnstile
    act(() => {
      capturedOptions?.callback?.("token-masuk-sekali-pakai-1");
    });

    await waitFor(() => {
      expect(submitBtn.hasAttribute("disabled")).toBe(false);
    });

    await user.type(screen.getByLabelText("Email"), "ibu@contoh.com");
    await user.type(screen.getByLabelText("Kata Sandi"), "sandiSalah123");
    await user.click(submitBtn);

    await waitFor(() => {
      expect(mockSupabase.auth.signInWithPassword).toHaveBeenCalledWith({
        email: "ibu@contoh.com",
        password: "sandiSalah123",
        options: {
          captchaToken: "token-masuk-sekali-pakai-1",
        },
      });
    });

    // Setelah percobaan selesai, widget wajib di-reset dan tombol kembali nonaktif
    await waitFor(() => {
      expect(mockReset).toHaveBeenCalledWith("widget-turnstile-1");
      expect(submitBtn.hasAttribute("disabled")).toBe(true);
    });

    unmount();
    expect(mockRemove).toHaveBeenCalledWith("widget-turnstile-1");
  });

  it("dengan NEXT_PUBLIC_TURNSTILE_SITE_KEY pada Daftar & Lupa Sandi: meneruskan options.captchaToken dan menangani expired-callback", async () => {
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = "0x4AAAAAA_site_key_uji";
    mockSupabase.auth.signUp.mockResolvedValueOnce({
      data: { user: { id: "u-1" }, session: null },
      error: null,
    });

    const user = userEvent.setup();
    const { unmount } = render(<DaftarPage />);

    const daftarBtn = screen.getByRole("button", { name: "Daftar" });
    expect(daftarBtn.hasAttribute("disabled")).toBe(true);

    act(() => {
      capturedOptions?.callback?.("token-daftar-1");
    });
    expect(daftarBtn.hasAttribute("disabled")).toBe(false);

    // Simulasikan token kedaluwarsa sebelum dikirim -> otomatis reset & tombol nonaktif lagi
    act(() => {
      capturedOptions?.["expired-callback"]?.();
    });
    expect(mockReset).toHaveBeenCalledWith("widget-turnstile-1");
    expect(daftarBtn.hasAttribute("disabled")).toBe(true);

    // Token baru diberikan
    act(() => {
      capturedOptions?.callback?.("token-daftar-2");
    });

    await user.type(screen.getByLabelText("Nama Lengkap"), "Ibu Kartini");
    await user.type(screen.getByLabelText("Email"), "kartini@contoh.com");
    await user.type(screen.getByLabelText("Kata Sandi"), "rahasia123");
    await user.click(daftarBtn);

    await waitFor(() => {
      expect(mockSupabase.auth.signUp).toHaveBeenCalledWith({
        email: "kartini@contoh.com",
        password: "rahasia123",
        options: {
          data: { nama: "Ibu Kartini" },
          captchaToken: "token-daftar-2",
        },
      });
    });

    expect(
      await screen.findByText("Periksa email Anda untuk konfirmasi."),
    ).toBeDefined();

    unmount();

    // Uji FormLupaSandi dengan site key
    mockSupabase.auth.resetPasswordForEmail.mockResolvedValueOnce({
      error: null,
    });
    render(<FormLupaSandi />);

    const resetBtn = screen.getByRole("button", {
      name: "Kirim Tautan Pemulihan",
    });
    expect(resetBtn.hasAttribute("disabled")).toBe(true);

    act(() => {
      capturedOptions?.callback?.("token-reset-1");
    });
    expect(resetBtn.hasAttribute("disabled")).toBe(false);

    await user.type(screen.getByLabelText(/Email Akun/i), "kartini@contoh.com");
    await user.click(resetBtn);

    await waitFor(() => {
      expect(mockSupabase.auth.resetPasswordForEmail).toHaveBeenCalledWith(
        "kartini@contoh.com",
        {
          redirectTo: "http://localhost:3000/auth/callback?next=/atur-ulang-sandi",
          captchaToken: "token-reset-1",
        },
      );
    });
  });
});
