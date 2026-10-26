import Link from "next/link";
import {
  Calendar,
  Clock,
  CheckCircle2,
  CalendarPlus,
  ArrowRight,
  Baby,
  ShieldCheck,
  HeartPulse,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { formatTanggal } from "@/lib/format";
import type { BerandaPasienData } from "@/lib/queries/pasien-portal";

interface DashboardPasienViewProps {
  namaPasien: string;
  data: BerandaPasienData;
}

export function DashboardPasienView({
  namaPasien,
  data,
}: DashboardPasienViewProps) {
  const { janjiBerikutnya, jadwalKontrol, riwayatTerakhir } = data;

  const adaJadwal =
    Boolean(jadwalKontrol.kehamilan) ||
    Boolean(jadwalKontrol.kb) ||
    Boolean(jadwalKontrol.imunisasi);

  return (
    <div className="space-y-6">
      {/* Sapaan Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">
          Halo, {namaPasien}
        </h1>
        <p className="text-sm text-ink-2 mt-0.5">
          Selamat datang di portal informasi kesehatan PMB Ruswati.
        </p>
      </div>

      {/* Bagian 1: Janji Berikutnya */}
      <section aria-labelledby="judul-janji" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2
            id="judul-janji"
            className="text-base font-semibold text-ink flex items-center gap-2"
          >
            <Calendar size={18} className="text-teal-700" aria-hidden />
            Janji Berikutnya
          </h2>
          {janjiBerikutnya && (
            <Link
              href="/pasien/janji"
              className="text-xs font-medium text-teal-700 hover:text-teal-800 underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded-sm"
            >
              Lihat semua janji
            </Link>
          )}
        </div>

        {janjiBerikutnya ? (
          <div className="p-4 bg-card border border-line rounded-xl space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-ink-2">Tanggal Kunjungan</p>
                <p className="text-base font-semibold text-ink tabular-nums mt-0.5">
                  {formatTanggal(janjiBerikutnya.tanggal)}
                </p>
              </div>

              {janjiBerikutnya.status === "MENUNGGU" && (
                <Badge
                  variant="warning"
                  icon={<Clock size={12} aria-hidden />}
                >
                  Menunggu
                </Badge>
              )}
              {janjiBerikutnya.status === "DIKONFIRMASI" && (
                <Badge
                  variant="success"
                  icon={<CheckCircle2 size={12} aria-hidden />}
                >
                  Dikonfirmasi
                </Badge>
              )}
            </div>

            {janjiBerikutnya.keluhan && (
              <p className="text-xs text-ink-2 pt-2 border-t border-line/60">
                Keluhan: {janjiBerikutnya.keluhan}
              </p>
            )}
          </div>
        ) : (
          <div className="p-5 bg-card border border-line rounded-xl text-center space-y-3">
            <p className="text-sm text-ink-2">
              Anda belum memiliki janji temu aktif mendatang.
            </p>
            <div>
              <Link
                href="/pasien/janji"
                className="inline-flex items-center justify-center gap-2 min-h-12 px-6 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 focus-visible:ring-offset-2"
              >
                <CalendarPlus size={18} aria-hidden />
                Buat janji kunjungan
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Bagian 2: Jadwal Kontrol */}
      <section aria-labelledby="judul-kontrol" className="space-y-3">
        <h2
          id="judul-kontrol"
          className="text-base font-semibold text-ink flex items-center gap-2"
        >
          <HeartPulse size={18} className="text-teal-700" aria-hidden />
          Jadwal Kontrol
        </h2>

        {!adaJadwal ? (
          <div className="p-4 bg-card border border-line rounded-xl">
            <p className="text-xs text-ink-2">
              Belum ada jadwal kontrol atau imunisasi mendatang.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {/* Status Kehamilan Berjalan */}
            {jadwalKontrol.kehamilan && (
              <div className="p-3.5 bg-card border border-line rounded-xl flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center text-teal-700 shrink-0">
                  <Baby size={18} aria-hidden />
                </div>
                <div>
                  <p className="text-xs font-medium text-teal-800">
                    Kehamilan Berjalan
                  </p>
                  <p className="text-sm font-semibold text-ink tabular-nums">
                    {jadwalKontrol.kehamilan.statusTeks}
                  </p>
                </div>
              </div>
            )}

            {/* Jadwal Kembali KB */}
            {jadwalKontrol.kb && (
              <div className="p-3.5 bg-card border border-line rounded-xl flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-ink-2">Kontrol KB ({jadwalKontrol.kb.metode})</p>
                  <p className="text-sm font-semibold text-ink tabular-nums mt-0.5">
                    {formatTanggal(jadwalKontrol.kb.tanggalKembali)}
                  </p>
                </div>
                <Badge variant="neutral">Kembali KB</Badge>
              </div>
            )}

            {/* Jadwal Imunisasi Berikutnya */}
            {jadwalKontrol.imunisasi && (
              <div className="p-3.5 bg-card border border-line rounded-xl flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck size={18} className="text-teal-700 shrink-0" aria-hidden />
                  <div>
                    <p className="text-xs text-ink-2">
                      Imunisasi {jadwalKontrol.imunisasi.jenisVaksin || "Lanjutan"}
                    </p>
                    <p className="text-sm font-semibold text-ink tabular-nums mt-0.5">
                      {formatTanggal(jadwalKontrol.imunisasi.tanggalBerikutnya)}
                    </p>
                  </div>
                </div>
                <Badge variant="neutral">Imunisasi</Badge>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Bagian 3: Riwayat Terakhir */}
      <section aria-labelledby="judul-riwayat" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 id="judul-riwayat" className="text-base font-semibold text-ink">
            Riwayat Terakhir
          </h2>
          {riwayatTerakhir.length > 0 && (
            <Link
              href="/pasien/riwayat"
              className="text-xs font-medium text-teal-700 hover:text-teal-800 inline-flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded-sm"
            >
              Lihat semua
              <ArrowRight size={14} aria-hidden />
            </Link>
          )}
        </div>

        {riwayatTerakhir.length === 0 ? (
          <div className="p-4 bg-card border border-line rounded-xl">
            <p className="text-xs text-ink-2">
              Belum ada riwayat pemeriksaan tercatat.
            </p>
          </div>
        ) : (
          <div className="bg-card border border-line rounded-xl divide-y divide-line">
            {riwayatTerakhir.map((rec) => (
              <Link
                key={rec.id}
                href={`/pasien/riwayat/${rec.id}`}
                className="p-3.5 flex items-center justify-between gap-3 hover:bg-sunken/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded-sm block"
              >
                <div>
                  <p className="text-xs text-ink-2 tabular-nums">
                    {formatTanggal(rec.tanggal)}
                  </p>
                  <p className="text-sm font-medium text-ink mt-0.5">
                    {rec.ringkasan}
                  </p>
                </div>
                <Badge variant="neutral">{rec.jenis}</Badge>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
