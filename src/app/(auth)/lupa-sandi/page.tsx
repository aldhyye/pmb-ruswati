import { FormLupaSandi } from "./_components/form-lupa-sandi";

export const metadata = {
  title: "Lupa Kata Sandi | PMB Ruswati",
};

export default function LupaSandiPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-12 bg-paper">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <p className="text-xs font-medium tracking-widest uppercase text-ink-2 mb-1">
            Praktik Mandiri Bidan
          </p>
          <h1 className="text-2xl font-semibold text-ink">PMB Ruswati</h1>
        </div>

        <div className="bg-card border border-line rounded-xl p-6 shadow-none space-y-4">
          <div>
            <h2 className="text-base font-semibold text-ink">
              Lupa Kata Sandi
            </h2>
            <p className="text-xs text-ink-2 mt-1">
              Masukkan email yang terdaftar. Kami akan mengirimkan tautan untuk
              mengatur ulang kata sandi Anda.
            </p>
          </div>

          <FormLupaSandi />
        </div>
      </div>
    </main>
  );
}
