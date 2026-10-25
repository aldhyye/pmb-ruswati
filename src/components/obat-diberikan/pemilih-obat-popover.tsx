"use client";

import { useEffect, useRef, useState, useCallback, type ReactNode } from "react";
import { createPortal } from "react-dom";

interface PemilihObatPopoverProps {
  isOpen: boolean;
  anchorRef: React.RefObject<HTMLElement | null>;
  children: ReactNode;
  onClose: () => void;
}

export function PemilihObatPopover({
  isOpen,
  anchorRef,
  children,
  onClose,
}: PemilihObatPopoverProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
  }>({
    top: 0,
    left: 0,
    width: 280,
    maxHeight: 384,
  });

  const updatePosition = useCallback(() => {
    if (!anchorRef.current) return;
    const rect = anchorRef.current.getBoundingClientRect();
    const panelWidth = Math.max(rect.width, 280);
    const estimatedHeight = 384; // 8 baris @ 48px
    const margin = 16;
    const spaceBelow = window.innerHeight - rect.bottom - margin;
    const spaceAbove = rect.top - margin;

    let top = rect.bottom + 4;
    let availableHeight = spaceBelow;

    // Flip ke atas jika ruang di bawah tidak cukup dan ruang di atas lebih besar
    if (spaceBelow < estimatedHeight && spaceAbove > spaceBelow) {
      const h = Math.min(estimatedHeight, spaceAbove);
      top = rect.top - h - 4;
      availableHeight = spaceAbove;
    }

    // Hindari overflow horizontal layar
    const maxLeft = window.innerWidth - panelWidth - margin;
    const clampedLeft = Math.max(margin, Math.min(rect.left, maxLeft));

    setCoords({
      top: Math.max(margin, top),
      left: clampedLeft,
      width: panelWidth,
      maxHeight: Math.min(estimatedHeight, availableHeight),
    });
  }, [anchorRef]);

  useEffect(() => {
    if (!isOpen) return;

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        panelRef.current &&
        !panelRef.current.contains(target) &&
        anchorRef.current &&
        !anchorRef.current.contains(target)
      ) {
        onClose();
      }
    };

    document.addEventListener("mousedown", handleMouseDown);

    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      document.removeEventListener("mousedown", handleMouseDown);
    };
  }, [isOpen, updatePosition, anchorRef, onClose]);

  if (!isOpen || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div
      ref={panelRef}
      style={{
        position: "fixed",
        top: `${coords.top}px`,
        left: `${coords.left}px`,
        width: `${coords.width}px`,
        maxHeight: `${coords.maxHeight}px`,
        zIndex: 60,
      }}
      className="bg-card border border-line rounded-xl overflow-y-auto overscroll-contain shadow-sm focus:outline-none"
    >
      {children}
    </div>,
    document.body,
  );
}
