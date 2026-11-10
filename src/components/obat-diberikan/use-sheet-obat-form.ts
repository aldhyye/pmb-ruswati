"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { validasiDanBentukItemObat } from "./validasi-obat-input";
import { hitungPenguranganStok } from "@/lib/obat/pengurangan-stok";
import type { ActiveMedicineOption, PrescribedMedicineItem } from "./types";

interface UseSheetObatFormParams {
  isOpen: boolean;
  editingIndex: number | null;
  initialItem?: PrescribedMedicineItem | null;
  activeMedicines: ActiveMedicineOption[];
  existingItems: PrescribedMedicineItem[];
  onSubmit: (item: PrescribedMedicineItem, index: number | null) => void;
  onClose: () => void;
}

export function useSheetObatForm({
  isOpen,
  editingIndex,
  initialItem,
  activeMedicines,
  existingItems,
  onSubmit,
  onClose,
}: UseSheetObatFormParams) {
  const [query, setQuery] = useState("");
  const [selectedMed, setSelectedMed] = useState<ActiveMedicineOption | null>(null);
  const [customNama, setCustomNama] = useState("");
  const [isCustom, setIsCustom] = useState(false);
  const [jumlah, setJumlah] = useState("1");
  const [satuan, setSatuan] = useState("");
  const [kurangiStokManual, setKurangiStokManual] = useState("");
  const [aturanPakai, setAturanPakai] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);

  const [prevOpen, setPrevOpen] = useState(isOpen);
  const [prevInitialItem, setPrevInitialItem] = useState(initialItem);
  if (isOpen !== prevOpen || initialItem !== prevInitialItem) {
    setPrevOpen(isOpen);
    setPrevInitialItem(initialItem);
    if (isOpen) {
      if (initialItem) {
        if (initialItem.medicineId) {
          const found = activeMedicines.find((m) => m.id === initialItem.medicineId);
          setSelectedMed(found || null);
          setCustomNama("");
          setIsCustom(false);
          const itemSatuan = initialItem.satuan || found?.satuan || "";
          setSatuan(itemSatuan);
          const jmlOnly = initialItem.jumlah?.replace(new RegExp(`\\s*${itemSatuan}$`, "i"), "").trim();
          setJumlah(jmlOnly || "1");
          setKurangiStokManual(
            initialItem.jumlahKeluar !== null && initialItem.jumlahKeluar !== undefined
              ? String(initialItem.jumlahKeluar)
              : "",
          );
        } else {
          setSelectedMed(null);
          setCustomNama(initialItem.namaObat);
          setIsCustom(true);
          const itemSatuan = initialItem.satuan || "";
          setSatuan(itemSatuan);
          const jmlOnly = initialItem.jumlah?.replace(new RegExp(`\\s*${itemSatuan}$`, "i"), "").trim();
          setJumlah(jmlOnly || "1");
          setKurangiStokManual("");
        }
        setAturanPakai(initialItem.aturanPakai || "");
      } else {
        setSelectedMed(null);
        setCustomNama("");
        setIsCustom(false);
        setSatuan("");
        setKurangiStokManual("");
        setJumlah("1");
        setAturanPakai("");
      }
      setQuery("");
      setErrorMsg(null);
    }
  }

  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 50);
    return () => {
      document.body.style.overflow = originalOverflow;
      clearTimeout(timer);
    };
  }, [isOpen]);

  const stokTersediaEfektif = useMemo(() => {
    if (!selectedMed) return null;
    const isSame = Boolean(initialItem && initialItem.medicineId === selectedMed.id);
    const oldQty = isSame
      ? (initialItem?.jumlahKeluarLama ?? initialItem?.jumlahKeluar ?? (Number(initialItem?.jumlah) || 0))
      : 0;
    return (selectedMed.stokTersedia ?? 0) + oldQty;
  }, [selectedMed, initialItem]);

  const statusPengurangan = useMemo(() => {
    if (!selectedMed) return null;
    return hitungPenguranganStok({
      isCustom: false,
      satuanStok: selectedMed.satuan,
      stokTersedia: stokTersediaEfektif ?? selectedMed.stokTersedia,
      jumlahInput: jumlah,
      satuanInput: satuan,
      kurangiStokManual: kurangiStokManual.trim() !== "" ? kurangiStokManual : 0,
    });
  }, [selectedMed, stokTersediaEfektif, jumlah, satuan, kurangiStokManual]);

  const butuhKurangiStokManual = Boolean(selectedMed && statusPengurangan?.butuhManual);

  const handleSelectMed = (med: ActiveMedicineOption) => {
    if (med.stokTersedia <= 0) return;
    setSelectedMed(med);
    setCustomNama("");
    setIsCustom(false);
    setSatuan(med.satuan);
    setKurangiStokManual("");
    setQuery("");
    setErrorMsg(null);
    if (!jumlah || jumlah === "0") setJumlah("1");
  };

  const handleSelectCustom = () => {
    if (!query.trim()) return;
    setSelectedMed(null);
    setCustomNama(query.trim());
    setIsCustom(true);
    setSatuan("");
    setKurangiStokManual("");
    setErrorMsg(null);
  };

  const handleResetMedicine = () => {
    setSelectedMed(null);
    setCustomNama("");
    setIsCustom(false);
    setSatuan("");
  };

  const handleSave = () => {
    setErrorMsg(null);
    const res = validasiDanBentukItemObat({
      selectedMed,
      customNama,
      jumlah,
      satuan,
      kurangiStokManual: butuhKurangiStokManual ? kurangiStokManual : null,
      aturanPakai,
      existingItems,
      editingIndex,
    });

    if (!res.success) {
      setErrorMsg(res.error);
      return;
    }

    onSubmit(res.item, editingIndex);
    onClose();
  };

  return {
    query,
    setQuery,
    selectedMed,
    stokTersediaEfektif,
    customNama,
    isCustom,
    jumlah,
    setJumlah,
    satuan,
    setSatuan,
    kurangiStokManual,
    setKurangiStokManual,
    aturanPakai,
    setAturanPakai,
    errorMsg,
    searchInputRef,
    butuhKurangiStokManual,
    handleSelectMed,
    handleSelectCustom,
    handleResetMedicine,
    handleSave,
  };
}
