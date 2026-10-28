"use client";

import React, { useRef, useState } from "react";

export interface TabItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  content: React.ReactNode;
}

interface TabsProps {
  items: TabItem[];
  defaultTabId?: string;
  className?: string;
}

/**
 * Komponen Tabs Aksesibel WAI-ARIA:
 * - Navigasi keyboard panah kiri/kanan, Home, End
 * - role="tablist", role="tab", role="tabpanel"
 * - Cincin fokus teal-700
 */
export function Tabs({ items, defaultTabId, className = "" }: TabsProps) {
  const [activeId, setActiveId] = useState(defaultTabId || items[0]?.id);
  const tabListRef = useRef<HTMLDivElement>(null);

  const handleSelectTab = (tabId: string) => {
    setActiveId(tabId);
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      params.set("tab", tabId);
      window.history.replaceState(null, "", `${window.location.pathname}?${params.toString()}`);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    let nextIndex = index;

    if (e.key === "ArrowRight") {
      e.preventDefault();
      nextIndex = (index + 1) % items.length;
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      nextIndex = (index - 1 + items.length) % items.length;
    } else if (e.key === "Home") {
      e.preventDefault();
      nextIndex = 0;
    } else if (e.key === "End") {
      e.preventDefault();
      nextIndex = items.length - 1;
    } else {
      return;
    }

    const nextTab = items[nextIndex];
    if (nextTab) {
      handleSelectTab(nextTab.id);
      // Pindahkan fokus ke tombol tab berikutnya
      const buttons = tabListRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
      buttons?.[nextIndex]?.focus();
    }
  };

  const activeItem = items.find((t) => t.id === activeId) || items[0];

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Tab List: menempel di HP di bawah topbar (total <= 112px), statis di desktop */}
      <div
        ref={tabListRef}
        role="tablist"
        aria-orientation="horizontal"
        className="sticky top-(--tinggi-header-mobile) sm:static z-20 bg-card -mx-4 px-4 sm:mx-0 sm:px-0 flex items-center gap-1 border-b border-line overflow-x-auto scrollbar-none py-0.5"
      >
        {items.map((tab, idx) => {
          const isSelected = tab.id === activeId;
          const tabId = `tab-${tab.id}`;
          const panelId = `panel-${tab.id}`;

          return (
            <button
              key={tab.id}
              id={tabId}
              role="tab"
              type="button"
              aria-selected={isSelected}
              aria-controls={panelId}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => handleSelectTab(tab.id)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              className={`inline-flex items-center gap-2 min-h-11 px-4 py-1 text-sm font-semibold border-b-2 -mb-px transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded-t-sm cursor-pointer select-none ${
                isSelected
                  ? "border-teal-700 text-teal-700"
                  : "border-transparent text-ink-2 hover:text-ink hover:border-line"
              }`}
            >
              {tab.icon && <span aria-hidden>{tab.icon}</span>}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Panel */}
      {activeItem && (
        <div
          key={activeItem.id}
          id={`panel-${activeItem.id}`}
          role="tabpanel"
          aria-labelledby={`tab-${activeItem.id}`}
          tabIndex={0}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded-md"
        >
          {activeItem.content}
        </div>
      )}
    </div>
  );
}
