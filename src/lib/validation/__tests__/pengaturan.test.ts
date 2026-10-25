import { describe, it, expect } from "vitest";
import {
  clinicSettingSchema,
  clinicClosureSchema,
} from "../pengaturan";
import { getTodayJakartaYmd } from "@/lib/pregnancy";

describe("clinicSettingSchema - Validasi Pengaturan Praktik", () => {
  it("menerima pengaturan yang valid dan mengurutkan hariBuka", () => {
    const input = {
      kuotaHarian: "15",
      hariBuka: [5, 1, 3],
      maksHariBooking: "30",
    };
    const res = clinicSettingSchema.safeParse(input);
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.kuotaHarian).toBe(15);
      expect(res.data.hariBuka).toBe("1,3,5");
      expect(res.data.maksHariBooking).toBe(30);
    }
  });

  it("menolak kuota harian < 1 atau > 100", () => {
    expect(
      clinicSettingSchema.safeParse({
        kuotaHarian: 0,
        hariBuka: [1],
        maksHariBooking: 14,
      }).success,
    ).toBe(false);

    expect(
      clinicSettingSchema.safeParse({
        kuotaHarian: 101,
        hariBuka: [1],
        maksHariBooking: 14,
      }).success,
    ).toBe(false);
  });

  it("menolak jika hariBuka kosong", () => {
    const res = clinicSettingSchema.safeParse({
      kuotaHarian: 10,
      hariBuka: [],
      maksHariBooking: 14,
    });
    expect(res.success).toBe(false);
  });

  it("menolak maksHariBooking di luar rentang 1 - 60", () => {
    expect(
      clinicSettingSchema.safeParse({
        kuotaHarian: 10,
        hariBuka: [1],
        maksHariBooking: 0,
      }).success,
    ).toBe(false);

    expect(
      clinicSettingSchema.safeParse({
        kuotaHarian: 10,
        hariBuka: [1],
        maksHariBooking: 61,
      }).success,
    ).toBe(false);
  });
});

describe("clinicClosureSchema - Validasi Tanggal Tutup", () => {
  it("menerima tanggal masa depan yang valid", () => {
    const res = clinicClosureSchema.safeParse({
      tanggal: "2099-12-31",
      alasan: "Libur akhir tahun",
    });
    expect(res.success).toBe(true);
  });

  it("menolak tanggal hari ini atau masa lalu", () => {
    const today = getTodayJakartaYmd();
    const resToday = clinicClosureSchema.safeParse({
      tanggal: today,
    });
    expect(resToday.success).toBe(false);

    const resPast = clinicClosureSchema.safeParse({
      tanggal: "2020-01-01",
    });
    expect(resPast.success).toBe(false);
  });

  it("menolak alasan melebihi 200 karakter", () => {
    const res = clinicClosureSchema.safeParse({
      tanggal: "2099-12-31",
      alasan: "a".repeat(201),
    });
    expect(res.success).toBe(false);
  });
});
