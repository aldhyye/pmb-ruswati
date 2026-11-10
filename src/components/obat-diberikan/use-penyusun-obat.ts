"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { validasiDanBentukItemObat } from "./validasi-obat-input";
import { hitungPenguranganStok } from "@/lib/obat/pengurangan-stok";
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
  const [satuan, setSatuan] = useState("");
  const [kurangiStokManual, setKurangiStokManual] = useState("");
  const [aturanPakai, setAturanPakai] = useState("");
  const [builderError, setBuilderError] = useState<string | null>(null);

  const pemilihInputRef = useRef<HTMLInputElement>(null);
  const jumlahInputRef = useRef<HTMLInputElement>(null);
  const satuanInputRef = useRef<HTMLInputElement>(null);
  const kurangiStokInputRef = useRef<HTMLInputElement>(null);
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
        const itemSatuan = editingItem.satuan || found?.satuan || "";
        setSatuan(itemSatuan);
        // Ekstrak jumlah angka dari format "{jumlah} {satuan}" bila ada
        const jmlOnly = editingItem.jumlah?.replace(new RegExp(`\\s*${itemSatuan}$`, "i"), "").trim();
        setJumlah(jmlOnly || "1");
        setKurangiStokManual(
          editingItem.jumlahKeluar !== null && editingItem.jumlahKeluar !== undefined
            ? String(editingItem.jumlahKeluar)
            : "",
        );
      } else {
        setSelectedMed(null);
        setCustomNama(editingItem.namaObat);
        setIsCustom(true);
        const itemSatuan = editingItem.satuan || "";
        setSatuan(itemSatuan);
        const jmlOnly = editingItem.jumlah?.replace(new RegExp(`\\s*${itemSatuan}$`, "i"), "").trim();
        setJumlah(jmlOnly || "1");
        setKurangiStokManual("");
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

  const stokTersediaEfektif = useMemo(() => {
    if (!selectedMed) return null;
    const isSame = Boolean(editingItem && editingItem.medicineId === selectedMed.id);
    const oldQty = isSame
      ? (editingItem?.jumlahKeluarLama ?? editingItem?.jumlahKeluar ?? (Number(editingItem?.jumlah) || 0))
      : 0;
    return (selectedMed.stokTersedia ?? 0) + oldQty;
  }, [selectedMed, editingItem]);

  // Cek apakah butuh isian kurangi stok manual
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

  const handleSelectMedicine = (med: ActiveMedicineOption) => {
    setSelectedMed(med);
    setCustomNama("");
    setIsCustom(false);
    setSatuan(med.satuan);
    setKurangiStokManual("");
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
    setSatuan("");
    setKurangiStokManual("");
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
    setSatuan("");
    setKurangiStokManual("");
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
      satuan,
      kurangiStokManual: butuhKurangiStokManual ? kurangiStokManual : null,
      aturanPakai,
      existingItems,
      editingIndex,
    });

    if (!res.success) {
      setBuilderError(res.error);
      if (!selectedMed && !customNama.trim()) {
        pemilihInputRef.current?.focus();
      } else if (!satuan.trim()) {
        satuanInputRef.current?.focus();
      } else if (butuhKurangiStokManual && !kurangiStokManual.trim()) {
        kurangiStokInputRef.current?.focus();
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

  const checkCanProceed = (): boolean => {
    const hasSearchText = Boolean(
      pemilihInputRef.current?.value && pemilihInputRef.current.value.trim(),
    );
    const hasMed = Boolean(selectedMed || customNama.trim() || hasSearchText);
    const hasSatuan = Boolean(satuan.trim());
    const hasAturanPakai = Boolean(aturanPakai.trim());
    const hasKurangiStok = Boolean(kurangiStokManual.trim());
    const hasCustomJumlah = Boolean(
      jumlah.trim() !== "" && jumlah.trim() !== "1",
    );
    const isPartiallyFilled =
      editingIndex !== null ||
      hasMed ||
      hasSatuan ||
      hasAturanPakai ||
      hasKurangiStok ||
      hasCustomJumlah;

    if (isPartiallyFilled) {
      setBuilderError(
        "Obat belum ditambahkan. Tekan 'Tambah obat' atau kosongkan isian.",
      );
      pemilihInputRef.current?.focus();
      return false;
    }
    setBuilderError(null);
    return true;
  };

  const currentDisplayValue = selectedMed ? selectedMed.nama : customNama;

  return {
    selectedMed,
    stokTersediaEfektif,
    customNama,
    isCustom,
    jumlah,
    setJumlah: (val: string) => {
      setJumlah(val);
      if (builderError?.includes("Obat belum ditambahkan")) setBuilderError(null);
    },
    satuan,
    setSatuan: (val: string) => {
      setSatuan(val);
      if (builderError?.includes("Obat belum ditambahkan")) setBuilderError(null);
    },
    kurangiStokManual,
    setKurangiStokManual: (val: string) => {
      setKurangiStokManual(val);
      if (builderError?.includes("Obat belum ditambahkan")) setBuilderError(null);
    },
    butuhKurangiStokManual,
    aturanPakai,
    setAturanPakai: (val: string) => {
      setAturanPakai(val);
      if (builderError?.includes("Obat belum ditambahkan")) setBuilderError(null);
    },
    builderError,
    currentDisplayValue,
    pemilihInputRef,
    jumlahInputRef,
    satuanInputRef,
    kurangiStokInputRef,
    aturanPakaiInputRef,
    handleSelectMedicine,
    handleConvertToCustom,
    handleReset,
    handleSubmit,
    handleKeyDownEnter,
    checkCanProceed,
  };
}
