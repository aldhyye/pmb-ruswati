import { AlertCircle } from "lucide-react";

export function StatusNonaktifAlert() {
  return (
    <div
      role="alert"
      className="p-4 rounded-xl border border-warning/40 bg-warning-bg text-ink flex items-start gap-3"
    >
      <AlertCircle
        size={20}
        className="text-warning shrink-0 mt-0.5"
        aria-hidden
      />
      <div>
        <p className="text-sm font-semibold text-ink">
          Akun Anda dinonaktifkan. Hubungi bidan.
        </p>
        <p className="text-xs text-ink-2 mt-1">
          Data rekam medis Anda sedang tidak aktif. Silakan berkunjung ke klinik
          atau menghubungi bidan Ruswati untuk mengaktifkan kembali akun Anda.
        </p>
      </div>
    </div>
  );
}
