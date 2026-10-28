import { requirePasienTertaut } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getClinicSetting } from "@/lib/queries/pengaturan";
import { ketersediaanTanggal } from "@/lib/queries/booking";
import { parsePureUtcDate, formatUtcToYmd, getTodayJakartaYmd } from "@/lib/pregnancy";
import { FormBuatJanji } from "./_components/form-buat-janji";
import { DaftarJanjiPasien, type JanjiPasienItem } from "./_components/daftar-janji-pasien";
import type { StatusBooking } from "@/lib/booking/aturan";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Janji Temu",
};

interface JanjiPageProps {
  searchParams: Promise<{ hal?: string }>;
}

export default async function JanjiPage({ searchParams }: JanjiPageProps) {
  const { patient } = await requirePasienTertaut();
  const params = await searchParams;
  const halaman = Math.max(1, parseInt(params.hal || "1", 10) || 1);
  const UKURAN_HALAMAN = 5;

  // 1. Ambil pengaturan klinik untuk mengetahui maksHariBooking
  const setting = await getClinicSetting();
  const maksHari = setting.maksHariBooking || 14;

  // 2. Bentuk daftar tanggal H+1 sampai H+maksHari berdasarkan zona Asia/Jakarta
  const todayStr = getTodayJakartaYmd();
  const dToday = parsePureUtcDate(todayStr);

  const daftarTanggal: string[] = [];
  for (let i = 1; i <= maksHari; i++) {
    const nextDate = new Date(dToday.getTime() + i * 24 * 60 * 60 * 1000);
    daftarTanggal.push(formatUtcToYmd(nextDate));
  }

  // 3. Muat ketersediaan kuota dalam satu kueri agregat
  const ketersediaan = await ketersediaanTanggal(daftarTanggal);

  // 4. Muat daftar janji temu pasien (5 per halaman, terdekat dulu)
  const skip = (halaman - 1) * UKURAN_HALAMAN;
  const [total, janjiList] = await Promise.all([
    prisma.appointment.count({
      where: { patientId: patient.id },
    }),
    prisma.appointment.findMany({
      where: { patientId: patient.id },
      orderBy: { tanggal: "asc" },
      skip,
      take: UKURAN_HALAMAN,
      select: {
        id: true,
        jenis: true,
        tanggal: true,
        status: true,
        keluhan: true,
        alasanTolak: true,
      },
    }),
  ]);

  const items: JanjiPasienItem[] = janjiList.map((j) => ({
    id: j.id,
    jenis: j.jenis,
    tanggal: j.tanggal,
    status: j.status as StatusBooking,
    keluhan: j.keluhan,
    alasanTolak: j.alasanTolak,
  }));

  const totalHalaman = Math.max(1, Math.ceil(total / UKURAN_HALAMAN));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-ink leading-tight">
          Janji Temu
        </h1>
        <p className="text-sm text-ink-2 mt-1">
          Daftarkan kunjungan Anda ke PMB Ruswati dan pantau status permohonan.
        </p>
      </div>

      {/* Bagian Atas: Buat Janji */}
      <FormBuatJanji
        patient={{
          id: patient.id,
          nama: patient.nama,
          jenisKelamin: patient.jenisKelamin,
          tanggalLahir: patient.tanggalLahir,
        }}
        ketersediaan={ketersediaan}
        noWhatsapp={setting.noWhatsapp}
      />

      {/* Bagian Bawah: Janji Saya */}
      <DaftarJanjiPasien
        items={items}
        halaman={halaman}
        totalHalaman={totalHalaman}
      />
    </div>
  );
}
