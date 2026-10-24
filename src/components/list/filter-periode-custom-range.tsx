"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";

interface FilterPeriodeCustomRangeProps {
  initialDari?: string;
  initialSampai?: string;
  onApply: (dari?: string, sampai?: string) => void;
  onClose: () => void;
}

export function FilterPeriodeCustomRange({
  initialDari = "",
  initialSampai = "",
  onApply,
  onClose,
}: FilterPeriodeCustomRangeProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [localDari, setLocalDari] = useState(initialDari);
  const [localSampai, setLocalSampai] = useState(initialSampai);
  const [errorMsg, setErrorMsg] = useState("");

  const handleApply = () => {
    if (localDari && localSampai && localDari > localSampai) {
      setErrorMsg("Tanggal Dari tidak boleh melebihi Sampai.");
      return;
    }
    setErrorMsg("");
    onApply(localDari || undefined, localSampai || undefined);
    onClose();
  };

  const handleReset = () => {
    setLocalDari("");
    setLocalSampai("");
    setErrorMsg("");
    onApply(undefined, undefined);
    onClose();
  };

  return (
    <div>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="w-full h-11 min-h-11 px-3 rounded-lg flex items-center justify-between text-xs font-semibold text-ink hover:bg-sunken transition-colors cursor-pointer text-left"
      >
        <span>Pilih rentang tanggal</span>
        <ChevronDown
          size={14}
          className={`text-ink-2 transition-transform duration-150 shrink-0 ${
            isOpen ? "rotate-180" : ""
          }`}
          aria-hidden
        />
      </button>

      {isOpen && (
        <div className="pt-2 px-1 space-y-3">
          <div className="space-y-2.5">
            <div>
              <label
                htmlFor="filter-periode-dari"
                className="block text-xs font-medium text-ink-2 mb-1"
              >
                Dari
              </label>
              <input
                id="filter-periode-dari"
                type="date"
                value={localDari}
                onChange={(e) => {
                  setLocalDari(e.target.value);
                  setErrorMsg("");
                }}
                className="w-full min-w-0 h-10 px-3 text-base rounded-lg border border-line bg-card text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
              />
            </div>

            <div>
              <label
                htmlFor="filter-periode-sampai"
                className="block text-xs font-medium text-ink-2 mb-1"
              >
                Sampai
              </label>
              <input
                id="filter-periode-sampai"
                type="date"
                value={localSampai}
                onChange={(e) => {
                  setLocalSampai(e.target.value);
                  setErrorMsg("");
                }}
                className="w-full min-w-0 h-10 px-3 text-base rounded-lg border border-line bg-card text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
              />
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs text-danger font-medium">{errorMsg}</p>
          )}

          <div className="space-y-1.5 pt-1">
            <button
              type="button"
              onClick={handleApply}
              className="w-full h-10 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
            >
              Terapkan
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="w-full h-9 rounded-lg text-ink-2 hover:text-ink hover:bg-sunken text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
            >
              Atur ulang
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
