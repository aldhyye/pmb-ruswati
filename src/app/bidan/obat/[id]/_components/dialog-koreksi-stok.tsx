"use client";

import React, { useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { koreksiStokAction } from "../../actions";
import { formatTanggalIndo } from "@/lib/format";
import { Loader2 } from "lucide-react";

interface BatchOption {
  id: string;
  kedaluwarsa: Date | string | null;
  jumlahSisa: number;
}

interface DialogKoreksiStokProps {
  isOpen: boolean;
  onClose: () => void;
  medicineNama: string;
  satuan: string;
  batches: BatchOption[];
  onSuccess?: () => void;
}

function KoreksiStokFormContent({
  batches,
  satuan,
  onClose,
  onSuccess,
}: {
  batches: BatchOption[];
  satuan: string;
  onClose: () => void;
  onSuccess?: () => void;
}) {
  const [selectedBatchId, setSelectedBatchId] = useState(
    batches[0]?.id ?? "",
  );
  const [jenis, setJenis] = useState<"TAMBAH" | "KURANGI">("KURANGI");
  const [jumlah, setJumlah] = useState("");
  const [alasan, setAlasan] = useState<"KOREKSI" | "RUSAK_KEDALUWARSA">(
    "KOREKSI",
  );
  const [catatan, setCatatan] = useState("");
  const [isPending, setIsPending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const currentBatch = batches.find((b) => b.id === selectedBatchId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsPending(true);
    setErrorMsg(null);

    const numJumlah = Number(jumlah);
    if (!numJumlah || numJumlah < 1) {
      setErrorMsg("Jumlah koreksi minimal 1");
      setIsPending(false);
      return;
    }

    if (!selectedBatchId) {
      setErrorMsg("Pilih batch yang akan dikoreksi");
      setIsPending(false);
      return;
    }

    if (!catatan.trim()) {
      setErrorMsg("Catatan koreksi wajib diisi");
      setIsPending(false);
      return;
    }

    if (jenis === "KURANGI" && currentBatch && numJumlah > currentBatch.jumlahSisa) {
      setErrorMsg(
        `Pengurangan (${numJumlah}) tidak boleh melebihi sisa stok batch (${currentBatch.jumlahSisa} ${satuan})`,
      );
      setIsPending(false);
      return;
    }

    try {
      const res = await koreksiStokAction({
        batchId: selectedBatchId,
        jenis,
        jumlah: numJumlah,
        alasan,
        catatan: catatan.trim(),
      });

      if (!res.success) {
        setErrorMsg(res.error ?? "Gagal melakukan koreksi stok");
        setIsPending(false);
        return;
      }

      setIsPending(false);
      onClose();
      onSuccess?.();
    } catch {
      setErrorMsg("Terjadi kesalahan jaringan atau server");
      setIsPending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {errorMsg && (
        <div
          role="alert"
          className="p-3 text-xs sm:text-sm bg-danger-bg text-danger border border-danger/30 rounded-sm"
        >
          {errorMsg}
        </div>
      )}

      {batches.length === 0 ? (
        <p className="text-sm text-ink-2">
          Obat ini belum memiliki batch stok. Tambahkan stok masuk terlebih dahulu.
        </p>
      ) : (
        <>
          {/* Pilih Batch */}
          <div>
            <label className="block text-xs sm:text-sm font-medium text-ink mb-1.5">
              Pilih Batch Obat <span className="text-danger">*</span>
            </label>
            <select
              value={selectedBatchId}
              onChange={(e) => setSelectedBatchId(e.target.value)}
              className="w-full min-h-12 px-3 py-2 text-sm text-ink bg-white border border-line rounded-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 focus-visible:ring-offset-2"
            >
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  Batch Exp:{" "}
                  {b.kedaluwarsa ? formatTanggalIndo(b.kedaluwarsa) : "Tanpa Exp"} (Sisa: {b.jumlahSisa} {satuan})
                </option>
              ))}
            </select>
          </div>

          {/* Jenis Koreksi */}
          <div>
            <label className="block text-xs sm:text-sm font-medium text-ink mb-1.5">
              Aksi Koreksi <span className="text-danger">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setJenis("KURANGI")}
                className={`min-h-11 px-3 py-2 text-xs font-semibold rounded-sm border transition-colors ${
                  jenis === "KURANGI"
                    ? "bg-danger-bg text-danger border-danger/40"
                    : "bg-card text-ink-2 hover:bg-sunken border-line"
                }`}
              >
                Kurangi Stok
              </button>
              <button
                type="button"
                onClick={() => setJenis("TAMBAH")}
                className={`min-h-11 px-3 py-2 text-xs font-semibold rounded-sm border transition-colors ${
                  jenis === "TAMBAH"
                    ? "bg-teal-50 text-teal-700 border-teal-700"
                    : "bg-card text-ink-2 hover:bg-sunken border-line"
                }`}
              >
                Tambah Stok
              </button>
            </div>
          </div>

          {/* Jumlah */}
          <div>
            <label className="block text-xs sm:text-sm font-medium text-ink mb-1.5">
              Jumlah ({satuan}) <span className="text-danger">*</span>
            </label>
            <input
              type="number"
              min={1}
              max={jenis === "KURANGI" && currentBatch ? currentBatch.jumlahSisa : undefined}
              required
              value={jumlah}
              onChange={(e) => setJumlah(e.target.value)}
              placeholder="0"
              className="w-full min-h-12 px-3 py-2 text-sm text-ink bg-white border border-line rounded-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 focus-visible:ring-offset-2 tabular-nums"
            />
            {jenis === "KURANGI" && currentBatch && (
              <p className="text-xs text-ink-2 mt-1">
                Maksimal pengurangan: {currentBatch.jumlahSisa} {satuan}
              </p>
            )}
          </div>

          {/* Alasan */}
          <div>
            <label className="block text-xs sm:text-sm font-medium text-ink mb-1.5">
              Alasan Koreksi <span className="text-danger">*</span>
            </label>
            <select
              value={alasan}
              onChange={(e) =>
                setAlasan(e.target.value as "KOREKSI" | "RUSAK_KEDALUWARSA")
              }
              className="w-full min-h-12 px-3 py-2 text-sm text-ink bg-white border border-line rounded-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 focus-visible:ring-offset-2"
            >
              <option value="KOREKSI">Koreksi Hitungan / Selisih Fisik</option>
              <option value="RUSAK_KEDALUWARSA">Barang Rusak / Kedaluwarsa</option>
            </select>
          </div>

          {/* Catatan WAJIB */}
          <div>
            <label className="block text-xs sm:text-sm font-medium text-ink mb-1.5">
              Catatan Penjelasan <span className="text-danger">*</span>
            </label>
            <input
              type="text"
              required
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Contoh: Kemasan basah / botol pecah / stok fisik selisih 2"
              className="w-full min-h-12 px-3 py-2 text-sm text-ink bg-white border border-line rounded-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 focus-visible:ring-offset-2"
            />
          </div>
        </>
      )}

      <div className="flex items-center justify-end gap-3 pt-3 border-t border-line">
        <Button
          type="button"
          variant="secondary"
          onClick={onClose}
          disabled={isPending}
        >
          Batal
        </Button>
        <Button
          type="submit"
          disabled={isPending || batches.length === 0}
        >
          {isPending ? (
            <span className="flex items-center gap-2">
              <Loader2 size={16} className="animate-spin" />
              Memproses...
            </span>
          ) : (
            "Simpan Koreksi"
          )}
        </Button>
      </div>
    </form>
  );
}

export function DialogKoreksiStok({
  isOpen,
  onClose,
  medicineNama,
  satuan,
  batches,
  onSuccess,
}: DialogKoreksiStokProps) {
  if (!isOpen) return null;

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Koreksi Stok Obat"
      description={`Koreksi batch untuk ${medicineNama}`}
    >
      <KoreksiStokFormContent
        key={batches[0]?.id ?? "no-batch"}
        batches={batches}
        satuan={satuan}
        onClose={onClose}
        onSuccess={onSuccess}
      />
    </Dialog>
  );
}
