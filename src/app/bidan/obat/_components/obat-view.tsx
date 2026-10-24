"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Plus, Pill, ArrowUpDown } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { DataPanel } from "@/components/list/data-panel";
import { BackLink } from "@/components/navigation/back-link";
import { denganKembali } from "@/lib/navigasi";
import { ObatTableDesktop } from "./obat-table-desktop";
import { ObatListMobile } from "./obat-list-mobile";
import { ObatFormDialog, type ObatEditData } from "./obat-form-dialog";
import { ObatDeactivateDialog } from "./obat-deactivate-dialog";
import type { MedicineListItem } from "@/lib/queries/obat";
import type { PaginasiResult } from "@/lib/paginasi";
import type { ActiveChipItem } from "@/components/list/active-filter-chips";
import type { JenisOption } from "@/components/list/filter-jenis-popover";

interface ObatViewProps {
  items: MedicineListItem[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
  q: string;
  filter: string;
}

const STATUS_OPTIONS: JenisOption[] = [
  { id: "semua", label: "Semua Status" },
  { id: "menipis", label: "Stok Menipis" },
  { id: "habis", label: "Stok Habis" },
  { id: "hampir", label: "Hampir Exp" },
  { id: "kedaluwarsa", label: "Kedaluwarsa" },
];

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
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentUrl = searchParams.toString()
    ? `${pathname}?${searchParams.toString()}`
    : pathname;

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

  const paginasi: PaginasiResult = {
    halaman: page,
    totalHalaman: totalPages,
    total,
    dari: total === 0 ? 0 : (page - 1) * perPage + 1,
    sampai: Math.min(page * perPage, total),
    take: perPage,
    skip: (page - 1) * perPage,
  };

  const isStatusFiltered = filter && filter !== "semua";
  const isSearchFiltered = Boolean(q);

  const activeChips: ActiveChipItem[] = [];

  if (isSearchFiltered) {
    activeChips.push({
      key: "search",
      label: `Cari: "${q}"`,
      onRemove: () => {
        const params = new URLSearchParams(window.location.search);
        params.delete("q");
        params.delete("page");
        router.push(`/bidan/obat?${params.toString()}`);
      },
    });
  }

  if (isStatusFiltered) {
    const opt = STATUS_OPTIONS.find((s) => s.id === filter);
    activeChips.push({
      key: "status",
      label: `Status: ${opt?.label || filter}`,
      onRemove: () => {
        const params = new URLSearchParams(window.location.search);
        params.delete("filter");
        params.delete("page");
        router.push(`/bidan/obat?${params.toString()}`);
      },
    });
  }

  const handleResetAll = () => {
    const kembali = searchParams.get("kembali");
    router.push(
      kembali
        ? `/bidan/obat?kembali=${encodeURIComponent(kembali)}`
        : "/bidan/obat",
    );
  };

  const actionButtons = (
    <div className="flex flex-wrap items-center gap-2">
      <Link
        href={denganKembali("/bidan/obat/pergerakan", currentUrl)}
        className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg border border-line bg-card hover:bg-sunken text-xs font-semibold text-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-10"
      >
        <ArrowUpDown size={15} aria-hidden />
        <span>Riwayat Pergerakan</span>
      </Link>
      <Button
        type="button"
        onClick={handleOpenAdd}
        className="shrink-0 inline-flex items-center gap-1.5 h-10 px-4 text-xs font-semibold rounded-lg min-h-10"
      >
        <Plus size={16} aria-hidden />
        <span>Tambah Obat</span>
      </Button>
    </div>
  );

  return (
    <div className="space-y-4">
      <BackLink requireKembali />
      <DataPanel
        title="Inventaris Obat"
        description="Kelola stok obat, pantau tanggal kedaluwarsa, dan pergerakan persediaan."
        action={actionButtons}
        enableSearch
        searchPlaceholder="Cari nama obat (mis. Amoxicillin)..."
        searchValue={q}
        filterLabel="Status"
        filterTitle="Pilih Status Persediaan"
        filterParamName="filter"
        jenisOptions={STATUS_OPTIONS}
        currentJenis={filter}
        activeChips={activeChips}
        onResetAll={handleResetAll}
        paginasi={paginasi}
        paginasiParamName="page"
        entityName="obat"
      >
        {items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="Tidak ada obat ditemukan"
              description={
                q || isStatusFiltered
                  ? "Coba sesuaikan kata kunci pencarian atau filter status."
                  : "Belum ada obat yang terdaftar di inventaris. Mulai tambahkan obat."
              }
              icon={<Pill size={36} />}
              action={
                !q && !isStatusFiltered ? (
                  <Button type="button" onClick={handleOpenAdd}>
                    <Plus size={16} aria-hidden />
                    <span>Tambah Obat Pertama</span>
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <div>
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
          </div>
        )}
      </DataPanel>

      <ObatFormDialog
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        editData={editItem}
        onSuccess={() => router.refresh()}
      />

      <ObatDeactivateDialog
        isOpen={!!deactivateItem}
        onClose={() => setDeactivateItem(null)}
        medicine={deactivateItem}
        onSuccess={() => router.refresh()}
      />
    </div>
  );
}
