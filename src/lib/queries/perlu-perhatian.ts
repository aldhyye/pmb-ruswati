import { prisma } from "@/lib/prisma";
import {
  hitungStokTersedia,
  hitungStokKedaluwarsa,
  kedaluwarsaTerdekat,
  statusStok,
  statusKedaluwarsa,
} from "@/lib/stok";
import { denganKembali } from "@/lib/navigasi";

export type JenisPerluPerhatian =
  | "KEDALUWARSA"
  | "STOK_HABIS"
  | "JANJI_MENUNGGU"
  | "AKUN_BELUM_TERTAUT"
  | "HAMPIR_KEDALUWARSA"
  | "STOK_MENIPIS";

export interface PerluPerhatianItem {
  id: string;
  jenis: JenisPerluPerhatian;
  prioritas: number;
  judul: string;
  subjudul?: string;
  href: string;
  badgeText: string;
  badgeVariant: "danger" | "warning" | "neutral" | "success";
  badgeIcon: "alert-triangle" | "alert-octagon" | "clock" | "user-check";
}

/**
 * Mengambil daftar butir perlu perhatian di beranda bidan (maksimal 5 butir).
 * Prioritas:
 * 1. Kedaluwarsa dan Habis
 * 2. Janji Menunggu
 * 3. Akun Belum Ditautkan
 * 4. Hampir Kedaluwarsa
 * 5. Menipis
 */
export async function getBerandaPerluPerhatian(): Promise<PerluPerhatianItem[]> {
  const [medicines, janjiMenungguCount, akunBelumTertautCount] =
    await Promise.all([
      prisma.medicine.findMany({
        where: { aktif: true },
        select: {
          id: true,
          nama: true,
          satuan: true,
          batasMinimum: true,
          batches: {
            select: { kedaluwarsa: true, jumlahSisa: true },
          },
        },
      }),
      prisma.appointment?.count
        ? prisma.appointment.count({
            where: { status: "MENUNGGU" },
          })
        : Promise.resolve(0),
      prisma.profile?.count
        ? prisma.profile.count({
            where: {
              role: "PASIEN",
              patients: { none: {} },
            },
          })
        : Promise.resolve(0),
    ]);

  const items: PerluPerhatianItem[] = [];

  // 1. Kedaluwarsa dan Habis (Prioritas 1)
  // 4. Hampir Kedaluwarsa (Prioritas 4)
  // 5. Menipis (Prioritas 5)
  for (const med of medicines) {
    const stokTersedia = hitungStokTersedia(med.batches);
    const stokKedaluwarsa = hitungStokKedaluwarsa(med.batches);
    const terdekat = kedaluwarsaTerdekat(med.batches);
    const sStok = statusStok(stokTersedia, med.batasMinimum);
    const sExp = statusKedaluwarsa(terdekat);

    const href = denganKembali(`/bidan/obat/${med.id}`, "/bidan");

    if (stokKedaluwarsa > 0) {
      items.push({
        id: `med-${med.id}-exp`,
        jenis: "KEDALUWARSA",
        prioritas: 1,
        judul: med.nama,
        subjudul: `Sisa: ${stokTersedia} ${med.satuan} (${stokKedaluwarsa} kedaluwarsa)`,
        href,
        badgeText: "Kedaluwarsa",
        badgeVariant: "danger",
        badgeIcon: "alert-triangle",
      });
    } else if (stokTersedia === 0) {
      items.push({
        id: `med-${med.id}-habis`,
        jenis: "STOK_HABIS",
        prioritas: 1,
        judul: med.nama,
        subjudul: `Sisa: 0 ${med.satuan}`,
        href,
        badgeText: "Habis",
        badgeVariant: "neutral",
        badgeIcon: "alert-octagon",
      });
    } else if (sExp === "hampir") {
      items.push({
        id: `med-${med.id}-hampir`,
        jenis: "HAMPIR_KEDALUWARSA",
        prioritas: 4,
        judul: med.nama,
        subjudul: `Sisa: ${stokTersedia} ${med.satuan}`,
        href,
        badgeText: "Hampir exp",
        badgeVariant: "warning",
        badgeIcon: "clock",
      });
    } else if (sStok === "menipis") {
      items.push({
        id: `med-${med.id}-menipis`,
        jenis: "STOK_MENIPIS",
        prioritas: 5,
        judul: med.nama,
        subjudul: `Sisa: ${stokTersedia} ${med.satuan}`,
        href,
        badgeText: "Menipis",
        badgeVariant: "warning",
        badgeIcon: "alert-triangle",
      });
    }
  }

  // 2. Janji Menunggu Konfirmasi (Prioritas 2)
  if (janjiMenungguCount > 0) {
    items.push({
      id: "item-janji-menunggu",
      jenis: "JANJI_MENUNGGU",
      prioritas: 2,
      judul: `${janjiMenungguCount} janji menunggu konfirmasi`,
      subjudul: "Perlu ditinjau dan dikonfirmasi atau ditolak",
      href: denganKembali("/bidan/jadwal?status=menunggu", "/bidan"),
      badgeText: "Menunggu",
      badgeVariant: "warning",
      badgeIcon: "clock",
    });
  }

  // 3. Akun Belum Ditautkan (Prioritas 3)
  if (akunBelumTertautCount > 0) {
    items.push({
      id: "item-akun-belum-tertaut",
      jenis: "AKUN_BELUM_TERTAUT",
      prioritas: 3,
      judul: `${akunBelumTertautCount} akun belum ditautkan`,
      subjudul: "Akun pasien mandiri menunggu penautan",
      href: denganKembali("/bidan/akun-pasien", "/bidan"),
      badgeText: "Belum tertaut",
      badgeVariant: "neutral",
      badgeIcon: "user-check",
    });
  }

  // Urutkan berdasarkan prioritas terkecil (1 paling mendesak)
  items.sort((a, b) => a.prioritas - b.prioritas);

  return items.slice(0, 5);
}
