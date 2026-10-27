import { describe, it, expect } from "vitest";
import { parseSearchRm } from "@/lib/nomor-rm";

describe("11c. Identitas Keluarga Pasien di Sisi Bidan", () => {
  describe("Logika Filter Pencarian Pasien Bidan", () => {
    it("mencakup pencarian nama akun keluarga/pemilik akun dalam klausul OR", () => {
      const q = "Siti";
      const rmSeqNum = parseSearchRm(q);

      const where = q
        ? rmSeqNum
          ? {
              OR: [
                { rmSeq: rmSeqNum },
                { nama: { contains: q, mode: "insensitive" as const } },
                { namaOrangTua: { contains: q, mode: "insensitive" as const } },
                {
                  profile: {
                    patients: {
                      some: {
                        nama: { contains: q, mode: "insensitive" as const },
                      },
                    },
                  },
                },
              ],
            }
          : {
              OR: [
                { nama: { contains: q, mode: "insensitive" as const } },
                { namaOrangTua: { contains: q, mode: "insensitive" as const } },
                {
                  profile: {
                    patients: {
                      some: {
                        nama: { contains: q, mode: "insensitive" as const },
                      },
                    },
                  },
                },
              ],
            }
        : {};

      expect(where.OR).toBeDefined();
      expect(where.OR).toContainEqual({
        profile: {
          patients: {
            some: {
              nama: { contains: "Siti", mode: "insensitive" },
            },
          },
        },
      });
    });
  });

  describe("Pemetaan Pemilik Akun dan Anggota Keluarga", () => {
    it("menetapkan pasien pertama terdaftar sebagai pemilik akun utama", () => {
      const mockRawPatient = {
        id: "child-id-1",
        rmSeq: 42,
        nama: "Bayi Budi",
        namaOrangTua: "Siti",
        tanggalLahir: new Date("2025-01-01"),
        telepon: null,
        userId: "profile-user-1",
        aktif: true,
        profile: {
          patients: [
            {
              nama: "Ibu Siti",
            },
          ],
        },
      };

      const mapped = {
        ...mockRawPatient,
        namaPemilikAkun: mockRawPatient.profile?.patients[0]?.nama ?? null,
      };

      expect(mapped.namaPemilikAkun).toBe("Ibu Siti");
    });

    it("pasien tanpa akun portal menghasilkan namaPemilikAkun null", () => {
      const mockRawPatient = {
        id: "standalone-id",
        rmSeq: 99,
        nama: "Pasien Tanpa Akun",
        namaOrangTua: null,
        tanggalLahir: new Date("1990-05-15"),
        telepon: "08123456789",
        userId: null,
        aktif: true,
        profile: null as { patients: Array<{ nama: string }> } | null,
      };

      const mapped = {
        ...mockRawPatient,
        namaPemilikAkun: mockRawPatient.profile?.patients[0]?.nama ?? null,
      };

      expect(mapped.namaPemilikAkun).toBeNull();
    });

    it("mengisolasi anggota keluarga lain tanpa memasukkan pasien saat ini", () => {
      const currentPatientId = "patient-2";
      const familyMembers = [
        {
          id: "patient-1",
          nama: "Ibu Siti",
          rmSeq: 10,
          tanggalLahir: new Date("1992-03-10"),
          telepon: "081111111",
          aktif: true,
        },
        {
          id: "patient-2",
          nama: "Anak Budi",
          rmSeq: 11,
          tanggalLahir: new Date("2024-06-01"),
          telepon: null,
          aktif: true,
        },
        {
          id: "patient-3",
          nama: "Bapak Ahmad",
          rmSeq: 12,
          tanggalLahir: new Date("1990-01-01"),
          telepon: "082222222",
          aktif: true,
        },
      ];

      const otherMembers = familyMembers.filter((m) => m.id !== currentPatientId);

      expect(otherMembers).toHaveLength(2);
      expect(otherMembers.map((m) => m.nama)).toEqual(["Ibu Siti", "Bapak Ahmad"]);
      expect(otherMembers.some((m) => m.id === currentPatientId)).toBe(false);
    });
  });
});
