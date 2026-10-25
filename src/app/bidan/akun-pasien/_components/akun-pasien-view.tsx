"use client";

import React, { useState } from "react";
import { UserCheck, Calendar } from "lucide-react";
import { DataPanel } from "@/components/list/data-panel";
import { BackLink } from "@/components/navigation/back-link";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/list/Pagination";
import type { AkunBelumTertautItem, AkunBelumTertautResult } from "@/lib/queries/akun-pasien";
import { formatTanggal } from "@/lib/format";
import { DialogTautkanKePasien } from "./dialog-tautkan-ke-pasien";

interface AkunPasienViewProps {
  data: AkunBelumTertautResult;
}

export function AkunPasienView({ data }: AkunPasienViewProps) {
  const [selectedAkun, setSelectedAkun] = useState<AkunBelumTertautItem | null>(null);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-4">
      <BackLink requireKembali fallback="/bidan/pasien" />

      <DataPanel
        title="Akun Belum Tertaut"
        description="Daftar akun pengguna portal pasien yang belum ditautkan ke data rekam medis pasien"
      >
        {data.items.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={<UserCheck size={32} className="text-teal-700" />}
              title="Semua akun sudah tertaut."
              description="Tidak ada akun pasien yang menunggu penautan ke rekam medis."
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
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedAkun(item)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-teal-700 text-white hover:bg-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 cursor-pointer min-h-10"
                        >
                          <UserCheck size={14} aria-hidden />
                          <span>Tautkan ke pasien</span>
                        </button>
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

                  <div className="flex items-center gap-1.5 text-xs text-ink-2">
                    <Calendar size={13} aria-hidden />
                    <span>Terdaftar: {formatTanggal(item.createdAt)}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedAkun(item)}
                    className="w-full inline-flex items-center justify-center gap-2 min-h-12 px-4 text-xs font-semibold rounded-xl bg-teal-700 text-white hover:bg-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 cursor-pointer"
                  >
                    <UserCheck size={16} aria-hidden />
                    <span>Tautkan ke pasien</span>
                  </button>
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
    </div>
  );
}
