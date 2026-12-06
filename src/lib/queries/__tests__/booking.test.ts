import { describe, it, expect, vi, beforeEach } from "vitest";
import { buatBooking, ubahStatusBooking } from "../booking";
import { parsePureUtcDate } from "@/lib/pregnancy";
import type { Appointment } from "@/generated/prisma/client";

const mockTx = {
  $executeRaw: vi.fn().mockResolvedValue(1),
  patient: {
    findUnique: vi.fn(),
  },
  clinicSetting: {
    findFirst: vi.fn(),
  },
  clinicClosure: {
    findUnique: vi.fn(),
  },
  appointment: {
    count: vi.fn(),
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
};

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: vi.fn().mockImplementation((cb: (tx: typeof mockTx) => Promise<unknown>) => cb(mockTx)),
    appointment: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
  },
}));

import { prisma } from "@/lib/prisma";
import { getTodayJakartaYmd, formatUtcToYmd } from "@/lib/pregnancy";

describe("buatBooking - Kueri Server Booking Janji Temu", () => {
  const dToday = parsePureUtcDate(getTodayJakartaYmd());
  const dTarget = new Date(dToday.getTime() + 3 * 24 * 60 * 60 * 1000);
  const targetDateStr = formatUtcToYmd(dTarget);

  beforeEach(() => {
    vi.clearAllMocks();
    mockTx.patient.findUnique.mockResolvedValue({
      id: "pat-1",
      jenisKelamin: "PEREMPUAN",
      tanggalLahir: new Date("1995-05-15"), // Usia dewasa
    });
    mockTx.clinicSetting.findFirst.mockResolvedValue({
      id: 1,
      kuotaHarian: 10,
      hariBuka: "1,2,3,4,5,6,7",
      maksHariBooking: 30,
    });
    mockTx.clinicClosure.findUnique.mockResolvedValue(null);
    mockTx.appointment.findFirst.mockResolvedValue(null); // tidak ada duplikat pada tanggal sama
    mockTx.appointment.count.mockResolvedValue(0); // terisi 0, aktif 0
    mockTx.appointment.create.mockResolvedValue({
      id: "appt-1",
      patientId: "pat-1",
      jenis: "UMUM",
      status: "MENUNGGU",
      tanggal: parsePureUtcDate(targetDateStr),
    });
  });

  it("memanggil kunci advisory pg_advisory_xact_lock pada tanggal yang dipilih", async () => {
    await buatBooking("pat-1", "UMUM", targetDateStr, "Pemeriksaan umum");

    expect(mockTx.$executeRaw).toHaveBeenCalled();
    const rawCall = mockTx.$executeRaw.mock.calls[0][0];
    expect(JSON.stringify(rawCall)).toContain("pg_advisory_xact_lock");
  });

  it("menolak booking jika kursi pasti pada tanggal tersebut sudah mencapai kuota", async () => {
    mockTx.appointment.count.mockImplementation((args) => {
      if (args?.where?.tanggal && !args?.where?.patientId) {
        if (args.where.status?.in?.includes("DIKONFIRMASI")) {
          return Promise.resolve(10); // kursi pasti 10 == kuota 10
        }
        return Promise.resolve(0);
      }
      return Promise.resolve(0);
    });

    await expect(
      buatBooking("pat-1", "UMUM", targetDateStr, "Pusing"),
    ).rejects.toThrow("sudah penuh");

    expect(mockTx.appointment.create).not.toHaveBeenCalled();
  });

  it("menerima booking sebagai daftar tunggu bila kuota terisi oleh MENUNGGU namun kursi pasti masih tersedia", async () => {
    mockTx.appointment.count.mockImplementation((args) => {
      if (args?.where?.tanggal && !args?.where?.patientId) {
        if (args.where.status === "MENUNGGU") return Promise.resolve(10);
        return Promise.resolve(0); // kursi pasti 0 < 10
      }
      return Promise.resolve(0);
    });

    const res = await buatBooking("pat-1", "UMUM", targetDateStr, "Antre daftar tunggu");
    expect(res.daftarTunggu).toBe(true);
    expect(mockTx.appointment.create).toHaveBeenCalledTimes(1);
  });

  it("menolak booking bila total kursi pasti + MENUNGGU sudah mencapai kuota + BATAS_DAFTAR_TUNGGU", async () => {
    mockTx.appointment.count.mockImplementation((args) => {
      if (args?.where?.tanggal && !args?.where?.patientId) {
        if (args.where.status === "MENUNGGU") return Promise.resolve(8);
        return Promise.resolve(5); // 5 + 8 = 13 == 10 + 3
      }
      return Promise.resolve(0);
    });

    await expect(
      buatBooking("pat-1", "UMUM", targetDateStr, "Penuh total"),
    ).rejects.toThrow("sudah penuh");

    expect(mockTx.appointment.create).not.toHaveBeenCalled();
  });

  it("menolak jika pasien sudah memiliki janji aktif pada tanggal yang sama", async () => {
    mockTx.appointment.findFirst.mockResolvedValue({
      id: "appt-old",
      patientId: "pat-1",
      status: "MENUNGGU",
    });

    await expect(
      buatBooking("pat-1", "UMUM", targetDateStr),
    ).rejects.toThrow("Pasien sudah memiliki janji temu aktif pada tanggal ini");

    expect(mockTx.appointment.create).not.toHaveBeenCalled();
  });

  it("menolak jika pasien sudah memiliki batas maksimal 3 janji temu aktif mendatang", async () => {
    mockTx.appointment.count.mockImplementation((args) => {
      if (!args?.where?.patientId) return Promise.resolve(0);
      return Promise.resolve(3);
    });

    await expect(
      buatBooking("pat-1", "UMUM", targetDateStr),
    ).rejects.toThrow("maksimal 3 janji temu aktif mendatang");

    expect(mockTx.appointment.create).not.toHaveBeenCalled();
  });

  it("memvalidasi kelayakan jenis ANC dan menolak jika tidak layak", async () => {
    // Pasien laki-laki tidak boleh ANC
    mockTx.patient.findUnique.mockResolvedValue({
      id: "pat-1",
      jenisKelamin: "LAKI_LAKI",
      tanggalLahir: new Date("1995-05-15"),
    });

    await expect(
      buatBooking("pat-1", "ANC", targetDateStr),
    ).rejects.toThrow("Pasien tidak memenuhi kriteria untuk pelayanan ANC.");

    expect(mockTx.appointment.create).not.toHaveBeenCalled();
  });

  it("memvalidasi kelayakan jenis KB dan menolak jika tidak layak", async () => {
    // Pasien laki-laki tidak boleh KB
    mockTx.patient.findUnique.mockResolvedValue({
      id: "pat-1",
      jenisKelamin: "LAKI_LAKI",
      tanggalLahir: new Date("1995-05-15"),
    });

    await expect(
      buatBooking("pat-1", "KB", targetDateStr),
    ).rejects.toThrow("Pasien tidak memenuhi kriteria untuk pelayanan KB.");

    expect(mockTx.appointment.create).not.toHaveBeenCalled();
  });

  it("memvalidasi kelayakan jenis IMUNISASI dan menolak jika usia melebihi 18 bulan", async () => {
    // Pasien usia 5 tahun tidak boleh imunisasi rutin
    mockTx.patient.findUnique.mockResolvedValue({
      id: "pat-1",
      jenisKelamin: "PEREMPUAN",
      tanggalLahir: new Date("2020-01-01"),
    });

    await expect(
      buatBooking("pat-1", "IMUNISASI", targetDateStr),
    ).rejects.toThrow("Pasien tidak memenuhi kriteria untuk pelayanan Imunisasi.");

    expect(mockTx.appointment.create).not.toHaveBeenCalled();
  });

  it("berhasil membuat janji temu baru jika semua syarat dan kelayakan terpenuhi", async () => {
    const res = await buatBooking("pat-1", "ANC", targetDateStr, "Pemeriksaan rutin");
    expect(res).toBeDefined();
    expect(mockTx.appointment.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          patientId: "pat-1",
          jenis: "ANC",
          status: "MENUNGGU",
        }),
      }),
    );
  });
});

