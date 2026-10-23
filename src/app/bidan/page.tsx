import Link from "next/link";
import { requireBidan } from "@/lib/auth";
import { Users, ArrowRight } from "lucide-react";

export const instant = false;
export const metadata = { title: "Beranda Bidan" };

export default async function BidanPage() {
  const { user } = await requireBidan();

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-6">
      {/* Sapaan Header */}
      <div className="bg-card border border-line rounded-lg p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-700 mb-1">
          Praktik Mandiri Bidan Ruswati
        </p>
        <h1 className="text-xl sm:text-2xl font-semibold text-ink">
          Selamat datang, Bidan
        </h1>
        <p className="text-sm text-ink-2 mt-1">
          Masuk sebagai <span className="font-medium text-ink">{user.email}</span>
        </p>
      </div>

      {/* Pintasan Cepat */}
      <div>
        <h2 className="text-base font-semibold text-ink mb-3">Layanan Utama</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Link
            href="/bidan/pasien"
            className="flex items-center justify-between p-5 bg-card border border-line rounded-lg hover:border-teal-700 transition-colors group focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-md bg-teal-50 flex items-center justify-center text-teal-700">
                <Users size={24} aria-hidden />
              </div>
              <div>
                <p className="font-semibold text-ink group-hover:text-teal-700 transition-colors">
                  Data Pasien
                </p>
                <p className="text-xs text-ink-2 mt-0.5">
                  Kelola rekam data pasien dan riwayat
                </p>
              </div>
            </div>
            <ArrowRight
              size={18}
              className="text-ink-2 group-hover:text-teal-700 group-hover:translate-x-1 transition-all"
              aria-hidden
            />
          </Link>
        </div>
      </div>
    </div>
  );
}
