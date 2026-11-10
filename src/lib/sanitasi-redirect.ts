/**
 * Sanitasi path URL untuk mencegah serangan Open Redirect.
 * Hanya mengizinkan path relatif lokal (mis. "/atur-ulang-sandi", "/pasien/profil").
 */
export function sanitasiRedirectPath(
  input: string | null | undefined,
  fallback: string = "/atur-ulang-sandi",
): string {
  if (!input || typeof input !== "string") {
    return fallback;
  }
  const trimmed = input.trim();
  // Tolak URL absolut dengan skema protokol (mis. http:, https:, javascript:, data:)
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return fallback;
  }
  // Wajib berawalan tepat satu slash '/', dan karakter kedua BUKAN '/' atau '\'
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\")
  ) {
    return fallback;
  }
  // Tolak bila memuat backslash di mana pun (mencegah bypass normalisasi peramban)
  if (trimmed.includes("\\")) {
    return fallback;
  }
  // Tolak karakter kontrol seperti newline, carriage return, tab
  if (/[\r\n\t]/.test(trimmed)) {
    return fallback;
  }
  return trimmed;
}

