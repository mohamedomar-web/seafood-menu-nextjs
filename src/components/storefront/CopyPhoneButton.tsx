"use client";

import React, { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyPhoneButton({
  phone,
  label = "نسخ",
}: {
  phone: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const clean = phone.replace(/\s+/g, "");
    try {
      await navigator.clipboard.writeText(clean);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold transition-colors cursor-pointer"
      title={`نسخ الرقم ${phone}`}
    >
      {copied ? (
        <>
          <Check className="w-3 h-3 text-emerald-200" />
          <span>تم النسخ</span>
        </>
      ) : (
        <>
          <Copy className="w-3 h-3" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
