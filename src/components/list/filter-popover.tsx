"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown } from "lucide-react";

interface FilterPopoverProps {
  label: string;
  value: string;
  isActive?: boolean;
  align?: "left" | "right";
  children: (helpers: { close: () => void }) => React.ReactNode;
}

export function FilterPopover({
  label,
  value,
  isActive = false,
  align = "left",
  children,
}: FilterPopoverProps) {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const [position, setPosition] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
  }>({ top: 0, left: 0, width: 320, maxHeight: 400 });

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const collisionPadding = 16;
    const panelWidth = Math.min(320, window.innerWidth - collisionPadding * 2);

    const targetLeft = align === "right" ? rect.right - panelWidth : rect.left;
    const clampedLeft = Math.max(
      collisionPadding,
      Math.min(window.innerWidth - panelWidth - collisionPadding, targetLeft),
    );

    const estimatedHeight = 320;
    const spaceBelow = window.innerHeight - rect.bottom - collisionPadding;
    const spaceAbove = rect.top - collisionPadding;

    const shouldFlip = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;

    let top: number;
    let availableHeight: number;

    if (shouldFlip) {
      availableHeight = Math.max(120, spaceAbove - 8);
      const panelActualHeight = Math.min(estimatedHeight, availableHeight);
      top = Math.max(collisionPadding, rect.top - 8 - panelActualHeight);
    } else {
      availableHeight = Math.max(120, spaceBelow - 8);
      top = rect.bottom + 8;
    }

    setPosition({
      top,
      left: clampedLeft,
      width: panelWidth,
      maxHeight: Math.min(estimatedHeight, availableHeight),
    });
  }, [align]);

  const close = useCallback(() => {
    setIsOpen(false);
  }, []);

  const handleToggle = () => {
    if (!isOpen) {
      updatePosition();
      setIsOpen(true);
    } else {
      setIsOpen(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    const handleClickOutside = (event: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(event.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    const timer = setTimeout(() => {
      if (popoverRef.current) {
        const focusable = popoverRef.current.querySelector<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        focusable?.focus();
      }
    }, 20);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, updatePosition]);

  return (
    <div className="relative inline-block text-left">
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggle}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className={`inline-flex items-center justify-between gap-2 min-h-12 h-12 px-3.5 rounded-lg border text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 ${
          isActive
            ? "border-teal-700 bg-teal-50 text-teal-800"
            : "border-line bg-card text-ink hover:bg-sunken"
        }`}
      >
        <span className="truncate max-w-50">
          <span className="text-ink-2 font-normal mr-1">{label}:</span>
          <span className="font-semibold text-ink">{value}</span>
        </span>
        <ChevronDown
          size={14}
          className={`text-ink-2 shrink-0 transition-transform duration-150 ${
            isOpen ? "rotate-180" : ""
          }`}
          aria-hidden
        />
      </button>

      {isOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-modal="true"
            style={{
              position: "fixed",
              top: `${position.top}px`,
              left: `${position.left}px`,
              width: `${position.width}px`,
              maxHeight: `${position.maxHeight}px`,
              zIndex: 9999,
            }}
            className="bg-card border border-line rounded-xl shadow-lg p-3 overflow-y-auto focus:outline-none"
          >
            {children({ close })}
          </div>,
          document.body,
        )}
    </div>
  );
}
