import Link from "next/link";
import { formatNomorRm } from "@/lib/nomor-rm";
import { formatUmur, formatTanggal, hitungUsiaTahun } from "@/lib/format";
import { Badge } from "@/components/ui/Badge";
import { GpaBadge } from "@/components/patient/GpaBadge";
import type { GpaResult } from "@/lib/gpa";
import { ArrowLeft, UserCheck, UserX, Edit3, CalendarPlus, HeartPulse } from "lucide-react";
import { bacaKembali, labelKembali } from "@/lib/navigasi";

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
}

/**
 * PatientHeader: header informasi pasien yang menempel di bagian atas (sticky).
 * Berisi Nama, No. RM, Umur, Badge Akun, Badge Kehamilan (jika ada), GPA (jika ada), dan Tombol Kunjungan baru.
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
}: PatientHeaderProps) {
  const ageYears = hitungUsiaTahun(tanggalLahir);
  const isUnderFive = ageYears >= 0 && ageYears < 5;

  return (
    <>
      <header className="sticky top-0 z-20 bg-card border-b border-line -mx-4 -mt-4 sm:-mx-6 sm:-mt-6 lg:-mx-8 lg:-mt-8 px-4 sm:px-6 lg:px-8 py-4 mb-6 shadow-none">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          {/* Sisi Kiri: Kembali & Identitas Pasien */}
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

          {/* Sisi Kanan: Aksi (Kunjungan baru & Ubah Identitas) */}
          <div className="flex items-center gap-2 self-start sm:self-auto pl-9 sm:pl-0">
            <Link
              id="kunjungan-baru-btn"
              href={`/bidan/pasien/${id}/kunjungan/baru`}
              className="inline-flex items-center gap-2 min-h-12 px-4 text-xs sm:text-sm font-semibold rounded-md bg-teal-700 text-white hover:bg-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700"
            >
              <CalendarPlus size={16} aria-hidden />
              <span>Kunjungan baru</span>
            </Link>

            <Link
              id="ubah-pasien-btn"
              href={`/bidan/pasien/${id}/ubah`}
              className="inline-flex items-center gap-1.5 min-h-12 px-3.5 text-xs sm:text-sm font-semibold rounded-md border border-line bg-card text-ink hover:bg-sunken transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700"
            >
              <Edit3 size={15} aria-hidden />
              <span>Ubah Identitas</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Tombol Kunjungan baru Menempel di Bawah pada Mobile */}
      <div className="sm:hidden fixed bottom-18 inset-x-4 z-30">
        <Link
          href={`/bidan/pasien/${id}/kunjungan/baru`}
          className="flex items-center justify-center gap-2 w-full min-h-12 px-5 text-sm font-semibold rounded-md bg-teal-700 text-white hover:bg-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 border border-teal-800"
        >
          <CalendarPlus size={18} aria-hidden />
          <span>Kunjungan baru</span>
        </Link>
      </div>
    </>
  );
}
