import "dotenv/config";
import path from "node:path";
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { prisma } from "@/lib/prisma";
import { getTodayJakartaYmd } from "@/lib/pregnancy";
import {
  generateDummyDataset,
  ringkasanJumlahDataset,
  verifikasiKonsistensiDataset,
} from "./generator";
import {
  eksporBackupJson,
  ekstrakHostDatabase,
  hitungBarisSaatIni,
} from "./backup";
import { jalankanResetDanSeed } from "./eksekusi";

const FRASA_KONFIRMASI = "HAPUS SEMUA DATA";

function buatStempelWaktuFolder(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
}

function cetakTabelJumlah(judul: string, data: Record<string, number>): void {
  console.log(`\n=== ${judul} ===`);
  for (const [tabel, jumlah] of Object.entries(data)) {
    console.log(`  - ${tabel.padEnd(26, " ")}: ${jumlah}`);
  }
}

async function main(): Promise<void> {
  const modeEksekusi = process.argv.slice(2).includes("--eksekusi");
  const todayYmd = getTodayJakartaYmd();
  const hostDb = ekstrakHostDatabase(process.env.DATABASE_URL);

  console.log("============================================================");
  console.log(
    modeEksekusi
      ? "MODE EKSEKUSI: Reset Data Operasional & Isi Data Dummy"
      : "MODE DRY-RUN (BACA SAJA): Pratinjau Reset & Data Dummy",
  );
  console.log("============================================================");
  console.log(`Host database tujuan : ${hostDb}`);
  console.log(`Tanggal acuan (WIB)  : ${todayYmd}`);

  const kondisiSaatIni = await hitungBarisSaatIni(prisma);
  cetakTabelJumlah("Data yang Akan Dihapus (Saat Ini di DB)", kondisiSaatIni.dihapus);
  console.log(`\n  * clinic_settings (akan direset ke bawaan): ${kondisiSaatIni.clinicSettings} baris`);
  console.log(`  * profiles (DIPERTAHANKAN, tidak disentuh): ${kondisiSaatIni.profilesDipertahankan} baris`);

  const bidanProfile = await prisma.profile.findFirst({
    where: { role: "BIDAN" },
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });

  if (!bidanProfile) {
    console.log(
      "\n[PERINGATAN] Profil BIDAN belum ditemukan di tabel profiles; medical_record_revisions akan dilewati.",
    );
  }

  const dataset = generateDummyDataset(todayYmd, bidanProfile?.id ?? null);
  const laporanKonsistensi = verifikasiKonsistensiDataset(dataset);
  const rencanaJumlah = ringkasanJumlahDataset(dataset);

  cetakTabelJumlah("Rencana Data Dummy yang Akan Dibuat", rencanaJumlah);

  console.log("\n=== Pemeriksaan Konsistensi Generator ===");
  for (const item of laporanKonsistensi.pemeriksaan) {
    console.log(`  [${item.lulus ? "LULUS" : "GAGAL"}] ${item.nama} (${item.detail})`);
  }

  if (!laporanKonsistensi.semuaLulus) {
    throw new Error("Pemeriksaan konsistensi dataset gagal. Proses dihentikan.");
  }

  if (!modeEksekusi) {
    console.log(
      "\nDry-run selesai. Tidak ada data yang diubah. Jalankan dengan --eksekusi untuk menerapkan.",
    );
    return;
  }

  // Konfirmasi interaktif wajib pada mode --eksekusi
  console.log("\nPERINGATAN: Operasi ini akan MENGHAPUS seluruh data operasional di atas.");
  console.log("Backup JSON akan dibuat lebih dahulu sebelum penghapusan dijalankan.");
  const rl = createInterface({ input, output });
  let jawaban = "";
  try {
    jawaban = (
      await rl.question(`Ketik persis "${FRASA_KONFIRMASI}" untuk melanjutkan: `)
    ).trim();
  } finally {
    rl.close();
  }

  if (jawaban !== FRASA_KONFIRMASI) {
    console.log("\nKonfirmasi tidak cocok. Operasi dibatalkan, database tidak diubah.");
    return;
  }

  // Backup JSON wajib sebelum transaksi penghapusan
  const backupDir = path.resolve(
    process.cwd(),
    "backup-data",
    buatStempelWaktuFolder(),
  );
  console.log(`\nMembuat backup JSON ke: ${backupDir} ...`);
  const hasilBackup = await eksporBackupJson(prisma, backupDir);
  console.log(
    `Backup selesai (${hasilBackup.jumlahBerkas} berkas, total ${hasilBackup.totalBaris} baris).`,
  );

  // Eksekusi atomik dalam satu transaksi
  console.log("\nMenjalankan reset dan pengisian data dummy dalam satu transaksi...");
  const hasil = await jalankanResetDanSeed(prisma, dataset);

  cetakTabelJumlah("Hasil Data Dummy yang Berhasil Dibuat", hasil.jumlahDibuat);
  console.log(
    `\nVerifikasi profiles : ${hasil.profilesSebelum} sebelum -> ${hasil.profilesSesudah} sesudah (aman, tidak tersentuh)`,
  );
  console.log(
    `Nomor RM (rmSeq)    : ${hasil.rmSeqPertama} s/d ${hasil.rmSeqTerakhir}`,
  );
  console.log("\nSelesai dengan sukses.");
}

main()
  .catch((err: unknown) => {
    const pesan = err instanceof Error ? err.message : String(err);
    console.error(`\n[GAGAL] ${pesan}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
