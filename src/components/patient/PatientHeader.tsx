import Link from "next/link";
import { formatNomorRm } from "@/lib/nomor-rm";
import { formatUmur, formatTanggal, hitungUsiaTahun } from "@/lib/format";
import { Badge } from "@/components/ui/Badge";
import { GpaBadge } from "@/components/patient/GpaBadge";
import type { GpaResult } from "@/lib/gpa";
import { ArrowLeft, UserCheck, UserX, CalendarPlus, HeartPulse } from "lucide-react";
import { bacaKembali, labelKembali } from "@/lib/navigasi";
import { PatientMoreMenu } from "./PatientMoreMenu";

interface PatientHeaderProps {
  id: string;
  nama: string;
  rmSeq: number;
  tanggalLahir: Date | string;
  userId?: string | null;
  namaOrangTua?: string | null;
  kehamilanAktif?: {
    usiaMinggu: number;
    hpl: Date | string;
  } | null;
  gpa?: GpaResult | null;
  kembali?: string | null;
  aktif?: boolean;
}

/**
 * PatientHeader:
 * - Pada HP: tidak menempel (ikut menggulir), tombol Kunjungan baru 48px selebar penuh di alur halaman,
 *   aksi sekunder (Ubah data, Nonaktifkan pasien) di menu "Lainnya" popover.
 * - Pada Desktop: menempel di atas (sticky top-0), tombol Kunjungan baru di kanan kepala bersama menu Lainnya.
 */
export function PatientHeader({
  id,
  nama,
  rmSeq,
  tanggalLahir,
  userId,
  namaOrangTua,
  kehamilanAktif,
  gpa,
  kembali,
  aktif = true,
}: PatientHeaderProps) {
  const ageYears = hitungUsiaTahun(tanggalLahir);
  const isUnderFive = ageYears >= 0 && ageYears < 5;

  return (
    <>
      <header className="relative sm:sticky sm:top-0 z-20 bg-card border-b border-line -mx-4 -mt-4 sm:-mx-6 sm:-mt-6 lg:-mx-8 lg:-mt-8 px-4 sm:px-6 lg:px-8 py-4 mb-4 shadow-none">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          {/* Sisi Kiri: Kembali & Identitas Pasien */}
          <div className="flex items-start justify-between sm:justify-start gap-3 w-full sm:w-auto">
            <div className="flex items-start gap-3">
              <Link
                href={bacaKembali(kembali, "/bidan/pasien")}
                aria-label={`Kembali ke ${labelKembali(bacaKembali(kembali, "/bidan/pasien"))}`}
                className="shrink-0 p-2 -ml-2 rounded-md text-ink-2 hover:text-ink hover:bg-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 mt-0.5"
              >
                <ArrowLeft size={20} aria-hidden />
              </Link>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-sm tabular-nums">
                    {formatNomorRm(rmSeq)}
                  </span>
                  {!aktif && (
                    <Badge variant="neutral" icon={<UserX size={12} />}>
                      Nonaktif
                    </Badge>
                  )}
                  {userId ? (
                    <Badge variant="success" icon={<UserCheck size={12} />}>
                      Akun tertaut
                    </Badge>
                  ) : (
                    <Badge variant="neutral" icon={<UserX size={12} />}>
                      Tanpa akun
                    </Badge>
                  )}
                  {kehamilanAktif && (
                    <Badge
                      variant="warning"
                      icon={<HeartPulse size={12} />}
                      className="font-medium"
                    >
                      Hamil {kehamilanAktif.usiaMinggu} minggu, HPL {formatTanggal(kehamilanAktif.hpl)}
                    </Badge>
                  )}
                  {gpa && <GpaBadge gpa={gpa} />}
                </div>

                <h1 className="text-xl sm:text-2xl font-semibold text-ink leading-tight mt-1">
                  {nama}
                </h1>

                <p className="text-xs sm:text-sm text-ink-2 tabular-nums mt-0.5">
                  Usia: <span className="font-medium text-ink">{formatUmur(tanggalLahir)}</span>
                </p>

                {isUnderFive && namaOrangTua && (
                  <p className="text-xs text-ink-2 mt-0.5">
                    Orang tua/wali: <span className="font-medium text-ink">{namaOrangTua}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Menu Lainnya di HP (Pojok Kanan Atas) */}
            <div className="sm:hidden shrink-0">
              <PatientMoreMenu patientId={id} patientNama={nama} patientAktif={aktif} userId={userId} />
            </div>
          </div>

          {/* Sisi Kanan Desktop: Tombol Kunjungan Baru & Menu Lainnya */}
          <div className="hidden sm:flex items-center gap-2.5">
            {aktif ? (
              <Link
                id="kunjungan-baru-btn"
                href={`/bidan/pasien/${id}/kunjungan/baru`}
                className="inline-flex items-center gap-2 min-h-12 px-4 text-xs sm:text-sm font-semibold rounded-xl bg-teal-700 text-white hover:bg-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
              >
                <CalendarPlus size={16} aria-hidden />
                <span>Kunjungan baru</span>
              </Link>
            ) : (
              <button
                type="button"
                disabled
                title="Pasien nonaktif. Aktifkan kembali untuk mencatat kunjungan."
                aria-label="Pasien nonaktif. Aktifkan kembali untuk mencatat kunjungan."
                className="inline-flex items-center gap-2 min-h-12 px-4 text-xs sm:text-sm font-semibold rounded-xl bg-sunken text-ink-2/60 border border-line cursor-not-allowed select-none"
              >
                <CalendarPlus size={16} aria-hidden />
                <span>Kunjungan baru</span>
              </button>
            )}

            <PatientMoreMenu patientId={id} patientNama={nama} patientAktif={aktif} userId={userId} />
          </div>
        </div>
      </header>

      {/* Tombol Kunjungan Baru Selebar Penuh di HP (Di Dalam Alur Halaman, Tanpa Menutup Konten) */}
      <div className="sm:hidden mb-4">
        {aktif ? (
          <Link
            id="kunjungan-baru-mobile-btn"
            href={`/bidan/pasien/${id}/kunjungan/baru`}
            className="flex items-center justify-center gap-2 w-full min-h-12 px-5 text-sm font-semibold rounded-xl bg-teal-700 text-white hover:bg-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 border border-teal-800"
          >
            <CalendarPlus size={18} aria-hidden />
            <span>Kunjungan baru</span>
          </Link>
        ) : (
          <div className="space-y-1.5">
            <button
              type="button"
              disabled
              title="Pasien nonaktif. Aktifkan kembali untuk mencatat kunjungan."
              aria-label="Pasien nonaktif. Aktifkan kembali untuk mencatat kunjungan."
              className="flex items-center justify-center gap-2 w-full min-h-12 px-5 text-sm font-semibold rounded-xl bg-sunken text-ink-2/60 border border-line cursor-not-allowed select-none"
            >
              <CalendarPlus size={18} aria-hidden />
              <span>Kunjungan baru</span>
            </button>
            <p className="text-[11px] text-center text-ink-2">
              Pasien nonaktif. Aktifkan kembali untuk mencatat kunjungan.
            </p>
          </div>
        )}
      </div>
    </>
  );
}
