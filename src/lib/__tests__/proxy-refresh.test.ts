import { beforeAll, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { adalahRutePublik, proxy } from "@/proxy";

function toBase64Url(input: string | Uint8Array): string {
  const buf =
    typeof input === "string" ? Buffer.from(input, "utf8") : Buffer.from(input);
  return buf
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

describe("Proxy refresh sesi via getClaims (src/proxy.ts)", () => {
  const SUPABASE_URL = "https://testproject.supabase.co";
  const COOKIE_NAME = "sb-testproject-auth-token";
  let privateKey: CryptoKey;
  let publicJwk: JsonWebKey & { kid: string; alg: string; use: string };

  async function buatJwtAsimetris(expSeconds: number, sub = "user-123"): Promise<string> {
    const header = toBase64Url(
      JSON.stringify({ alg: "ES256", typ: "JWT", kid: "kunci-uji-1" }),
    );
    const payload = toBase64Url(
      JSON.stringify({
        sub,
        aud: "authenticated",
        role: "authenticated",
        email: "bidan@example.com",
        exp: expSeconds,
        iat: expSeconds - 3600,
      }),
    );
    const signingInput = new TextEncoder().encode(`${header}.${payload}`);
    const sigBuffer = await crypto.subtle.sign(
      { name: "ECDSA", hash: "SHA-256" },
      privateKey,
      signingInput,
    );
    return `${header}.${payload}.${toBase64Url(new Uint8Array(sigBuffer))}`;
  }

  function buatCookieSesi(accessToken: string, expiresAt: number, refreshToken = "rt-awal") {
    const sessionJson = JSON.stringify({
      access_token: accessToken,
      refresh_token: refreshToken,
      token_type: "bearer",
      expires_in: 3600,
      expires_at: expiresAt,
      user: {
        id: "user-123",
        aud: "authenticated",
        role: "authenticated",
        email: "bidan@example.com",
        app_metadata: {},
        user_metadata: {},
        created_at: "2026-01-01T00:00:00Z",
      },
    });
    return `${COOKIE_NAME}=base64-${toBase64Url(sessionJson)}`;
  }

  beforeAll(async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = SUPABASE_URL;
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test_key";

    const pair = await crypto.subtle.generateKey(
      { name: "ECDSA", namedCurve: "P-256" },
      true,
      ["sign", "verify"],
    );
    privateKey = pair.privateKey;
    const exported = await crypto.subtle.exportKey("jwk", pair.publicKey);
    publicJwk = {
      ...exported,
      kid: "kunci-uji-1",
      alg: "ES256",
      use: "sig",
    };
  });

  it("(a) token valid: tidak ada panggilan getUser jaringan dan request diteruskan", async () => {
    let getUserCalls = 0;
    let refreshCalls = 0;

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith("/.well-known/jwks.json")) {
        return new Response(JSON.stringify({ keys: [publicJwk] }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (url.includes("/user")) getUserCalls++;
      if (url.includes("grant_type=refresh_token")) refreshCalls++;
      return new Response("{}", { status: 400 });
    });

    const expFuture = Math.floor(Date.now() / 1000) + 3600;
    const validJwt = await buatJwtAsimetris(expFuture);
    const req = new NextRequest("http://localhost:3000/bidan/jadwal", {
      headers: { cookie: buatCookieSesi(validJwt, expFuture) },
    });

    const res = await proxy(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("location")).toBeNull();
    expect(getUserCalls).toBe(0);
    expect(refreshCalls).toBe(0);

    fetchSpy.mockRestore();
  });

  it("(b) token kedaluwarsa: refresh dipanggil dan cookie baru ada di header Set-Cookie response (maupun saat redirect bila refresh gagal)", async () => {
    let getUserCalls = 0;
    let refreshCalls = 0;
    const expFuture = Math.floor(Date.now() / 1000) + 3600;
    const refreshedJwt = await buatJwtAsimetris(expFuture);

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith("/.well-known/jwks.json")) {
        return new Response(JSON.stringify({ keys: [publicJwk] }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (url.includes("grant_type=refresh_token")) {
        refreshCalls++;
        return new Response(
          JSON.stringify({
            access_token: refreshedJwt,
            refresh_token: "rt-baru-999",
            token_type: "bearer",
            expires_in: 3600,
            expires_at: expFuture,
            user: {
              id: "user-123",
              aud: "authenticated",
              role: "authenticated",
              email: "bidan@example.com",
              app_metadata: {},
              user_metadata: {},
              created_at: "2026-01-01T00:00:00Z",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url.includes("/user")) getUserCalls++;
      return new Response("{}", { status: 400 });
    });

    const expPast = Math.floor(Date.now() / 1000) - 120;
    const expiredJwt = await buatJwtAsimetris(expPast);
    const req = new NextRequest("http://localhost:3000/bidan/jadwal", {
      headers: { cookie: buatCookieSesi(expiredJwt, expPast, "rt-lama-111") },
    });

    const res = await proxy(req);
    expect(refreshCalls).toBe(1);
    expect(getUserCalls).toBe(0);
    expect(res.status).toBe(200);
    expect(res.headers.get("location")).toBeNull();
    const setCookieHeader = res.headers.get("set-cookie") ?? "";
    expect(setCookieHeader).toContain(COOKIE_NAME);

    // Sub-kasus: bila refresh gagal (400), cookie pembersih tetap ikut pada response redirect
    fetchSpy.mockImplementation(async () =>
      new Response(JSON.stringify({ error: "invalid_grant" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      }),
    );
    const reqGagal = new NextRequest("http://localhost:3000/bidan/jadwal", {
      headers: { cookie: buatCookieSesi(expiredJwt, expPast, "rt-hangus") },
    });
    const resGagal = await proxy(reqGagal);
    expect(resGagal.status).toBe(307);
    expect(resGagal.headers.get("location")).toBe(
      "http://localhost:3000/masuk?redirect=%2Fbidan%2Fjadwal",
    );
    expect(resGagal.headers.get("set-cookie") ?? "").toContain(COOKIE_NAME);

    fetchSpy.mockRestore();
  });

  it("(c) tanpa cookie: redirect optimistis ke /masuk tanpa panggilan jaringan", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const req = new NextRequest("http://localhost:3000/bidan/jadwal");

    const res = await proxy(req);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/masuk?redirect=%2Fbidan%2Fjadwal",
    );
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it("(d) rute publik: tidak ada panggilan auth/jaringan sama sekali", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    for (const path of ["/", "/masuk", "/daftar", "/lupa-sandi"]) {
      expect(adalahRutePublik(path)).toBe(true);
      const req = new NextRequest(`http://localhost:3000${path}`);
      const res = await proxy(req);
      expect(res.status).toBe(200);
      expect(res.headers.get("location")).toBeNull();
    }
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});

