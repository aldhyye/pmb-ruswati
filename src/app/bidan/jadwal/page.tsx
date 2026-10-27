import Link from "next/link";
import { requireBidan } from "@/lib/auth";
import {
  getJadwalJanji,
  getKontrolTerjadwal,
  type JadwalJanjiResult,
  type KontrolTerjadwalResult,
} from "@/lib/queries/jadwal";
import {
  getRingkasanMingguJadwal,
  getHariTerdekatAdaJanji,
  type RingkasanMingguResult,
} from "@/lib/queries/jadwal-minggu";
import {
  getTodayJakartaYmd,
  parsePureUtcDate,
  formatUtcToYmd,
} from "@/lib/pregnancy";
import { TabJanji } from "./_components/tab-janji";
import { TabKontrol } from "./_components/tab-kontrol";
import { StripMingguJadwal } from "./_components/strip-minggu-jadwal";
import { BackLink } from "@/components/navigation/back-link";
import { validasiTanggalJadwal } from "@/lib/waktu-wib";

export const metadata = {
  title: "Jadwal Praktik & Kontrol Bidan",
};

interface PageProps {
  searchParams: Promise<{
    tab?: string;
    tanggal?: string;
    status?: string;
    jenis?: string;
    dari?: string;
    sampai?: string;
    page?: string;
    kembali?: string;
  }>;
}

export default async function JadwalPage({ searchParams }: PageProps) {
  await requireBidan();

  const params = await searchParams;
  const tab = params.tab === "kontrol" ? "kontrol" : "janji";
  const todayYmd = getTodayJakartaYmd();

  // Validasi di server: format salah atau di luar batas jatuh ke hari ini (Asia/Jakarta)
  const tanggal = validasiTanggalJadwal(params.tanggal);
  const status = params.status || "semua";
  const jenis = params.jenis || "semua";
  const page = parseInt(params.page || "1", 10) || 1;
  const kembali = params.kembali;

  const dToday = parsePureUtcDate(todayYmd);
  const defaultEnd = new Date(dToday.getTime() + 7 * 24 * 60 * 60 * 1000);
  const dari = params.dari || todayYmd;
  const sampai = params.sampai || formatUtcToYmd(defaultEnd);

  let janjiData: JadwalJanjiResult | null = null;
  let kontrolData: KontrolTerjadwalResult | null = null;
  let ringkasanMinggu: RingkasanMingguResult | null = null;
  let hariTerdekat: { tanggal: string; label: string } | null = null;

  if (tab === "janji") {
    const [jd, rm] = await Promise.all([
      getJadwalJanji({
        tanggal,
        status,
        jenis,
        page,
        limit: 10,
      }),
      getRingkasanMingguJadwal(tanggal),
    ]);

    janjiData = jd;
    ringkasanMinggu = rm;

    if (jd.items.length === 0) {
      hariTerdekat = await getHariTerdekatAdaJanji(tanggal);
    }
  } else {
    kontrolData = await getKontrolTerjadwal({
      startDate: dari,
      endDate: sampai,
      page,
      limit: 10,
    });
  }

  const kembaliSuffix = kembali ? `&kembali=${encodeURIComponent(kembali)}` : "";

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <BackLink requireKembali fallback="/bidan" />

      <div>
        <h1 className="text-xl sm:text-2xl font-semibold text-ink">
          Jadwal Praktik
        </h1>
        <p className="text-xs sm:text-sm text-ink-2 mt-0.5">
          Pantau janji temu pasien dan jadwal kontrol tindak lanjut kunjungan.
        </p>
      </div>

      {/* Tab Switcher */}
      <div className="flex items-center gap-1 border-b border-line">
        <Link
          href={`/bidan/jadwal?tab=janji&tanggal=${tanggal}${status !== "semua" ? `&status=${status}` : ""}${kembaliSuffix}`}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors min-h-12 flex items-center ${
            tab === "janji"
              ? "border-teal-700 text-teal-700"
              : "border-transparent text-ink-2 hover:text-ink"
          }`}
        >
          Janji Temu Pasien
        </Link>
        <Link
          href={`/bidan/jadwal?tab=kontrol&dari=${dari}&sampai=${sampai}${kembaliSuffix}`}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors min-h-12 flex items-center ${
            tab === "kontrol"
              ? "border-teal-700 text-teal-700"
              : "border-transparent text-ink-2 hover:text-ink"
          }`}
        >
          Kontrol Terjadwal
        </Link>
      </div>

      {tab === "janji" && ringkasanMinggu && (
        <StripMingguJadwal
          ringkasanMinggu={ringkasanMinggu}
          selectedTanggal={tanggal}
        />
      )}

      {tab === "janji" && janjiData && (
        <TabJanji
          data={janjiData}
          tanggal={tanggal}
          currentStatus={status}
          currentJenis={jenis}
          hariTerdekat={hariTerdekat}
        />
      )}

      {tab === "kontrol" && kontrolData && (
        <TabKontrol
          data={kontrolData}
          startDate={dari}
          endDate={sampai}
        />
      )}
    </div>
  );
}
