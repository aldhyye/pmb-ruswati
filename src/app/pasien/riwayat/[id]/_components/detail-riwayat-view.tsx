import { formatTanggal } from "@/lib/format";
import { hitungImt, kategoriImt } from "@/lib/anthropometry";
import { Badge } from "@/components/ui/Badge";
import type { getDetailRiwayatPasien } from "@/lib/queries/pasien-riwayat";

type DetailRecord = NonNullable<Awaited<ReturnType<typeof getDetailRiwayatPasien>>>;

interface DetailRiwayatViewProps {
  record: DetailRecord;
}

function ItemInfo({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 border-b border-line/60 last:border-0">
      <span className="text-xs text-ink-2 font-medium">{label}</span>
      <span className="text-sm font-semibold text-ink tabular-nums">{value || "-"}</span>
    </div>
  );
}

export function DetailRiwayatView({ record }: DetailRiwayatViewProps) {
  const { jenis, tanggal, keluhan, tindakan, anc, imunisasi, kb, umum, obat } = record;

  const imtVal = anc ? hitungImt(anc.beratBadanKg, anc.tinggiBadanCm) : null;
  const imtTeks = imtVal ? `${imtVal} (${kategoriImt(imtVal)})` : "-";

  return (
    <div className="space-y-6">
      {/* Header Detail */}
      <div className="bg-card border border-line rounded-xl p-5 space-y-2">
        <div className="flex items-center justify-between gap-3">
          <Badge variant="neutral">{jenis}</Badge>
          <span className="text-xs text-ink-2 tabular-nums">
            {formatTanggal(tanggal)}
          </span>
        </div>
        <h1 className="text-2xl font-semibold text-ink leading-tight">
          Detail Pemeriksaan {jenis}
        </h1>
        {keluhan && (
          <p className="text-xs text-ink-2 pt-2 border-t border-line/60">
            <span className="font-semibold text-ink">Keluhan Awal:</span> {keluhan}
          </p>
        )}
      </div>

      {/* Bagian Khusus Menurut Jenis Kunjungan */}
      {jenis === "ANC" && anc && (
        <section aria-labelledby="judul-anc" className="bg-card border border-line rounded-xl p-5 space-y-3">
          <h2 id="judul-anc" className="text-base font-semibold text-ink pb-2 border-b border-line">
            Pemeriksaan Kehamilan (ANC)
          </h2>
          <div className="divide-y divide-line/60">
            <ItemInfo
              label="Usia Kehamilan saat Kunjungan"
              value={`${anc.usiaKehamilanMinggu} minggu`}
            />
            <ItemInfo
              label="Hari Perkiraan Lahir (HPL)"
              value={`${formatTanggal(anc.hpl)} (HPL = Hari Perkiraan Lahir)`}
            />
            <ItemInfo
              label="Tekanan Darah"
              value={`${anc.sistolik}/${anc.diastolik} mmHg`}
            />
            <ItemInfo
              label="Status Tekanan Darah"
              value={anc.statusTd || "-"}
            />
            <ItemInfo
              label="Berat Badan"
              value={`${anc.beratBadanKg} kg`}
            />
            <ItemInfo
              label="Tinggi Badan"
              value={anc.tinggiBadanCm ? `${anc.tinggiBadanCm} cm` : "-"}
            />
            <ItemInfo
              label="Indeks Massa Tubuh (IMT)"
              value={imtTeks}
            />
            <ItemInfo
              label="Lingkar Lengan Atas (LILA)"
              value={anc.lilaCm ? `${anc.lilaCm} cm` : "-"}
            />
            <ItemInfo
              label="Tinggi Fundus Uteri"
              value={anc.tinggiFundusCm ? `${anc.tinggiFundusCm} cm` : "-"}
            />
            <ItemInfo
              label="Denyut Jantung Janin (DJJ)"
              value={anc.djj ? `${anc.djj} denyut/menit` : "-"}
            />
          </div>
        </section>
      )}

      {jenis === "IMUNISASI" && imunisasi && (
        <section aria-labelledby="judul-imunisasi" className="bg-card border border-line rounded-xl p-5 space-y-3">
          <h2 id="judul-imunisasi" className="text-base font-semibold text-ink pb-2 border-b border-line">
            Pelayanan Imunisasi Anak
          </h2>
          <div className="divide-y divide-line/60">
            <ItemInfo
              label="Vaksin & Dosis Diberikan"
              value={
                imunisasi.doses && imunisasi.doses.length > 0
                  ? imunisasi.doses
                      .map((d) => `${d.jenisVaksin}${d.dosisKe ? ` (Dosis ${d.dosisKe})` : ""}`)
                      .join(", ")
                  : imunisasi.jenisVaksin || "-"
              }
            />
            <ItemInfo
              label="Berat Badan Anak"
              value={imunisasi.beratBadanKg ? `${imunisasi.beratBadanKg} kg` : "-"}
            />
            <ItemInfo
              label="Panjang / Tinggi Badan"
              value={imunisasi.tinggiBadanCm ? `${imunisasi.tinggiBadanCm} cm` : "-"}
            />
            <ItemInfo
              label="Lingkar Kepala"
              value={imunisasi.lingkarKepalaCm ? `${imunisasi.lingkarKepalaCm} cm` : "-"}
            />
            <ItemInfo
              label="Jadwal Imunisasi Berikutnya"
              value={
                imunisasi.tanggalBerikutnya
                  ? formatTanggal(imunisasi.tanggalBerikutnya)
                  : "-"
              }
            />
          </div>
        </section>
      )}

      {jenis === "KB" && kb && (
        <section aria-labelledby="judul-kb" className="bg-card border border-line rounded-xl p-5 space-y-3">
          <h2 id="judul-kb" className="text-base font-semibold text-ink pb-2 border-b border-line">
            Pelayanan Keluarga Berencana (KB)
          </h2>
          <div className="divide-y divide-line/60">
            <ItemInfo label="Metode Kontrasepsi" value={kb.metode} />
            <ItemInfo
              label="Jenis Akseptor"
              value={
                kb.statusAkseptor === "BARU"
                  ? "Akseptor Baru"
                  : kb.statusAkseptor === "ULANG"
                  ? "Kunjungan Ulang"
                  : kb.statusAkseptor === "GANTI_CARA"
                  ? "Ganti Cara"
                  : kb.statusAkseptor === "CABUT"
                  ? "Cabut / Lepas"
                  : "-"
              }
            />
            <ItemInfo
              label="Tekanan Darah"
              value={kb.sistolik && kb.diastolik ? `${kb.sistolik}/${kb.diastolik} mmHg` : "-"}
            />
            <ItemInfo
              label="Berat Badan"
              value={kb.beratBadanKg ? `${kb.beratBadanKg} kg` : "-"}
            />
            <ItemInfo
              label="Jadwal Kembali / Kontrol"
              value={kb.tanggalKembali ? formatTanggal(kb.tanggalKembali) : "-"}
            />
          </div>
        </section>
      )}

      {jenis === "UMUM" && umum && (
        <section aria-labelledby="judul-umum" className="bg-card border border-line rounded-xl p-5 space-y-3">
          <h2 id="judul-umum" className="text-base font-semibold text-ink pb-2 border-b border-line">
            Pemeriksaan Umum
          </h2>
          <div className="divide-y divide-line/60">
            <ItemInfo label="Keluhan Pasien" value={keluhan || "-"} />
            <ItemInfo label="Diagnosis Medis" value={umum.diagnosis || "-"} />
            <ItemInfo label="Pelaksanaan / Tindakan" value={tindakan || "-"} />
            <ItemInfo
              label="Tanda Vital (Tensi)"
              value={umum.sistolik && umum.diastolik ? `${umum.sistolik}/${umum.diastolik} mmHg` : "-"}
            />
            <ItemInfo
              label="Suhu Tubuh"
              value={umum.suhuC ? `${umum.suhuC} °C` : "-"}
            />
            <ItemInfo
              label="Frekuensi Nadi & Napas"
              value={
                umum.nadi && umum.napas
                  ? `${umum.nadi}x/menit, napas ${umum.napas}x/menit`
                  : "-"
              }
            />
          </div>
        </section>
      )}

      {/* Obat yang Diberikan */}
      <section aria-labelledby="judul-obat" className="bg-card border border-line rounded-xl p-5 space-y-3">
        <h2 id="judul-obat" className="text-base font-semibold text-ink pb-2 border-b border-line">
          Obat yang Diberikan
        </h2>
        {obat.length === 0 ? (
          <p className="text-xs text-ink-2">Tidak ada obat yang diresepkan.</p>
        ) : (
          <div className="divide-y divide-line/60">
            {obat.map((o, idx) => (
              <div key={idx} className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-ink">{o.namaObat}</p>
                  <p className="text-xs text-ink-2 mt-0.5">
                    Aturan pakai: {o.aturanPakai || "Sesuai petunjuk"}
                  </p>
                </div>
                {o.jumlah && (
                  <span className="text-xs font-medium text-ink bg-sunken px-2.5 py-1 rounded-sm">
                    {o.jumlah}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
