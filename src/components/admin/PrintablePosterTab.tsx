"use client";

import React, { useEffect, useRef, useState } from "react";
import { toPng } from "html-to-image";
import { Download, Share2, Smartphone } from "lucide-react";
import { WhatsAppIcon } from "@/components/BrandIcons";
import { MenuPosterView, POSTER_WIDTH } from "@/components/MenuPosterView";
import { formatWhatsAppMenuText } from "@/lib/arabic";
import type {
  CookingService,
  MenuItem,
  PosterSettings,
  PosterTheme,
} from "@/lib/types";

const EXPORT_PIXEL_RATIO = 2;

interface PrintablePosterTabProps {
  items: MenuItem[];
  cookingServices: CookingService[];
  posterSettings: PosterSettings;
  isDirty: boolean;
  saving?: boolean;
  onSaveNow?: () => void;
  onBackToEditor: () => void;
}

export function PrintablePosterTab({
  items,
  cookingServices,
  posterSettings,
  isDirty,
  saving = false,
  onSaveNow,
  onBackToEditor,
}: PrintablePosterTabProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const posterRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [posterHeight, setPosterHeight] = useState(0);
  const [fullZoom, setFullZoom] = useState(false);
  const [posterTheme, setPosterTheme] = useState<PosterTheme>("ocean");
  const [downloading, setDownloading] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [downloadLabel, setDownloadLabel] = useState(
    "تنزيل صورة المنيو (PNG)"
  );
  const [shareLabel, setShareLabel] = useState("مشاركة على واتساب");
  const [copyLabel, setCopyLabel] = useState("نسخ المنيو كنص للواتساب 💬");

  useEffect(() => {
    function measure() {
      if (posterRef.current) {
        const nextHeight = posterRef.current.offsetHeight;
        if (nextHeight > 0) {
          setPosterHeight(nextHeight);
        }
      }
      if (!wrapperRef.current || fullZoom || window.innerWidth > POSTER_WIDTH + 40) {
        setScale(1);
        return;
      }
      const availWidth = Math.max(240, wrapperRef.current.clientWidth - 16);
      setScale(Math.min(1, availWidth / POSTER_WIDTH));
    }

    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => measure())
        : null;

    if (observer) {
      if (wrapperRef.current) observer.observe(wrapperRef.current);
      if (posterRef.current) observer.observe(posterRef.current);
    }

    const rafId = requestAnimationFrame(measure);
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", measure);
      observer?.disconnect();
    };
  }, [fullZoom]);

  async function generatePosterDataUrl(): Promise<{
    dataUrl: string;
    filename: string;
  } | null> {
    const el = posterRef.current;
    if (!el) return null;

    if (document.fonts?.ready) {
      await document.fonts.ready;
    }

    const imgs = Array.from(el.querySelectorAll("img"));
    await Promise.all(
      imgs.map((img) =>
        img.complete ? Promise.resolve() : img.decode().catch(() => undefined)
      )
    );

    const exportWidth = el.offsetWidth || POSTER_WIDTH;
    const exportHeight = el.offsetHeight;

    const dataUrl = await toPng(el, {
      width: exportWidth,
      height: exportHeight,
      canvasWidth: Math.round(exportWidth * EXPORT_PIXEL_RATIO),
      canvasHeight: Math.round(exportHeight * EXPORT_PIXEL_RATIO),
      pixelRatio: EXPORT_PIXEL_RATIO,
      backgroundColor: "#020b17",
      cacheBust: true,
      style: {
        margin: "0",
        transform: "none",
        borderRadius: "0px",
        boxShadow: "inset 0 0 36px rgba(0,0,0,0.55)",
      },
    });

    const dateStr = new Date().toISOString().slice(0, 10);
    return {
      dataUrl,
      filename: `menu-asmak-abu-ammar-${dateStr}.png`,
    };
  }

  async function handleDownloadPng() {
    setDownloading(true);
    setDownloadLabel("جاري تجهيز الصورة... ⏳");

    try {
      const result = await generatePosterDataUrl();
      if (!result) return;

      const link = document.createElement("a");
      link.download = result.filename;
      link.href = result.dataUrl;
      link.click();

      setDownloadLabel("تم تنزيل الصورة بنجاح! 🎉");
      setTimeout(() => {
        setDownloadLabel("تنزيل صورة المنيو (PNG)");
      }, 3000);
    } catch (err) {
      console.error("PNG export error:", err);
      alert("حدث خطأ أثناء تصدير الصورة، يرجى المحاولة مرة أخرى.");
      setDownloadLabel("تنزيل صورة المنيو (PNG)");
    } finally {
      setDownloading(false);
    }
  }

  async function handleSharePoster() {
    setSharing(true);
    setShareLabel("جاري تجهيز الصورة للمشاركة... ⏳");

    try {
      const result = await generatePosterDataUrl();
      if (!result) return;

      const blob = await (await fetch(result.dataUrl)).blob();
      const file = new File([blob], result.filename, { type: "image/png" });

      if (
        typeof navigator !== "undefined" &&
        "canShare" in navigator &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          files: [file],
          title: "منيو أسماك أبو عمار",
          text: "منيو وأسعار اليوم من أسماك أبو عمار 🐟🦐",
        });
        setShareLabel("تم فتح المشاركة بنجاح ✓");
      } else {
        const link = document.createElement("a");
        link.download = result.filename;
        link.href = result.dataUrl;
        link.click();
        setShareLabel("تم تنزيل الصورة للمشاركة على واتساب ✓");
      }

      setTimeout(() => {
        setShareLabel("مشاركة على واتساب");
      }, 3000);
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        setShareLabel("مشاركة على واتساب");
      } else {
        console.error("Share poster error:", err);
        alert("تعذر فتح المشاركة، يمكنك تنزيل الصورة وإرسالها يدوياً.");
        setShareLabel("مشاركة على واتساب");
      }
    } finally {
      setSharing(false);
    }
  }

  function handleCopyWhatsApp() {
    const text = formatWhatsAppMenuText(items, cookingServices, posterSettings);
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        setCopyLabel("تم نسخ المنيو للواتساب ✓");
        setTimeout(() => setCopyLabel("نسخ المنيو كنص للواتساب 💬"), 2500);
      });
    } else {
      prompt("انسخ نص المنيو التالي:", text);
    }
  }

  return (
    <div className="space-y-4">
      {isDirty && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 p-3.5 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-bold">
          <span>
            لديك تعديلات غير محفوظة في الجدول. احفظها لتحديث الموقع العام أيضاً.
          </span>
          <div className="flex items-center gap-2">
            {onSaveNow && (
              <button
                type="button"
                disabled={saving}
                onClick={onSaveNow}
                className="bg-orange-600 hover:bg-orange-500 disabled:opacity-60 text-white px-3.5 py-1.5 rounded-lg font-bold text-xs cursor-pointer"
              >
                {saving ? "جاري الحفظ..." : "حفظ التعديلات الآن"}
              </button>
            )}
            <button
              type="button"
              onClick={onBackToEditor}
              className="bg-white border border-amber-300 text-amber-900 px-3 py-1.5 rounded-lg font-bold text-xs cursor-pointer"
            >
              العودة للأصناف
            </button>
          </div>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-black text-slate-900">
            لوحة المنيو وتصدير صورة واتساب الرسمية
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            مصممة لقراءة واضحة على الموبايل ومشاركة سريعة على واتساب.
            {posterHeight > 0 && (
              <span className="inline-block mr-2 text-slate-400 font-semibold">
                ({Math.round(POSTER_WIDTH * EXPORT_PIXEL_RATIO)} ×{" "}
                {Math.round(posterHeight * EXPORT_PIXEL_RATIO)} بكسل)
              </span>
            )}
          </p>
          <div className="mt-2.5 inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 border border-slate-200">
            <button
              type="button"
              onClick={() => setPosterTheme("ocean")}
              className={`px-3 py-1 rounded-md text-xs font-extrabold cursor-pointer transition-colors ${
                posterTheme === "ocean"
                  ? "bg-slate-900 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              🌊 خلفية بحرية
            </button>
            <button
              type="button"
              onClick={() => setPosterTheme("solid")}
              className={`px-3 py-1 rounded-md text-xs font-extrabold cursor-pointer transition-colors ${
                posterTheme === "solid"
                  ? "bg-slate-900 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              🎨 كحلي فخم هادئ
            </button>
          </div>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={downloading || sharing}
            onClick={handleSharePoster}
            className="bg-green-600 hover:bg-green-500 disabled:opacity-60 text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Share2 className="w-4 h-4" />
            <span>{shareLabel}</span>
          </button>
          <button
            type="button"
            disabled={downloading || sharing}
            onClick={handleDownloadPng}
            className="bg-orange-600 hover:bg-orange-500 disabled:opacity-60 text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>{downloadLabel}</span>
          </button>
          <button
            type="button"
            onClick={handleCopyWhatsApp}
            className="bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl flex items-center gap-2 cursor-pointer transition-colors"
          >
            <WhatsAppIcon className="w-4 h-4" />
            <span>{copyLabel}</span>
          </button>
        </div>
      </div>

      <div className="md:hidden bg-slate-100 border border-slate-200 rounded-xl p-3 text-center text-xs text-slate-700">
        <div className="flex items-center justify-center gap-1.5 font-bold">
          <Smartphone className="w-4 h-4 text-orange-600" />
          <span>البوستر مصغر تلقائياً ليناسب شاشة موبايلك.</span>
        </div>
        <button
          type="button"
          onClick={() => setFullZoom((z) => !z)}
          className="mt-2 px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-extrabold text-xs cursor-pointer"
        >
          {fullZoom ? "ملائمة شاشة الموبايل" : "تكبير بالحجم الكامل (100%)"}
        </button>
      </div>

      <div
        ref={wrapperRef}
        className="flex justify-center overflow-x-auto pb-4"
      >
        <div
          dir="ltr"
          style={{
            width: `${Math.ceil(POSTER_WIDTH * scale)}px`,
            height:
              posterHeight > 0
                ? `${Math.ceil(posterHeight * scale)}px`
                : undefined,
            overflow: "hidden",
            borderRadius: "16px",
            boxShadow: "0 18px 42px rgba(2, 11, 23, 0.35)",
            flexShrink: 0,
          }}
        >
          <div
            style={{
              width: `${POSTER_WIDTH}px`,
              transform: scale < 1 ? `scale(${scale})` : undefined,
              transformOrigin: "top left",
            }}
          >
            <MenuPosterView
              items={items}
              cookingServices={cookingServices}
              posterSettings={posterSettings}
              theme={posterTheme}
              posterRef={posterRef}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
