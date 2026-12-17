"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { QrCode, X } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/contact";

export function WhatsAppQrCard({ phone }: { phone: string }) {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const waUrl = buildWhatsAppUrl(
    phone,
    "مرحباً أسماك أبو عمار، أود الاستفسار والطلب الآن"
  );

  useEffect(() => {
    QRCode.toDataURL(waUrl, {
      width: 240,
      margin: 2,
      color: { dark: "#0b1528", light: "#ffffff" },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [waUrl]);

  return (
    <div className="mt-3 bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 flex flex-col items-center text-center gap-2.5 max-w-[210px]">
      <div className="bg-white rounded-2xl p-2 shrink-0 w-[164px] h-[164px] flex items-center justify-center shadow-sm">
        {qrDataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={qrDataUrl}
            alt="QR Code واتساب أسماك أبو عمار"
            width={156}
            height={156}
            className="rounded-lg"
          />
        ) : (
          <QrCode className="w-10 h-10 text-slate-400" />
        )}
      </div>
      <div>
        <span className="text-xs font-extrabold text-white block">
          امسح الكود للطلب عبر واتساب
        </span>
      </div>
    </div>
  );
}

export function WhatsAppQrModal({ phone }: { phone: string }) {
  const [open, setOpen] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  const waUrl = buildWhatsAppUrl(
    phone,
    "مرحباً أسماك أبو عمار، أود الاستفسار والطلب الآن"
  );

  useEffect(() => {
    if (!open || qrDataUrl) return;
    QRCode.toDataURL(waUrl, {
      width: 220,
      margin: 2,
      color: { dark: "#0b1528", light: "#ffffff" },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [open, qrDataUrl, waUrl]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 font-bold py-2 px-3.5 rounded-xl text-xs transition-colors cursor-pointer"
      >
        <QrCode className="w-4 h-4 text-emerald-400" />
        <span>امسح الكود للواتساب من الموبايل</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="bg-white text-slate-900 rounded-3xl p-6 max-w-xs w-full shadow-2xl border border-slate-200 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-black text-base text-slate-900">
                تواصل سريع عبر واتساب
              </h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-500 mb-4 leading-relaxed">
              وجّه كاميرا هاتفك نحو الكود لفتح محادثة واتساب مباشرة مع أسماك أبو عمار:
            </p>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 inline-flex items-center justify-center mb-4">
              {qrDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={qrDataUrl}
                  alt="QR Code واتساب أسماك أبو عمار"
                  width={200}
                  height={200}
                  className="rounded-lg"
                />
              ) : (
                <div className="w-[200px] h-[200px] flex items-center justify-center text-xs text-slate-400">
                  جاري التحميل...
                </div>
              )}
            </div>

            <p className="text-xs font-mono font-bold text-slate-700" dir="ltr">
              {phone}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
