"use client";

import React, { useState, useTransition } from "react";
import { Search, Loader2, UserCheck, AlertCircle } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import {
  cariAkunBelumTertautAction,
  tautkanAkunAction,
} from "@/app/bidan/akun-pasien/actions";
import type { AkunBelumTertautItem } from "@/lib/queries/akun-pasien";
import { formatTanggal } from "@/lib/format";

interface DialogTautkanAkunProps {
  isOpen: boolean;
  onClose: () => void;
  patientId: string;
  patientNama: string;
}

export function DialogTautkanAkun({
  isOpen,
  onClose,
  patientId,
  patientNama,
}: DialogTautkanAkunProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<AkunBelumTertautItem[]>([]);
  const [selectedAkunId, setSelectedAkunId] = useState<string | null>(null);
  const [confirmedCheck, setConfirmedCheck] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (query.trim().length < 3) return;

    setIsSearching(true);
    setErrorMessage(null);
    const res = await cariAkunBelumTertautAction(query.trim());
    setIsSearching(false);
    setHasSearched(true);

    if (res.success) {
      setResults(res.data);
      if (res.data.length > 0 && !selectedAkunId) {
        setSelectedAkunId(res.data[0].id);
      }
    } else {
      setErrorMessage(res.error || "Gagal mencari akun.");
    }
  };

  const handleTautkan = () => {
    if (!selectedAkunId || !confirmedCheck) return;

    setErrorMessage(null);
    startTransition(async () => {
      const res = await tautkanAkunAction({
        patientId,
        profileId: selectedAkunId,
      });

      if (res.success) {
        onClose();
      } else {
        setErrorMessage(res.error || "Gagal menautkan akun.");
      }
    });
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Tautkan Akun Pasien"
      description={`Tautkan akun portal pengguna ke rekam medis pasien ${patientNama}`}
    >
      <div className="space-y-4">
        {errorMessage && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-danger-bg border border-danger/30 text-danger text-xs flex items-start gap-2"
          >
            <AlertCircle size={16} className="shrink-0 mt-0.5" aria-hidden />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSearch} className="space-y-2">
          <label htmlFor="cari-email-akun" className="block text-xs font-semibold text-ink">
            Cari Akun Pasien (Email)
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <input
                id="cari-email-akun"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ketik minimal 3 karakter email..."
                className="w-full min-h-12 px-3 text-xs rounded-lg border border-line bg-card text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
              />
            </div>
            <button
              type="submit"
              disabled={query.trim().length < 3 || isSearching}
              className="inline-flex items-center gap-1.5 min-h-12 px-4 text-xs font-semibold rounded-lg bg-teal-700 text-white hover:bg-teal-800 disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              {isSearching ? (
                <Loader2 size={15} className="animate-spin" aria-hidden />
              ) : (
                <Search size={15} aria-hidden />
              )}
              <span>Cari</span>
            </button>
          </div>
          <p className="text-[11px] text-ink-2">
            Hanya akun dengan peran Pasien yang belum tertaut yang akan ditampilkan.
          </p>
        </form>

        {hasSearched && (
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-ink">
              Pilih Akun ({results.length} ditemukan)
            </label>
            {results.length === 0 ? (
              <p className="p-3 text-center text-xs text-ink-2 bg-sunken rounded-lg">
                Tidak ada akun pasien belum tertaut dengan email &ldquo;{query}&rdquo;.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-48 overflow-y-auto p-1 border border-line rounded-lg">
                {results.map((acc) => {
                  const isSelected = selectedAkunId === acc.id;
                  return (
                    <label
                      key={acc.id}
                      className={`flex items-center justify-between p-2.5 rounded-md cursor-pointer border text-xs transition-colors ${
                        isSelected
                          ? "bg-teal-50 border-teal-700 font-semibold text-teal-800"
                          : "bg-card border-transparent text-ink hover:bg-sunken"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="radio"
                          name="pilih-akun"
                          value={acc.id}
                          checked={isSelected}
                          onChange={() => setSelectedAkunId(acc.id)}
                          className="text-teal-700 focus:ring-teal-700"
                        />
                        <span>{acc.email}</span>
                      </div>
                      <span className="text-[11px] text-ink-2 font-normal tabular-nums">
                        Daftar: {formatTanggal(acc.createdAt)}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div className="pt-2 border-t border-line">
          <label className="flex items-start gap-2.5 cursor-pointer text-xs text-ink select-none">
            <input
              type="checkbox"
              checked={confirmedCheck}
              onChange={(e) => setConfirmedCheck(e.target.checked)}
              className="mt-0.5 rounded text-teal-700 focus:ring-teal-700"
            />
            <span>Saya sudah memastikan akun ini milik pasien ini</span>
          </label>
        </div>

        <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={isPending}
            className="w-full sm:w-auto"
          >
            Batal
          </Button>
          <button
            type="button"
            onClick={handleTautkan}
            disabled={!selectedAkunId || !confirmedCheck || isPending}
            className="w-full sm:w-auto min-h-12 px-5 text-sm font-semibold rounded-xl bg-teal-700 text-white hover:bg-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center gap-2"
          >
            {isPending ? (
              <>
                <Loader2 size={16} className="animate-spin" aria-hidden />
                <span>Menautkan…</span>
              </>
            ) : (
              <>
                <UserCheck size={16} aria-hidden />
                <span>Tautkan Akun</span>
              </>
            )}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
