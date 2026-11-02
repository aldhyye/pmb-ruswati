import { describe, it, expect } from "vitest";
import { sanitasiRedirectPath } from "@/app/auth/callback/route";

describe("Prompt 20b & 21 — Sanitasi Open Redirect di auth callback", () => {
  const fallback = "/atur-ulang-sandi";

  it("mengizinkan relative path lokal yang valid", () => {
    expect(sanitasiRedirectPath("/pasien", fallback)).toBe("/pasien");
    expect(sanitasiRedirectPath("/pasien/profil", fallback)).toBe("/pasien/profil");
    expect(sanitasiRedirectPath("/pasien/profil?pesan=email_diperbarui", fallback)).toBe(
      "/pasien/profil?pesan=email_diperbarui",
    );
    expect(sanitasiRedirectPath("/bidan/pasien/123", fallback)).toBe("/bidan/pasien/123");
  });

  it("menolak URL absolut (http, https, javascript, data)", () => {
    expect(sanitasiRedirectPath("https://evil.com", fallback)).toBe(fallback);
    expect(sanitasiRedirectPath("http://evil.com/test", fallback)).toBe(fallback);
    expect(sanitasiRedirectPath("javascript:alert(document.cookie)", fallback)).toBe(fallback);
    expect(sanitasiRedirectPath("data:text/html,<script>alert(1)</script>", fallback)).toBe(fallback);
  });

  it("menolak protokol protocol-relative // dan backslash bypass", () => {
    expect(sanitasiRedirectPath("//evil.com", fallback)).toBe(fallback);
    expect(sanitasiRedirectPath("//evil.com/test", fallback)).toBe(fallback);
    expect(sanitasiRedirectPath("/\\evil.com", fallback)).toBe(fallback);
    expect(sanitasiRedirectPath("\\\\evil.com", fallback)).toBe(fallback);
    expect(sanitasiRedirectPath("/pasien\\evil.com", fallback)).toBe(fallback);
  });

  it("menolak input non-string, kosong, atau karakter kontrol newline", () => {
    expect(sanitasiRedirectPath("", fallback)).toBe(fallback);
    expect(sanitasiRedirectPath(null, fallback)).toBe(fallback);
    expect(sanitasiRedirectPath(undefined, fallback)).toBe(fallback);
    expect(sanitasiRedirectPath("/pasien\r\nevil.com", fallback)).toBe(fallback);
    expect(sanitasiRedirectPath("/pasien\tpath", fallback)).toBe(fallback);
  });
});

