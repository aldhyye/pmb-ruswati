/**
 * Utilitas pengelolaan draf lokal PMB Ruswati.
 * Membersihkan semua draf rekam medis di localStorage saat logout demi privasi medis pasien.
 */

export function clearAllPmbDrafts(): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith("pmb_")) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      localStorage.removeItem(key);
    }
  } catch {
    // Abaikan jika localStorage diblokir oleh browser
  }
}
