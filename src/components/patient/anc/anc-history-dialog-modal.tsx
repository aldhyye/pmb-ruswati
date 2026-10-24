import React from "react";
import { PregnancyHistoryDialog } from "@/components/patient/PregnancyHistoryDialog";
import type { PregnancyHistoryRecordItem } from "@/app/bidan/pasien/[id]/riwayat-kehamilan/actions";

interface AncHistoryDialogModalProps {
  isOpen: boolean;
  onClose: () => void;
  patientId: string;
  patientTahunLahir?: number;
  editingHistory: PregnancyHistoryRecordItem | null;
  setDraftHistories: React.Dispatch<React.SetStateAction<PregnancyHistoryRecordItem[]>>;
  setSavedHistories: React.Dispatch<React.SetStateAction<PregnancyHistoryRecordItem[]>>;
  setRiwayatError: (err: string | null) => void;
}

export function AncHistoryDialogModal({
  isOpen,
  onClose,
  patientId,
  patientTahunLahir,
  editingHistory,
  setDraftHistories,
  setSavedHistories,
  setRiwayatError,
}: AncHistoryDialogModalProps) {
  const updateList = (
    setter: React.Dispatch<React.SetStateAction<PregnancyHistoryRecordItem[]>>,
    record: PregnancyHistoryRecordItem,
  ) => {
    setter((prev) => {
      const idx = prev.findIndex((d) => d.id === record.id);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = record;
        return updated.sort((a, b) => a.tahun - b.tahun);
      }
      return [...prev, record].sort((a, b) => a.tahun - b.tahun);
    });
    setRiwayatError(null);
    onClose();
  };

  return (
    <PregnancyHistoryDialog
      isOpen={isOpen}
      onClose={onClose}
      patientId={patientId}
      patientTahunLahir={patientTahunLahir}
      initialData={editingHistory}
      onSaveDraft={(record) => updateList(setDraftHistories, record)}
      onSuccess={(record) => updateList(setSavedHistories, record)}
    />
  );
}