describe("ubahStatusBooking - Transisi Status Janji Temu", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTx.clinicSetting.findFirst.mockResolvedValue({
      id: 1,
      kuotaHarian: 10,
    });
    mockTx.appointment.count.mockResolvedValue(0);
  });

  it("berhasil mengonfirmasi janji temu oleh bidan dalam transaksi dengan pg_advisory_xact_lock", async () => {
    mockTx.appointment.findUnique.mockResolvedValue({
      id: "appt-1",
      patientId: "pat-1",
      status: "MENUNGGU",
      tanggal: parsePureUtcDate("2099-01-05"),
    } as unknown as Appointment);

    mockTx.appointment.update.mockResolvedValue({
      id: "appt-1",
      status: "DIKONFIRMASI",
    } as unknown as Appointment);

    const res = await ubahStatusBooking("appt-1", "DIKONFIRMASI", "BIDAN");
    expect(res.status).toBe("DIKONFIRMASI");
    expect(mockTx.$executeRaw).toHaveBeenCalled();
    expect(JSON.stringify(mockTx.$executeRaw.mock.calls[0][0])).toContain(
      "pg_advisory_xact_lock",
    );
  });

  it("menolak konfirmasi bidan bila kursi pasti (DIKONFIRMASI+SELESAI) sudah mencapai kuotaHarian", async () => {
    mockTx.clinicSetting.findFirst.mockResolvedValue({
      id: 1,
      kuotaHarian: 3,
    });
    mockTx.appointment.findUnique.mockResolvedValue({
      id: "appt-wait",
      patientId: "pat-4",
      status: "MENUNGGU",
      tanggal: parsePureUtcDate("2099-01-05"),
    } as unknown as Appointment);
    mockTx.appointment.count.mockResolvedValue(3);

    await expect(
      ubahStatusBooking("appt-wait", "DIKONFIRMASI", "BIDAN"),
    ).rejects.toThrow(
      "Kuota hari ini sudah terisi penuh oleh janji yang dikonfirmasi",
    );

    expect(mockTx.$executeRaw).toHaveBeenCalled();
    expect(mockTx.appointment.update).not.toHaveBeenCalled();
  });

  it("menolak penolakan janji temu jika alasan tidak diisi", async () => {
    vi.mocked(prisma.appointment.findUnique).mockResolvedValue({
      id: "appt-1",
      patientId: "pat-1",
      status: "MENUNGGU",
      tanggal: parsePureUtcDate("2099-01-05"),
    } as unknown as Appointment);

    await expect(
      ubahStatusBooking("appt-1", "DITOLAK", "BIDAN", ""),
    ).rejects.toThrow("Alasan wajib diisi");

    expect(prisma.appointment.update).not.toHaveBeenCalled();
  });

  it("menolak pembatalan oleh bidan jika alasan kurang dari 3 karakter", async () => {
    vi.mocked(prisma.appointment.findUnique).mockResolvedValue({
      id: "appt-1",
      patientId: "pat-1",
      status: "DIKONFIRMASI",
      tanggal: parsePureUtcDate("2099-01-05"),
    } as unknown as Appointment);

    await expect(
      ubahStatusBooking("appt-1", "BATAL", "BIDAN", "ab"),
    ).rejects.toThrow("minimal 3 karakter");
  });
});
