"use client";

import { useState, useRef, useEffect } from "react";
import { validasiDanBentukItemObat } from "./validasi-obat-input";
import type { ActiveMedicineOption, PrescribedMedicineItem } from "./types";

interface UsePenyusunObatParams {
  activeMedicines: ActiveMedicineOption[];
  existingItems: PrescribedMedicineItem[];
  editingIndex: number | null;
  editingItem: PrescribedMedicineItem | null;
  onAdd: (item: PrescribedMedicineItem) => void;
  onUpdate: (index: number, item: PrescribedMedicineItem) => void;
  onCancelEdit?: () => void;
}

export function usePenyusunObat({
  activeMedicines,
  existingItems,
  editingIndex,
  editingItem,
  onAdd,
  onUpdate,
  onCancelEdit,
}: UsePenyusunObatParams) {
  const [selectedMed, setSelectedMed] = useState<ActiveMedicineOption | null>(null);
  const [customNama, setCustomNama] = useState("");
  const [isCustom, setIsCustom] = useState(false);
  const [jumlah, setJumlah] = useState("1");
  const [satuanCustom, setSatuanCustom] = useState("");
  const [aturanPakai, setAturanPakai] = useState("");
  const [builderError, setBuilderError] = useState<string | null>(null);

  const pemilihInputRef = useRef<HTMLInputElement>(null);
  const jumlahInputRef = useRef<HTMLInputElement>(null);
  const satuanInputRef = useRef<HTMLInputElement>(null);
  const aturanPakaiInputRef = useRef<HTMLInputElement>(null);

  const [prevEditingIndex, setPrevEditingIndex] = useState(editingIndex);
  if (editingIndex !== prevEditingIndex) {
    setPrevEditingIndex(editingIndex);
    if (editingIndex !== null && editingItem) {
      if (editingItem.medicineId) {
        const found = activeMedicines.find((m) => m.id === editingItem.medicineId);
        setSelectedMed(found || null);
        setCustomNama("");
        setIsCustom(false);
        setSatuanCustom("");
        setJumlah(
          editingItem.jumlahKeluar
            ? String(editingItem.jumlahKeluar)
            : editingItem.jumlah?.replace(/[^0-9]/g, "") || "1",
        );
      } else {
        setSelectedMed(null);
        setCustomNama(editingItem.namaObat);
        setIsCustom(true);
        setSatuanCustom(editingItem.satuan || "");
        setJumlah(editingItem.jumlah?.split(/\s+/)[0] || "1");
      }
      setAturanPakai(editingItem.aturanPakai || "");
      setBuilderError(null);
    }
  }

  useEffect(() => {
    if (editingIndex !== null) {
      jumlahInputRef.current?.focus();
      jumlahInputRef.current?.select();
    }
  }, [editingIndex]);

  const handleSelectMedicine = (med: ActiveMedicineOption) => {
    setSelectedMed(med);
    setCustomNama("");
    setIsCustom(false);
    setSatuanCustom("");
    setBuilderError(null);
    if (!jumlah || jumlah === "0") setJumlah("1");
    setTimeout(() => {
      jumlahInputRef.current?.focus();
      jumlahInputRef.current?.select();
    }, 50);
  };

  const handleConvertToCustom = (nama: string) => {
    setSelectedMed(null);
    setCustomNama(nama);
    setIsCustom(true);
    setSatuanCustom("");
    setBuilderError(null);
    setTimeout(() => {
      jumlahInputRef.current?.focus();
      jumlahInputRef.current?.select();
    }, 50);
  };

  const handleReset = () => {
    setSelectedMed(null);
    setCustomNama("");
    setIsCustom(false);
    setJumlah("1");
    setSatuanCustom("");
    setAturanPakai("");
    setBuilderError(null);
    onCancelEdit?.();
    setTimeout(() => {
      pemilihInputRef.current?.focus();
    }, 50);
  };

  const handleSubmit = () => {
    setBuilderError(null);
    const res = validasiDanBentukItemObat({
      selectedMed,
      customNama,
      jumlah,
      satuan: isCustom ? satuanCustom : selectedMed?.satuan,
      aturanPakai,
      existingItems,
      editingIndex,
    });

    if (!res.success) {
      setBuilderError(res.error);
      if (!selectedMed && !customNama.trim()) {
        pemilihInputRef.current?.focus();
      } else if (isCustom && !satuanCustom.trim()) {
        satuanInputRef.current?.focus();
      } else {
        jumlahInputRef.current?.focus();
      }
      return;
    }

    if (editingIndex !== null) {
      onUpdate(editingIndex, res.item);
    } else {
      onAdd(res.item);
    }
    handleReset();
  };

  const handleKeyDownEnter = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSubmit();
    }
  };

  const currentDisplayValue = selectedMed ? selectedMed.nama : customNama;

  return {
    selectedMed,
    customNama,
    isCustom,
    jumlah,
    setJumlah,
    satuanCustom,
    setSatuanCustom,
    aturanPakai,
    setAturanPakai,
    builderError,
    currentDisplayValue,
    pemilihInputRef,
    jumlahInputRef,
    satuanInputRef,
    aturanPakaiInputRef,
    handleSelectMedicine,
    handleConvertToCustom,
    handleReset,
    handleSubmit,
    handleKeyDownEnter,
  };
}
