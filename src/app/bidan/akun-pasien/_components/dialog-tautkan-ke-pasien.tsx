"use client";

import React, { useState, useEffect, useTransition } from "react";
import { Search, Loader2, UserCheck, AlertCircle } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import {
  cariPasienBelumTertautAction,
  tautkanAkunAction,
  getPasienTertautAction,
} from "../actions";
import type {
  PasienTautkanItem,
  AkunBelumTertautItem,
  PasienTertautItem,
} from "@/lib/queries/akun-pasien";
import { formatNomorRm } from "@/lib/nomor-rm";
import { formatTanggal } from "@/lib/format";

interface DialogTautkanKePasienProps {
  isOpen: boolean;
  onClose: () => void;
  akun: AkunBelumTertautItem | null;
}

export function DialogTautkanKePasien({
  isOpen,
  onClose,
  akun,
}: DialogTautkanKePasienProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PasienTautkanItem[]>([]);
  const [existingPatients, setExistingPatients] = useState<PasienTertautItem[] | null>(null);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [confirmedCheck, setConfirmedCheck] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!isOpen || !akun) return;
    let active = true;
    getPasienTertautAction(akun.id).then((res) => {
      if (active) {
        setExistingPatients(res.success ? res.data : []);
      }
    });
    return () => {
      active = false;
    };
  }, [isOpen, akun]);

  if (!akun) return null;

  const handleClose = () => {
    setExistingPatients(null);
    onClose();
  };

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!query.trim()) return;

    setIsSearching(true);
    setErrorMessage(null);
    const res = await cariPasienBelumTertautAction(query.trim());
    setIsSearching(false);
    setHasSearched(true);

    if (res.success) {
      setResults(res.data);
      if (res.data.length > 0 && !selectedPatientId) {
        setSelectedPatientId(res.data[0].id);
      }
    } else {
      setErrorMessage(res.error || "Gagal mencari pasien.");
    }
  };

  const handleTautkan = () => {
    if (!selectedPatientId || !confirmedCheck) return;

    setErrorMessage(null);
    startTransition(async () => {
      const res = await tautkanAkunAction({
        patientId: selectedPatientId,
        profileId: akun.id,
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
      onClose={handleClose}
      title="Tautkan ke Rekam Medis Pasien"
      description={`Tautkan akun ${akun.email} ke data rekam medis pasien`}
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

        {/* Pasien yang sudah tertaut pada akun ini */}
        <div className="p-3 bg-sunken border border-line rounded-lg text-xs space-y-1.5">
          <p className="font-semibold text-ink">
            Pasien yang sudah tertaut pada akun ini:
          </p>
          {existingPatients === null ? (
            <p className="text-ink-2">Memeriksa...</p>
          ) : existingPatients.length === 0 ? (
            <p className="text-ink-2 italic">Belum ada pasien yang tertaut pada akun ini.</p>
          ) : (
            <div className="space-y-1">
              {existingPatients.map((ep) => (
                <div key={ep.id} className="flex items-center gap-1.5 text-ink">
                  <span className="w-1.5 h-1.5 rounded-full bg-teal-700 shrink-0" />
                  <span className="font-medium">{ep.nama}</span>
                  <span className="text-[11px] font-mono text-ink-2">
                    ({formatNomorRm(ep.rmSeq)})
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={handleSearch} className="space-y-2">
          <label htmlFor="cari-pasien-input" className="block text-xs font-semibold text-ink">
            Cari Pasien (Nama atau No. RM)
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <input
                id="cari-pasien-input"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ketik nama pasien atau nomor RM..."
                className="w-full min-h-12 px-3 text-xs rounded-lg border border-line bg-card text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
              />
            </div>
            <button
              type="submit"
              disabled={!query.trim() || isSearching}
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
        </form>

        {hasSearched && (
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-ink">
              Pilih Pasien ({results.length} ditemukan)
            </label>
            {results.length === 0 ? (
              <p className="p-3 text-center text-xs text-ink-2 bg-sunken rounded-lg">
                Tidak ditemukan pasien tanpa akun yang sesuai dengan &ldquo;{query}&rdquo;.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-48 overflow-y-auto p-1 border border-line rounded-lg">
                {results.map((p) => {
                  const isSelected = selectedPatientId === p.id;
                  return (
                    <label
                      key={p.id}
                      className={`flex items-center justify-between p-2.5 rounded-md cursor-pointer border text-xs transition-colors ${
                        isSelected
                          ? "bg-teal-50 border-teal-700 font-semibold text-teal-800"
                          : "bg-card border-transparent text-ink hover:bg-sunken"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="radio"
                          name="pilih-pasien"
                          value={p.id}
                          checked={isSelected}
                          onChange={() => setSelectedPatientId(p.id)}
                          className="text-teal-700 focus:ring-teal-700"
                        />
                        <div>
                          <span>{p.nama}</span>
                          <span className="ml-2 text-[11px] text-teal-700 font-mono bg-teal-50 px-1.5 py-0.5 rounded-sm">
                            {formatNomorRm(p.rmSeq)}
                          </span>
                        </div>
                      </div>
                      <span className="text-[11px] text-ink-2 font-normal tabular-nums">
                        Lahir: {formatTanggal(p.tanggalLahir)}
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
            <span>Saya sudah memastikan akun ini milik pasien ini (atau anggota keluarga)</span>
          </label>
        </div>

        <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="secondary"
            onClick={handleClose}
            disabled={isPending}
            className="w-full sm:w-auto"
          >
            Batal
          </Button>
          <button
            type="button"
            onClick={handleTautkan}
            disabled={!selectedPatientId || !confirmedCheck || isPending}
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
                <span>Tautkan ke Pasien</span>
              </>
            )}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
