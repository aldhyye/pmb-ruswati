"use client";

import { useState } from "react";
import { SearchField } from "@/components/ui/SearchField";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ObatFilterChips } from "./obat-filter-chips";
import { ObatTableDesktop } from "./obat-table-desktop";
import { ObatListMobile } from "./obat-list-mobile";
import { ObatPagination } from "./obat-pagination";
import { ObatFormDialog, type ObatEditData } from "./obat-form-dialog";
import { ObatDeactivateDialog } from "./obat-deactivate-dialog";
import type { MedicineListItem } from "@/lib/queries/obat";
import { Plus, Pill, ArrowUpDown } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface ObatViewProps {
  items: MedicineListItem[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
  q: string;
  filter: string;
}

export function ObatView({
  items,
  total,
  page,
  perPage,
  totalPages,
  q,
  filter,
}: ObatViewProps) {
  const router = useRouter();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editItem, setEditItem] = useState<ObatEditData | null>(null);
  const [deactivateItem, setDeactivateItem] = useState<MedicineListItem | null>(null);

  const handleOpenAdd = () => {
    setEditItem(null);
    setIsFormOpen(true);
  };

  const handleEdit = (item: MedicineListItem) => {
    setEditItem({
      id: item.id,
      nama: item.nama,
      satuan: item.satuan,
      batasMinimum: item.batasMinimum,
    });
    setIsFormOpen(true);
  };

  const handleDeactivate = (item: MedicineListItem) => {
    setDeactivateItem(item);
  };

  const getPageUrl = (targetPage: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (filter && filter !== "semua") params.set("filter", filter);
    params.set("page", String(targetPage));
    return `/bidan/obat?${params.toString()}`;
  };

  const from = total === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(page * perPage, total);

  return (
    <div className="space-y-4">
      {/* Header & Aksi Utama Tambah Obat */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-ink">
            Inventaris Obat
          </h1>
          <p className="text-xs sm:text-sm text-ink-2 mt-0.5">
            Kelola stok obat, pantau tanggal kedaluwarsa, dan pergerakan persediaan.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/bidan/obat/pergerakan"
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-lg border border-line bg-card hover:bg-sunken text-xs font-semibold text-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
          >
            <ArrowUpDown size={15} aria-hidden />
            <span>Riwayat Pergerakan</span>
          </Link>
          <Button
            type="button"
            onClick={handleOpenAdd}
            className="shrink-0 inline-flex items-center gap-1.5"
          >
            <Plus size={16} aria-hidden />
            <span>Tambah Obat</span>
          </Button>
        </div>
      </div>

      {/* Filter & Pencarian */}
      <div className="flex flex-col gap-3">
        <SearchField
          placeholder="Cari nama obat (mis. Amoxicillin)..."
          defaultValue={q}
        />
        <ObatFilterChips />
      </div>

      {/* Daftar Obat atau Keadaan Kosong */}
      {items.length === 0 ? (
        <EmptyState
          title="Tidak ada obat ditemukan"
          description={
            q || filter !== "semua"
              ? "Coba sesuaikan kata kunci pencarian atau chip filter."
              : "Belum ada obat yang terdaftar di inventaris. Mulai tambahkan obat."
          }
          icon={<Pill size={36} />}
          action={
            !q && filter === "semua" ? (
              <Button type="button" onClick={handleOpenAdd}>
                <Plus size={16} aria-hidden />
                <span>Tambah Obat Pertama</span>
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <ObatTableDesktop
            items={items}
            onEdit={handleEdit}
            onDeactivate={handleDeactivate}
          />
          <ObatListMobile
            items={items}
            onEdit={handleEdit}
            onDeactivate={handleDeactivate}
          />
          <ObatPagination
            from={from}
            to={to}
            totalCount={total}
            currentPage={page}
            totalPages={totalPages}
            getPageUrl={getPageUrl}
          />
        </>
      )}

      {/* Dialog Form Tambah / Ubah Obat */}
      <ObatFormDialog
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        editData={editItem}
        onSuccess={() => router.refresh()}
      />

      {/* Dialog Konfirmasi Nonaktifkan Obat */}
      <ObatDeactivateDialog
        isOpen={!!deactivateItem}
        onClose={() => setDeactivateItem(null)}
        medicine={deactivateItem}
        onSuccess={() => router.refresh()}
      />
    </div>
  );
}
