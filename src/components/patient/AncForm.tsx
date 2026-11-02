"use client";

import React, { useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ancVisitSchema, type AncVisitInput } from "@/lib/validation/anc";
import type { AncActionState } from "@/app/bidan/pasien/[id]/kunjungan/anc/actions";
import type { StatusTdCode } from "@/lib/td";
import type { PregnancyHistoryRecordItem } from "@/app/bidan/pasien/[id]/riwayat-kehamilan/actions";
import { useOnlineStatus } from "./anc/use-online-status";
import { useAncDraft } from "./anc/use-anc-draft";
import { useAncCalculations } from "./anc/use-anc-calculations";
import { useAncSteps } from "./anc/use-anc-steps";
import { submitAncVisit } from "./anc/anc-submit-helper";
import { AncWizardHeader } from "./anc/anc-wizard-header";
import { AncStep1 } from "./anc/anc-step-1";
import { AncStep2 } from "./anc/anc-step-2";
import { AncStep3 } from "./anc/anc-step-3";
import { AncStep4 } from "./anc/anc-step-4";
import { AncHistoryDialogModal } from "./anc/anc-history-dialog-modal";
import { getAncDefaultValues } from "./anc/anc-default-values";

import { petakanGalatWizard } from "@/lib/validation/pemetaan-galat";
import type { AncStep } from "./anc/use-anc-steps";
import type { ActiveMedicineOption } from "@/components/obat-diberikan/types";

interface AncFormProps {
  patientId: string;
  patientNama: string;
  rmSeq: number;
  patientTahunLahir?: number;
  lastHpht?: string | null;
  lastTb?: number | null;
  lastStatusTd?: StatusTdCode | string | null;
  initialPregnancyHistories?: PregnancyHistoryRecordItem[];
  isFirstAnc?: boolean;
  activeMedicines?: ActiveMedicineOption[];
  frequentMedicineIds?: string[];
  mode?: "create" | "edit";
  recordId?: string;
  initialData?: Partial<AncVisitInput>;
  terakhirDiperbarui?: string;
}

