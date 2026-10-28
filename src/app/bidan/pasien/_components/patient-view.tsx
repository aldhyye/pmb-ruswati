"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserPlus, Users, SearchX } from "lucide-react";
import { DataPanel } from "@/components/list/data-panel";
import { BackLink } from "@/components/navigation/back-link";
import { EmptyState } from "@/components/ui/EmptyState";
import { PatientTableDesktop } from "./patient-table-desktop";
import { PatientListMobile } from "./patient-list-mobile";
import { PasienListMoreMenu } from "./pasien-list-more-menu";
import type { PaginasiResult } from "@/lib/paginasi";

interface PatientItem {
  id: string;
  rmSeq: number;
  nama: string;
  namaOrangTua?: string | null;
  tanggalLahir: Date | string;
  telepon?: string | null;
  userId?: string | null;
  aktif: boolean;
  namaPemilikAkun?: string | null;
}

interface PatientViewProps {
  patients: PatientItem[];
  totalCount: number;
  currentPage: number;
  totalPages: number;
  pageSize: number;
  from: number;
  to: number;
  q: string;
}

export function PatientView({
  patients,
  totalCount,
  currentPage,
  totalPages,
  pageSize,
  from,
  to,
  q,
}: PatientViewProps) {
  const router = useRouter();

  const paginasi: PaginasiResult = {
    halaman: currentPage,
    totalHalaman: totalPages,
    total: totalCount,
    dari: from,
    sampai: to,
    take: pageSize,
    skip: (currentPage - 1) * pageSize,
  };

  const handleResetAll = () => {
    const params = new URLSearchParams(window.location.search);
    const kembali = params.get("kembali");
    router.push(
      kembali
        ? `/bidan/pasien?kembali=${encodeURIComponent(kembali)}`
        : "/bidan/pasien",
    );
  };

  const activeChips = q
    ? [
        {
          key: "q",
          label: `Cari: "${q}"`,
          onRemove: () => {
            const params = new URLSearchParams(window.location.search);
            params.delete("q");
            params.delete("page");
            router.push(
              params.toString()
                ? `/bidan/pasien?${params.toString()}`
                : "/bidan/pasien",
            );
          },
        },
      ]
    : [];

  const actionButton = (
    <div className="flex items-center gap-2">
      <Link
        id="tambah-pasien-btn"
        href="/bidan/pasien/baru"
        className="inline-flex items-center justify-center gap-2 h-10 px-4 text-xs sm:text-sm font-semibold rounded-lg bg-teal-700 text-white hover:bg-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-11"
      >
        <UserPlus size={16} aria-hidden />
        <span>Tambah pasien</span>
      </Link>
      <PasienListMoreMenu />
    </div>
  );

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-4">
      <BackLink requireKembali />
      <DataPanel
        title="Data Pasien"
        description="Daftar rekam medis pasien Praktik Mandiri Bidan Ruswati"
        action={actionButton}
        enableSearch
        searchPlaceholder="Cari nama pasien, pemilik akun, atau No. RM..."
        searchValue={q}
        activeChips={activeChips}
        onResetAll={handleResetAll}
        paginasi={paginasi}
        paginasiParamName="page"
        entityName="pasien"
      >
        {patients.length === 0 ? (
          <div className="p-6">
            {q ? (
              <EmptyState
                icon={<SearchX size={28} />}
                title={`Tidak ada pasien bernama '${q}'`}
                description="Periksa kembali ejaan nama atau nomor rekam medis yang Anda masukkan, atau daftarkan sebagai pasien baru."
                action={
                  <Link
                    href={`/bidan/pasien/baru?nama=${encodeURIComponent(q)}`}
                    className="inline-flex items-center gap-2 min-h-12 px-4 text-xs font-semibold rounded-lg bg-teal-700 text-white hover:bg-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                  >
                    <UserPlus size={16} aria-hidden />
                    <span>Tambah sebagai pasien baru</span>
                  </Link>
                }
              />
            ) : (
              <EmptyState
                icon={<Users size={28} />}
                title="Belum ada pasien"
                description="Belum ada pasien. Tambah pasien pertama untuk mulai mencatat."
                action={
                  <Link
                    href="/bidan/pasien/baru"
                    className="inline-flex items-center gap-2 min-h-12 px-4 text-xs font-semibold rounded-lg bg-teal-700 text-white hover:bg-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                  >
                    <UserPlus size={16} aria-hidden />
                    <span>Tambah pasien</span>
                  </Link>
                }
              />
            )}
          </div>
        ) : (
          <div>
            <PatientTableDesktop patients={patients} />
            <PatientListMobile patients={patients} />
          </div>
        )}
      </DataPanel>
    </div>
  );
}
