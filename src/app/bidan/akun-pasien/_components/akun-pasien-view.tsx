"use client";

import React, { useState } from "react";
import { UserCheck, Calendar, Trash2, CheckCircle2, AlertCircle } from "lucide-react";
import { DataPanel } from "@/components/list/data-panel";
import { BackLink } from "@/components/navigation/back-link";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/list/Pagination";
import type { AkunBelumTertautItem, AkunBelumTertautResult } from "@/lib/queries/akun-pasien";
import { formatTanggal } from "@/lib/format";
import { DialogTautkanKePasien } from "./dialog-tautkan-ke-pasien";
import { DialogHapusAkunBelumTertaut } from "./dialog-hapus-akun-belum-tertaut";

interface AkunPasienViewProps {
  data: AkunBelumTertautResult;
  query?: string;
}

export function AkunPasienView({ data, query = "" }: AkunPasienViewProps) {
  const [selectedAkun, setSelectedAkun] = useState<AkunBelumTertautItem | null>(null);
  const [akunToDelete, setAkunToDelete] = useState<AkunBelumTertautItem | null>(null);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-4">
      <BackLink requireKembali fallback="/bidan/pasien" />

      <DataPanel
        title="Akun Belum Tertaut"
        description="Daftar akun portal pasien yang belum ditautkan ke data rekam medis pasien"
        enableSearch
        searchPlaceholder="Cari email akun..."
        searchValue={query}
      >
        {data.items.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={<UserCheck size={32} className="text-teal-700" />}
              title={query ? "Akun tidak ditemukan." : "Semua akun sudah tertaut."}
              description={
                query
                  ? `Tidak ada akun belum tertaut dengan pencarian "${query}".`
                  : "Tidak ada akun pasien yang menunggu penautan ke rekam medis."
              }
            />
          </div>
        ) : (
          <div>
            {/* Desktop Table View */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-line bg-sunken/40 text-ink-2 font-semibold">
                    <th className="py-3 px-4">Email Akun</th>
                    <th className="py-3 px-4">Tanggal Daftar</th>
                    <th className="py-3 px-4">Status Verifikasi</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line text-ink">
                  {data.items.map((item) => (
                    <tr key={item.id} className="hover:bg-sunken/30 transition-colors">
                      <td className="py-3 px-4 font-medium text-ink">
                        {item.email}
                      </td>
                      <td className="py-3 px-4 text-ink-2 tabular-nums">
                        {formatTanggal(item.createdAt)}
                      </td>
                      <td className="py-3 px-4">
                        {item.emailTerverifikasi ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 size={12} aria-hidden />
                            <span>Terverifikasi</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
                            <AlertCircle size={12} aria-hidden />
                            <span>Belum verifikasi</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedAkun(item)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-teal-700 text-white hover:bg-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 cursor-pointer min-h-11"
                          >
                            <UserCheck size={14} aria-hidden />
                            <span>Tautkan</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setAkunToDelete(item)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg text-danger hover:bg-danger-bg border border-danger/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger cursor-pointer min-h-11"
                          >
                            <Trash2 size={14} aria-hidden />
                            <span>Hapus</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards View */}
            <div className="divide-y divide-line sm:hidden">
              {data.items.map((item) => (
                <div key={item.id} className="p-4 space-y-3">
                  <div>
                    <span className="text-xs text-ink-2 block">Email Pengguna</span>
                    <span className="text-sm font-semibold text-ink block break-all">
                      {item.email}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-ink-2 flex-wrap gap-2">
                    <div className="flex items-center gap-1.5">
                      <Calendar size={13} aria-hidden />
                      <span>Terdaftar: {formatTanggal(item.createdAt)}</span>
                    </div>

                    <div>
                      {item.emailTerverifikasi ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 size={11} aria-hidden />
                          <span>Terverifikasi</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
                          <AlertCircle size={11} aria-hidden />
                          <span>Belum verifikasi</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setSelectedAkun(item)}
                      className="w-full inline-flex items-center justify-center gap-1.5 min-h-12 px-3 text-xs font-semibold rounded-xl bg-teal-700 text-white hover:bg-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 cursor-pointer"
                    >
                      <UserCheck size={15} aria-hidden />
                      <span>Tautkan</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAkunToDelete(item)}
                      className="w-full inline-flex items-center justify-center gap-1.5 min-h-12 px-3 text-xs font-semibold rounded-xl text-danger hover:bg-danger-bg border border-danger/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger cursor-pointer"
                    >
                      <Trash2 size={15} aria-hidden />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </DataPanel>

      {data.totalPages > 1 && (
        <Pagination
          halaman={data.page}
          totalHalaman={data.totalPages}
          paramName="page"
        />
      )}

      <DialogTautkanKePasien
        isOpen={Boolean(selectedAkun)}
        onClose={() => setSelectedAkun(null)}
        akun={selectedAkun}
      />

      <DialogHapusAkunBelumTertaut
        isOpen={Boolean(akunToDelete)}
        onClose={() => setAkunToDelete(null)}
        akun={akunToDelete}
      />
    </div>
  );
}