export function AncForm({
  patientId,
  patientNama,
  patientTahunLahir,
  lastHpht,
  lastTb,
  lastStatusTd,
  initialPregnancyHistories = [],
  isFirstAnc = false,
  activeMedicines = [],
  frequentMedicineIds = [],
  mode = "create",
  recordId,
  initialData,
  terakhirDiperbarui,
}: AncFormProps) {
  const isEditMode = mode === "edit";
  const isOnline = useOnlineStatus();
  const [isPending, startTransition] = useTransition();
  const [serverState, setServerState] = useState<AncActionState>({});
  const [alasanKoreksi, setAlasanKoreksi] = useState("");

  const [isHistoryDialogOpen, setIsHistoryDialogOpen] = useState(false);
  const [editingHistory, setEditingHistory] = useState<PregnancyHistoryRecordItem | null>(null);

  const initialStatusTd = lastStatusTd && lastStatusTd !== "TIDAK_TAHU" ? (lastStatusTd as StatusTdCode) : undefined;
  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    trigger,
    formState: { errors },
  } = useForm<AncVisitInput>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(ancVisitSchema) as any,
    mode: "onBlur",
    defaultValues: initialData
      ? { ...getAncDefaultValues(lastTb, lastHpht, initialStatusTd), ...initialData }
      : getAncDefaultValues(lastTb, lastHpht, initialStatusTd),
  });

  const formValues = useWatch({ control }) as Partial<AncVisitInput>;
  const hphtVal = useWatch({ control, name: "hpht" });
  const kunjunganVal = useWatch({ control, name: "tanggalKunjungan" });

  const {
    savedHistories,
    setSavedHistories,
    draftHistories,
    setDraftHistories,
    riwayatPilihan,
    setRiwayatPilihan,
    riwayatError,
    setRiwayatError,
    draftRestored,
    handleResetDraft,
    clearDraft,
    stockWarnings,
  } = useAncDraft({
    patientId,
    initialPregnancyHistories,
    lastTb,
    lastHpht,
    initialStatusTd,
    formValues,
    reset,
    activeMedicines,
    disabled: isEditMode,
  });

  const {
    activeHistories,
    gpaResult,
    liveImt,
    liveKategori,
    liveRisikoKek,
    calculatedResults,
    debouncedResults,
  } = useAncCalculations({
    formValues,
    hphtVal,
    kunjunganVal,
    trigger,
    isFirstAnc,
    riwayatPilihan,
    savedHistories,
    draftHistories,
  });

  const {
    step,
    goToStep,
    handleNextStep1,
    handleNextStep2,
    handleNextStep3,
    handleFormError,
  } = useAncSteps({
    trigger,
    isFirstAnc,
    riwayatPilihan,
    activeHistoriesCount: activeHistories.length,
    setRiwayatError,
  });

  const onSubmit = (data: AncVisitInput) => {
    startTransition(async () => {
      const result = await submitAncVisit({
        patientId,
        data,
        isFirstAnc,
        riwayatPilihan,
        draftHistories,
        mode,
        recordId,
        alasanKoreksi,
        terakhirDiperbarui,
      });

      if (result) {
        setServerState(result);
        const pemetaanServer = petakanGalatWizard({
          serverErrors: result.errors,
          serverFieldErrors: result.fieldErrors,
        });
        if (pemetaanServer.langkahPertama !== null) {
          goToStep(pemetaanServer.langkahPertama as AncStep);
        } else {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      } else {
        clearDraft();
      }
    });
  };

  const pemetaan = petakanGalatWizard({
    clientErrors: errors,
    serverErrors: serverState.errors,
    serverFieldErrors: serverState.fieldErrors,
  });

  return (
    <div className="mx-auto space-y-6 transition-all duration-200 max-w-140">
      <AncWizardHeader
        patientId={patientId}
        patientNama={patientNama}
        step={step}
        isOnline={isOnline}
        draftRestored={draftRestored}
        onResetDraft={() => {
          handleResetDraft();
          goToStep(1);
        }}
        allErrors={pemetaan.daftarPesanRingkasan}
        onGoToStep={(s) => goToStep(s)}
      />

      <form onSubmit={handleSubmit(onSubmit, handleFormError)} noValidate className="space-y-6 scroll-pb-28 pb-4">
        {step === 1 && (
          <AncStep1
            register={register}
            errors={errors}
            patientId={patientId}
            lastHpht={lastHpht}
            debouncedResults={debouncedResults}
            onNext={handleNextStep1}
          />
        )}

        {step === 2 && (
          <AncStep2
            register={register}
            setValue={setValue}
            errors={errors}
            formValues={formValues}
            isFirstAnc={isFirstAnc}
            patientId={patientId}
            gpaResult={gpaResult}
            savedHistories={savedHistories}
            draftHistories={draftHistories}
            setDraftHistories={setDraftHistories}
            activeHistories={activeHistories}
            riwayatPilihan={riwayatPilihan}
            setRiwayatPilihan={setRiwayatPilihan}
            riwayatError={riwayatError}
            setRiwayatError={setRiwayatError}
            onOpenAddHistory={() => { setEditingHistory(null); setIsHistoryDialogOpen(true); }}
            onOpenEditHistory={(h) => { setEditingHistory(h); setIsHistoryDialogOpen(true); }}
            onBack={() => goToStep(1)}
            onNext={handleNextStep2}
          />
        )}

        {step === 3 && (
          <AncStep3
            setValue={setValue}
            formValues={formValues}
            activeMedicines={activeMedicines}
            frequentMedicineIds={frequentMedicineIds}
            stockWarnings={stockWarnings}
            itemErrors={pemetaan.galatPerBarisObat}
            onNext={handleNextStep3}
            onBack={() => goToStep(2)}
          />
        )}

        {step === 4 && (
          <AncStep4
            register={register}
            formValues={formValues}
            calculatedResults={calculatedResults}
            liveImt={liveImt}
            liveKategori={liveKategori}
            liveRisikoKek={liveRisikoKek}
            isFirstAnc={isFirstAnc}
            riwayatPilihan={riwayatPilihan}
            gpaResult={gpaResult}
            activeHistories={activeHistories}
            isPending={isPending}
            onGoToStep={(s) => goToStep(s)}
            onBack={() => goToStep(3)}
            isEditMode={isEditMode}
            alasanKoreksi={alasanKoreksi}
            onAlasanKoreksiChange={setAlasanKoreksi}
          />
        )}

      </form>

      <AncHistoryDialogModal
        isOpen={isHistoryDialogOpen}
        onClose={() => { setIsHistoryDialogOpen(false); setEditingHistory(null); }}
        patientId={patientId}
        patientTahunLahir={patientTahunLahir}
        editingHistory={editingHistory}
        setDraftHistories={setDraftHistories}
        setSavedHistories={setSavedHistories}
        setRiwayatError={setRiwayatError}
      />
    </div>
  );
}
