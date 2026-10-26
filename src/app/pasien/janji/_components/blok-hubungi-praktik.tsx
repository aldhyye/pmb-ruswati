import React from "react";
import { MessageCircle, Phone } from "lucide-react";

interface BlokHubungiPraktikProps {
  noWhatsapp?: string | null;
}

export function BlokHubungiPraktik({ noWhatsapp }: BlokHubungiPraktikProps) {
  const nomorWa = noWhatsapp ? noWhatsapp.replace(/\D/g, "") : null;
  const waUrl = nomorWa
    ? `https://wa.me/${nomorWa}?text=${encodeURIComponent(
        "Halo Bidan Ruswati, saya ingin bertanya seputar jadwal dan layanan pemeriksaan.",
      )}`
    : null;

  return (
    <div className="p-4 bg-teal-50/50 border border-teal-200/60 rounded-xl space-y-2">
      <div className="flex items-center gap-2 text-teal-800">
        <MessageCircle size={18} aria-hidden />
        <h3 className="text-xs sm:text-sm font-semibold">
          Butuh Bantuan atau Ada Pertanyaan?
        </h3>
      </div>
      <p className="text-xs text-ink-2 leading-relaxed">
        Jika Anda memerlukan penanganan darurat atau ingin konsultasi jadwal praktik,
        silakan hubungi bidan secara langsung.
      </p>
      {waUrl ? (
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 min-h-10 px-3.5 py-1.5 text-xs font-semibold text-teal-800 bg-white border border-teal-600/30 hover:bg-teal-50 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
        >
          <Phone size={14} aria-hidden />
          <span>Hubungi Praktik via WhatsApp</span>
        </a>
      ) : (
        <p className="text-xs font-medium text-ink-2">
          Telepon/WhatsApp praktik tersedia di papan informasi klinik.
        </p>
      )}
    </div>
  );
}
