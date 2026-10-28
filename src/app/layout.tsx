import type { Metadata } from "next";
import "@fontsource/ibm-plex-sans/latin-400.css";
import "@fontsource/ibm-plex-sans/latin-500.css";
import "@fontsource/ibm-plex-sans/latin-600.css";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "PMB Ruswati",
    template: "%s | PMB Ruswati",
  },
  description:
    "Sistem Informasi Manajemen Praktik Mandiri Bidan Ruswati – pendaftaran, rekam medis, dan layanan kesehatan ibu dan anak.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className="h-full">
      <body className="min-h-full flex flex-col antialiased">{children}</body>
    </html>
  );
}
