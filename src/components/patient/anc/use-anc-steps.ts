import { useState } from "react";
import type { UseFormTrigger, FieldErrors } from "react-hook-form";
import type { AncVisitInput } from "@/lib/validation/anc";
import { petakanGalatWizard } from "@/lib/validation/pemetaan-galat";

export type AncStep = 1 | 2 | 3 | 4;

interface UseAncStepsProps {
  trigger: UseFormTrigger<AncVisitInput>;
  isFirstAnc: boolean;
  riwayatPilihan: "" | "PERTAMA" | "ADA_RIWAYAT";
  activeHistoriesCount: number;
  setRiwayatError: (err: string | null) => void;
}

export function useAncSteps({
  trigger,
  isFirstAnc,
  riwayatPilihan,
  activeHistoriesCount,
  setRiwayatError,
}: UseAncStepsProps) {
  const [step, setStep] = useState<AncStep>(1);

  const goToStep = (s: AncStep) => {
    setStep(s);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleNextStep1 = async () => {
    const valid = await trigger([
      "tanggalKunjungan",
      "hpht",
      "sistolik",
      "diastolik",
      "beratBadanKg",
      "tinggiBadanCm",
      "lilaCm",
      "keluhan",
    ]);
    if (valid) {
      goToStep(2);
    }
  };

  const handleNextStep2 = async () => {
    const valid = await trigger(["tinggiFundusCm", "djj", "statusTd"]);
    if (!valid) return;

    if (isFirstAnc) {
      if (!riwayatPilihan) {
        setRiwayatError(
          "Pilih apakah pasien memiliki riwayat kehamilan sebelumnya atau merupakan kehamilan pertama.",
        );
        return;
      }
      if (riwayatPilihan === "ADA_RIWAYAT" && activeHistoriesCount === 0) {
        setRiwayatError(
          "Tambahkan minimal satu riwayat kehamilan sebelumnya atau pilih kehamilan pertama.",
        );
        return;
      }
    }

    setRiwayatError(null);
    goToStep(3);
  };

  const handleNextStep3 = () => {
    goToStep(4);
  };

  const handleFormError = (fieldErrors: FieldErrors<AncVisitInput>) => {
    const pemetaan = petakanGalatWizard({ clientErrors: fieldErrors });
    if (pemetaan.langkahPertama !== null) {
      goToStep(pemetaan.langkahPertama as AncStep);
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return {
    step,
    setStep,
    goToStep,
    handleNextStep1,
    handleNextStep2,
    handleNextStep3,
    handleFormError,
  };
}
