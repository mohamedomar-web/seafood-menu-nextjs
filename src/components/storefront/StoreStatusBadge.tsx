"use client";

import React, { useSyncExternalStore } from "react";
import { getCairoStoreStatus, type CairoStoreStatus } from "@/lib/store-hours";

function subscribeToMinute(callback: () => void) {
  const id = setInterval(callback, 60_000);
  return () => clearInterval(id);
}

function getClientStatus(): CairoStoreStatus {
  return getCairoStoreStatus();
}

function getServerStatus(): CairoStoreStatus | null {
  return null;
}

export function StoreStatusBadge({ compact = false }: { compact?: boolean }) {
  const status = useSyncExternalStore(
    subscribeToMinute,
    getClientStatus,
    getServerStatus
  );

  const wrapClass = compact
    ? "whitespace-nowrap"
    : "max-w-full whitespace-normal leading-snug";

  if (!status) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-800/80 border border-slate-700 text-slate-300 text-[11px] font-bold ${wrapClass}`}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" />
        <span>{compact ? "10 ص – 6 م" : "يومياً 10:00 ص – 6:00 م"}</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-bold ${wrapClass} ${
        status.isOpen
          ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-300"
          : "bg-amber-500/15 border-amber-500/35 text-amber-300"
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
          status.isOpen ? "bg-emerald-400 pulse-green" : "bg-amber-400"
        }`}
      />
      <span>{compact ? status.shortLabel : status.label}</span>
    </span>
  );
}
