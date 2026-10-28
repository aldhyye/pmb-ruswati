import Link from "next/link";

const KELAS_TAUTAN =
  "inline-flex w-full items-center justify-center min-h-12 px-5 text-sm font-medium rounded-md border transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 focus-visible:ring-offset-2 focus-visible:ring-offset-white";

export default function BerandaPublik() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-12 bg-paper">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="text-xs font-medium tracking-widest uppercase text-ink-2 mb-1">
            Praktik Mandiri Bidan
          </p>
          <h1 className="text-2xl font-semibold text-ink">PMB Ruswati</h1>
        </div>

        <div className="bg-white border border-line rounded-lg p-6 space-y-5">
          <p className="text-base text-ink leading-relaxed">
            Lihat jadwal, buat janji temu, dan baca riwayat pemeriksaan Anda dengan
            mudah.
          </p>

          <div className="space-y-3">
            <Link
              href="/masuk"
              className={`${KELAS_TAUTAN} bg-teal-700 text-white border-transparent hover:bg-teal-800`}
            >
              Masuk
            </Link>
            <Link
              href="/daftar"
              className={`${KELAS_TAUTAN} bg-white text-teal-700 border-line hover:bg-teal-50`}
            >
              Buat akun pasien
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
