import { requireBidan } from "@/lib/auth";
import {
  getClinicSetting,
  getClinicClosures,
} from "@/lib/queries/pengaturan";
import {
  getTodayJakartaYmd,
  parsePureUtcDate,
  formatUtcToYmd,
} from "@/lib/pregnancy";
import { FormKuotaHari } from "./_components/form-kuota-hari";
import { PanelTanggalTutup } from "./_components/panel-tanggal-tutup";

export const metadata = {
  title: "Pengaturan Praktik Bidan",
};

interface PageProps {
  searchParams: Promise<{ page?: string }>;
}

export default async function PengaturanPage({ searchParams }: PageProps) {
  await requireBidan();

  const { page: rawPage } = await searchParams;
  const page = parseInt(rawPage || "1", 10) || 1;

  const [setting, closures] = await Promise.all([
    getClinicSetting(),
    getClinicClosures({ page, limit: 5 }),
  ]);

  const dToday = parsePureUtcDate(getTodayJakartaYmd());
  const dTomorrow = new Date(dToday.getTime() + 24 * 60 * 60 * 1000);
  const minDate = formatUtcToYmd(dTomorrow);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold text-ink leading-tight">
          Pengaturan Praktik
        </h1>
        <p className="text-xs sm:text-sm text-ink-2 mt-0.5">
          Kelola kuota harian pasien, jadwal operasional mingguan, dan tanggal penutupan klinik.
        </p>
      </div>

      <div className="space-y-6">
        <FormKuotaHari initialSetting={setting} />
        <PanelTanggalTutup initialData={closures} minDate={minDate} />
      </div>
    </div>
  );
}
