"use client";

import React from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import type {
  PregnancyHistoryFormValues,
  PregnancyHistoryDialogProps,
} from "./pregnancy-history/pregnancy-history-types";
import { usePregnancyHistoryForm } from "./pregnancy-history/use-pregnancy-history-form";
import { PregnancyHistoryStage1 } from "./pregnancy-history/pregnancy-history-stage-1";
import { PregnancyHistoryStage2 } from "./pregnancy-history/pregnancy-history-stage-2";

export type { PregnancyHistoryFormValues };

export function PregnancyHistoryDialog({
  isOpen,
  onClose,
  patientId,
  patientTahunLahir,
  initialData,
  onSuccess,
  onSaveDraft,
}: PregnancyHistoryDialogProps) {
  const {
    isEdit,
    isPending,
    serverState,
    stage,
    setStage,
    changeNotification,
    setChangeNotification,
    register,
    handleSubmit,
    errors,
    watchedHasil,
    isKeguguran,
    isLahirHidup,
    showKeguguranWarning,
    handleSelectHasil,
    onSubmit,
    allErrors,
  } = usePregnancyHistoryForm({
    isOpen,
    onClose,
    patientId,
    patientTahunLahir,
    initialData,
    onSuccess,
    onSaveDraft,
  });

  if (!isOpen || typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pregnancy-history-dialog-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-ink/50 backdrop-blur-xs"
    >
      <div className="w-full sm:max-w-lg bg-card rounded-t-2xl sm:rounded-2xl border border-line shadow-none overflow-hidden max-h-[90dvh] flex flex-col animate-in fade-in zoom-in-95 duration-150">
        {/* Header Dialog */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-line bg-sunken/40">
          <div>
            <h2
              id="pregnancy-history-dialog-title"
              className="text-base sm:text-lg font-semibold text-ink"
            >
              {isEdit ? "Ubah Riwayat Kehamilan" : "Tambah Riwayat Kehamilan"}
            </h2>
            <p className="text-xs text-ink-2 mt-0.5">
              {stage === 1
                ? "Tahap 1 dari 2: Pilih hasil kehamilan"
                : "Tahap 2 dari 2: Rincian riwayat kehamilan"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="p-1.5 -mr-1 rounded-md text-ink-2 hover:text-ink hover:bg-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
          >
            <X size={18} aria-hidden />
          </button>
        </div>

        {stage === 1 ? (
          <PregnancyHistoryStage1
            changeNotification={changeNotification}
            onSelectHasil={handleSelectHasil}
            onClose={onClose}
          />
        ) : (
          <PregnancyHistoryStage2
            watchedHasil={watchedHasil}
            onGoToStage1={() => {
              setChangeNotification(
                "Mengganti hasil kehamilan mengosongkan isian yang tidak berlaku untuk hasil baru.",
              );
              setStage(1);
            }}
            allErrors={allErrors}
            register={register}
            errors={errors}
            serverState={serverState}
            showKeguguranWarning={showKeguguranWarning}
            isKeguguran={isKeguguran}
            isLahirHidup={isLahirHidup}
            handleSubmit={handleSubmit}
            onSubmit={onSubmit}
            onClose={onClose}
            isPending={isPending}
            isEdit={isEdit}
          />
        )}
      </div>
    </div>,
    document.body,
  );
}
