import Link from "next/link";
import { requireBidan } from "@/lib/auth";
import { Users, Pill, Calendar, ArrowRight, AlertTriangle, CheckCircle2 } from "lucide-react";
import { getMedicineStockSummary } from "@/lib/queries/obat";
import { getKunjunganHariIni } from "@/lib/queries/kunjungan";
import { getTodayJakartaYmd } from "@/lib/periode";
import { KunjunganHariIniSection } from "./_components/kunjungan-hari-ini";

export const metadata = { title: "Beranda Bidan" };

export default async function BidanPage() {
  const { user } = await requireBidan();
  const todayYmd = getTodayJakartaYmd();

  const [stockSummary, kunjunganHariIni] = await Promise.all([
    getMedicineStockSummary(),
    getKunjunganHariIni(5),
  ]);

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

      {/* Kunjungan Hari Ini */}
      <KunjunganHariIniSection
        total={kunjunganHariIni.totalHariIni}
        items={kunjunganHariIni.items}
        todayYmd={todayYmd}
      />

      {/* Kartu Peringatan Stok Data Nyata */}
      <div className="bg-card border border-line rounded-lg p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-9 h-9 rounded-md flex items-center justify-center ${
                stockSummary.totalPeringatan > 0
                  ? "bg-warning-bg text-warning"
                  : "bg-success-bg text-success"
              }`}
            >
              {stockSummary.totalPeringatan > 0 ? (
                <AlertTriangle size={20} aria-hidden />
              ) : (
                <CheckCircle2 size={20} aria-hidden />
              )}
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-semibold text-ink">
                Peringatan Stok Obat
              </h2>
              <p className="text-xs text-ink-2">
                {stockSummary.totalPeringatan > 0
                  ? `${stockSummary.totalPeringatan} obat memerlukan perhatian`
                  : "Semua persediaan obat dalam batas aman"}
              </p>
            </div>
          </div>

          <Link
            href="/bidan/obat"
            className="text-xs font-medium text-teal-700 hover:text-teal-800 inline-flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded"
          >
            Lihat semua
            <ArrowRight size={14} aria-hidden />
          </Link>
        </div>

        {stockSummary.totalPeringatan > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-line">
            <Link
              href="/bidan/obat?filter=menipis"
              className="p-3 bg-sunken/60 hover:bg-sunken border border-line rounded-md transition-colors group"
            >
              <p className="text-xs text-ink-2">Stok Menipis</p>
              <p className="text-lg font-bold text-ink group-hover:text-teal-700 tabular-nums">
                {stockSummary.totalMenipis}{" "}
                <span className="text-xs font-normal text-ink-2">obat</span>
              </p>
            </Link>

            <Link
              href="/bidan/obat?filter=hampir"
              className="p-3 bg-sunken/60 hover:bg-sunken border border-line rounded-md transition-colors group"
            >
              <p className="text-xs text-ink-2">Hampir Kedaluwarsa</p>
              <p className="text-lg font-bold text-warning group-hover:text-warning/80 tabular-nums">
                {stockSummary.totalHampir}{" "}
                <span className="text-xs font-normal text-ink-2">obat</span>
              </p>
            </Link>

            <Link
              href="/bidan/obat?filter=kedaluwarsa"
              className="p-3 bg-sunken/60 hover:bg-sunken border border-line rounded-md transition-colors group"
            >
              <p className="text-xs text-ink-2">Sudah Kedaluwarsa</p>
              <p className="text-lg font-bold text-danger group-hover:text-danger/80 tabular-nums">
                {stockSummary.totalKedaluwarsa}{" "}
                <span className="text-xs font-normal text-ink-2">obat</span>
              </p>
            </Link>
          </div>
        )}
      </div>

      {/* Pintasan Cepat Layanan Utama */}
      <div>
        <h2 className="text-base font-semibold text-ink mb-3">Layanan Utama</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link
            href="/bidan/pasien"
            className="flex items-center justify-between p-5 bg-card border border-line rounded-lg hover:border-teal-700 transition-colors group focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-md bg-teal-50 flex items-center justify-center text-teal-700 shrink-0">
                <Users size={22} aria-hidden />
              </div>
              <div>
                <p className="font-semibold text-ink group-hover:text-teal-700 transition-colors">
                  Data Pasien
                </p>
                <p className="text-xs text-ink-2 mt-0.5">
                  Rekam data pasien
                </p>
              </div>
            </div>
            <ArrowRight
              size={16}
              className="text-ink-2 group-hover:text-teal-700 group-hover:translate-x-1 transition-all shrink-0"
              aria-hidden
            />
          </Link>

          <Link
            href="/bidan/kunjungan"
            className="flex items-center justify-between p-5 bg-card border border-line rounded-lg hover:border-teal-700 transition-colors group focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-md bg-teal-50 flex items-center justify-center text-teal-700 shrink-0">
                <Calendar size={22} aria-hidden />
              </div>
              <div>
                <p className="font-semibold text-ink group-hover:text-teal-700 transition-colors">
                  Kunjungan
                </p>
                <p className="text-xs text-ink-2 mt-0.5">
                  Register pelayanan
                </p>
              </div>
            </div>
            <ArrowRight
              size={16}
              className="text-ink-2 group-hover:text-teal-700 group-hover:translate-x-1 transition-all shrink-0"
              aria-hidden
            />
          </Link>

          <Link
            href="/bidan/obat"
            className="flex items-center justify-between p-5 bg-card border border-line rounded-lg hover:border-teal-700 transition-colors group focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-md bg-teal-50 flex items-center justify-center text-teal-700 shrink-0">
                <Pill size={22} aria-hidden />
              </div>
              <div>
                <p className="font-semibold text-ink group-hover:text-teal-700 transition-colors">
                  Inventaris Obat
                </p>
                <p className="text-xs text-ink-2 mt-0.5">
                  Stok & batch obat
                </p>
              </div>
            </div>
            <ArrowRight
              size={16}
              className="text-ink-2 group-hover:text-teal-700 group-hover:translate-x-1 transition-all shrink-0"
              aria-hidden
            />
          </Link>
        </div>
      </div>
    </div>
  );
}
