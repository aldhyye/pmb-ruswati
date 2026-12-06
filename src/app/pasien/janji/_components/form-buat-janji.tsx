"use client";

import React, { useState } from "react";
import { useActionState } from "react";
import { CheckCircle2, AlertCircle, CalendarPlus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Step1PilihJenis } from "./step1-pilih-jenis";
import { Step2PilihTanggal } from "./step2-pilih-tanggal";
import { buatJanjiPasienAction, type BookingActionState } from "../actions";
import type { KetersediaanTanggalResult } from "@/lib/queries/booking";
import type { JenisJanji } from "@/lib/validation/janji";

interface FormBuatJanjiProps {
  patient: {
    id: string;
    nama: string;
    jenisKelamin: string;
    tanggalLahir: Date | string;
  };
  ketersediaan: KetersediaanTanggalResult[];
  noWhatsapp?: string | null;
}

export function FormBuatJanji({
  patient,
  ketersediaan,
  noWhatsapp,
}: FormBuatJanjiProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [selectedJenis, setSelectedJenis] = useState<JenisJanji | null>(null);
  const [selectedTanggal, setSelectedTanggal] = useState<string>("");
  const [keluhan, setKeluhan] = useState<string>("");

  const [state, formAction, isPending] = useActionState<BookingActionState, FormData>(
    buatJanjiPasienAction,
    {},
  );

  const handleReset = () => {
    setStep(1);
    setSelectedJenis(null);
    setSelectedTanggal("");
    setKeluhan("");
    window.location.reload();
  };

  if (state.success) {
    return (
      <div className="p-6 bg-card border border-line rounded-xl text-center space-y-4">
        <div className="w-12 h-12 bg-success-bg text-success rounded-full flex items-center justify-center mx-auto">
          <CheckCircle2 size={24} aria-hidden />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-ink">
            {state.daftarTunggu ? "Masuk Daftar Tunggu" : "Permintaan Terkirim"}
          </h2>
          <p className="text-sm text-ink-2">
            {state.message || "Permintaan terkirim. Menunggu konfirmasi bidan."}
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          onClick={handleReset}
          className="min-h-12 px-6"
        >
          Buat Janji Lain
        </Button>
      </div>
    );
  }

  return (
    <div className="bg-card border border-line rounded-xl p-5 sm:p-6 space-y-5">
      <div className="border-b border-line pb-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-ink flex items-center gap-2">
            <CalendarPlus size={18} className="text-teal-700" aria-hidden />
            Buat Janji Kunjungan
          </h2>
          <p className="text-xs text-ink-2 mt-0.5">
            Daftarkan janji temu mulai besok hari kerja.
          </p>
        </div>
        <div className="text-xs font-semibold text-teal-800 bg-teal-50 px-2.5 py-1 rounded-full border border-teal-200">
          Langkah {step} dari 2
        </div>
      </div>

      {state.errors && state.errors.length > 0 && (
        <div
          role="alert"
          className="p-3.5 bg-danger-bg border border-danger/30 rounded-lg text-danger text-sm flex items-start gap-2.5"
        >
          <AlertCircle size={18} className="shrink-0 mt-0.5" aria-hidden />
          <div className="space-y-0.5">
            {state.errors.map((err, i) => (
              <p key={i}>{err}</p>
            ))}
          </div>
        </div>
      )}

      {step === 1 ? (
        <Step1PilihJenis
          patient={patient}
          selectedJenis={selectedJenis}
          onSelectJenis={(jenis) => setSelectedJenis(jenis)}
          onLanjut={() => {
            if (selectedJenis) {
              setStep(2);
            }
          }}
        />
      ) : (
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="jenis" value={selectedJenis || ""} />
          <input type="hidden" name="tanggal" value={selectedTanggal} />
          <Step2PilihTanggal
            jenis={selectedJenis!}
            ketersediaan={ketersediaan}
            selectedTanggal={selectedTanggal}
            keluhan={keluhan}
            noWhatsapp={noWhatsapp}
            isPending={isPending}
            onSelectTanggal={(tgl) => setSelectedTanggal(tgl)}
            onChangeKeluhan={(val) => setKeluhan(val)}
            onUbahJenis={() => setStep(1)}
          />
        </form>
      )}
    </div>
  );
}
