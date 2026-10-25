import { describe, it, expect, vi, beforeEach } from "vitest";
import { buatBooking, ubahStatusBooking } from "../booking";
import { parsePureUtcDate } from "@/lib/pregnancy";
import type { Appointment } from "@/generated/prisma/client";

const mockTx = {
  $executeRaw: vi.fn().mockResolvedValue(1),
  clinicSetting: {
    findFirst: vi.fn(),
  },
  clinicClosure: {
    findUnique: vi.fn(),
  },
  appointment: {
    count: vi.fn(),
    findFirst: vi.fn(),
    create: vi.fn(),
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
      status: "MENUNGGU",
      tanggal: parsePureUtcDate(targetDateStr),
    });
  });

  it("memanggil kunci advisory pg_advisory_xact_lock pada tanggal yang dipilih", async () => {
    await buatBooking("pat-1", targetDateStr, "Pemeriksaan umum");

    expect(mockTx.$executeRaw).toHaveBeenCalled();
    const rawCall = mockTx.$executeRaw.mock.calls[0][0];
    expect(JSON.stringify(rawCall)).toContain("pg_advisory_xact_lock");
  });

  it("menolak booking jika kuota harian pada tanggal tersebut sudah penuh", async () => {
    mockTx.appointment.count.mockImplementation((args) => {
      if (args?.where?.tanggal && !args?.where?.patientId) {
        return Promise.resolve(10); // terisi 10
      }
      return Promise.resolve(0);
    });

    await expect(
      buatBooking("pat-1", targetDateStr, "Pusing"),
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
      buatBooking("pat-1", targetDateStr),
    ).rejects.toThrow("Pasien sudah memiliki janji temu aktif pada tanggal ini");

    expect(mockTx.appointment.create).not.toHaveBeenCalled();
  });

  it("menolak jika pasien sudah memiliki batas maksimal 3 janji temu aktif mendatang", async () => {
    mockTx.appointment.count.mockImplementation((args) => {
      if (!args?.where?.patientId) return Promise.resolve(0);
      return Promise.resolve(3);
    });

    await expect(
      buatBooking("pat-1", targetDateStr),
    ).rejects.toThrow("maksimal 3 janji temu aktif mendatang");

    expect(mockTx.appointment.create).not.toHaveBeenCalled();
  });

  it("berhasil membuat janji temu baru jika semua syarat terpenuhi", async () => {
    const res = await buatBooking("pat-1", targetDateStr, "Pemeriksaan rutin");
    expect(res).toBeDefined();
    expect(mockTx.appointment.create).toHaveBeenCalled();
  });
});

describe("ubahStatusBooking - Transisi Status Janji Temu", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("berhasil mengonfirmasi janji temu oleh bidan", async () => {
    vi.mocked(prisma.appointment.findUnique).mockResolvedValue({
      id: "appt-1",
      patientId: "pat-1",
      status: "MENUNGGU",
      tanggal: parsePureUtcDate("2099-01-05"),
    } as unknown as Appointment);

    vi.mocked(prisma.appointment.update).mockResolvedValue({
      id: "appt-1",
      status: "DIKONFIRMASI",
    } as unknown as Appointment);

    const res = await ubahStatusBooking("appt-1", "DIKONFIRMASI", "BIDAN");
    expect(res.status).toBe("DIKONFIRMASI");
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
