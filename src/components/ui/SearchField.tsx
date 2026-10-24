"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Search, X, Loader2 } from "lucide-react";

interface SearchFieldProps {
  placeholder?: string;
  className?: string;
  defaultValue?: string;
}

/**
 * SearchField besar:
 * - Menyimpan kata kunci di query URL (?q=)
 * - Tanpa tombol cari (otomatis debounce di sisi klien)
 * - Pencarian dieksekusi di server (Prisma)
 * - Target sentuh min 48px, cincin fokus teal-700
 */
export function SearchField({
  placeholder = "Cari nama atau No. RM (mis. 00-00-01)...",
  className = "",
  defaultValue = "",
}: SearchFieldProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const currentQuery = searchParams.get("q") ?? defaultValue;
  const [value, setValue] = useState(currentQuery);
  const [prevQuery, setPrevQuery] = useState(currentQuery);

  // Sinkronkan state lokal bila URL query berubah dari luar (misal tombol back/clear)
  if (currentQuery !== prevQuery) {
    setPrevQuery(currentQuery);
    setValue(currentQuery);
  }

  // Debounce update query param
  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = value.trim();
      const currentQ = searchParams.get("q") ?? "";

      // Hanya proses bila kata kunci benar-benar berbeda dari query saat ini
      if (trimmed === currentQ) {
        return;
      }

      const params = new URLSearchParams(searchParams.toString());

      if (trimmed) {
        params.set("q", trimmed);
      } else {
        params.delete("q");
      }
      // Reset ke halaman 1 saat filter pencarian berubah
      params.delete("page");

      const queryString = params.toString();
      const targetUrl = queryString ? `${pathname}?${queryString}` : pathname;

      startTransition(() => {
        router.replace(targetUrl, { scroll: false });
      });
    }, 300);

    return () => clearTimeout(timer);
  }, [value, pathname, router, searchParams]);

  const handleClear = () => {
    setValue("");
    const params = new URLSearchParams(searchParams.toString());
    params.delete("q");
    params.delete("page");
    const queryString = params.toString();
    const targetUrl = queryString ? `${pathname}?${queryString}` : pathname;
    startTransition(() => {
      router.replace(targetUrl, { scroll: false });
    });
  };

  return (
    <div className={`relative flex items-center w-full ${className}`}>
      <div
        className="absolute left-3.5 flex items-center pointer-events-none text-ink-2"
        aria-hidden
      >
        {isPending ? (
          <Loader2 size={20} className="animate-spin text-teal-700" />
        ) : (
          <Search size={20} />
        )}
      </div>

      <input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        aria-label="Cari pasien"
        className="w-full min-h-12 pl-11 pr-11 py-2.5 text-sm sm:text-base text-ink bg-white border border-line rounded-md placeholder:text-line-strong focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 focus-visible:ring-offset-2 transition-colors"
      />

      {value && (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Hapus kata kunci pencarian"
          className="absolute right-2 flex items-center justify-center w-8 h-8 rounded-sm text-ink-2 hover:text-ink hover:bg-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
        >
          <X size={16} aria-hidden />
        </button>
      )}
    </div>
  );
}
