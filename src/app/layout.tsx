import type { Metadata } from "next";
import { cookies } from "next/headers";
import "@fontsource/ibm-plex-sans/latin-400.css";
import "@fontsource/ibm-plex-sans/latin-500.css";
import "@fontsource/ibm-plex-sans/latin-600.css";
import "./globals.css";
import { bacaUkuranTeks, KUNCI_UKURAN_TEKS } from "@/lib/ukuran-teks";

export const metadata: Metadata = {
  title: {
    default: "PMB Ruswati",
    template: "%s | PMB Ruswati",
  },
  description:
    "Sistem Informasi Manajemen Praktik Mandiri Bidan Ruswati – pendaftaran, rekam medis, dan layanan kesehatan ibu dan anak.",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ukuranTeks = bacaUkuranTeks((await cookies()).get(KUNCI_UKURAN_TEKS)?.value);

  return (
    <html lang="id" className="h-full" data-ukuran-teks={ukuranTeks}>
      <body className="min-h-full flex flex-col antialiased">{children}</body>
    </html>
  );
}
