"use client";

import React, { useMemo, useState } from "react";
import { Loader2, Search, Sparkles, Upload, Wand2, X } from "lucide-react";
import { SMART_IMAGE_CATALOG } from "@/lib/defaults";
import { findCatalogMatch, normalizeArabic } from "@/lib/arabic";

interface SmartImageModalProps {
  open: boolean;
  itemTitle: string;
  currentImage: string;
  generatingAI?: boolean;
  onGenerateAI?: () => void;
  onClose: () => void;
  onSelect: (filename: string, cat: string) => void;
  onTriggerUpload: () => void;
}

const MODAL_CATEGORIES = [
  { id: "all", label: "الكل (جميع الصور)" },
  { id: "fish", label: "أسماك طازجة" },
  { id: "shrimp", label: "جمبري وسيفود" },
  { id: "sides", label: "طواجن وشوربة وسلطات" },
  { id: "offers", label: "صواني وعروض" },
  { id: "frozen", label: "مجمدات ومدخنات" },
];

export function SmartImageModal({
  open,
  itemTitle,
  currentImage,
  generatingAI = false,
  onGenerateAI,
  onClose,
  onSelect,
  onTriggerUpload,
}: SmartImageModalProps) {
  const [search, setSearch] = useState("");
  const [activeCat, setActiveCat] = useState("all");

  const filteredImages = useMemo(() => {
    const q = normalizeArabic(search);
    return SMART_IMAGE_CATALOG.filter((img) => {
      const matchesCat = activeCat === "all" || img.cat.includes(activeCat);
      if (!matchesCat) return false;
      if (!q) return true;
      const hay = normalizeArabic(
        `${img.title} ${img.keywords.join(" ")} ${img.file}`
      );
      return hay.includes(q);
    });
  }, [search, activeCat]);

  if (!open) return null;

  function handleAutoSuggest() {
    if (!itemTitle.trim()) {
      alert("يرجى كتابة اسم الصنف أولاً ليتمكن النظام من اقتراح الصورة المناسبة.");
      return;
    }
    const matched = findCatalogMatch(itemTitle);
    if (matched) {
      onSelect(matched.file, matched.cat);
    } else {
      alert(
        `لم يتم العثور على اقتراح تلقائي لاسم "${itemTitle}". يمكنك اختيار صورة يدوياً من المعرض أدناه.`
      );
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
        <div className="px-5 py-4 bg-gradient-to-l from-slate-900 to-slate-800 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-orange-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black">
                المعرض الذكي لصور الأصناف والمأكولات البحرية 🐟
              </h3>
              <p className="text-xs text-slate-300">
                تحديد صورة لصنف: &ldquo;{itemTitle || "صنف جديد"}&rdquo;
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 bg-slate-50 border-b border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ابحث باسم السمك أو الصنف (مثلاً: جمبري، بوري، دنيس، طاجن، شوربة)..."
                className="w-full pr-9 pl-3 py-2 border border-slate-300 rounded-xl text-sm bg-white focus:border-orange-500 focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={handleAutoSuggest}
              className="bg-gradient-to-l from-orange-600 to-orange-500 text-white font-bold rounded-xl px-4 py-2 text-xs sm:text-sm flex items-center gap-1.5 shadow cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>اقتراح ذكي حسب الاسم</span>
            </button>
            {onGenerateAI && (
              <button
                type="button"
                disabled={generatingAI}
                onClick={onGenerateAI}
                className="bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-bold rounded-xl px-4 py-2 text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
              >
                {generatingAI ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Wand2 className="w-4 h-4 text-orange-400" />
                )}
                <span>{generatingAI ? "جاري التوليد..." : "توليد صورة بالـ AI"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onClose();
                onTriggerUpload();
              }}
              className="bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100 font-bold rounded-xl px-4 py-2 text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>رفع صورة مخصصة</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {MODAL_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCat(cat.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                  activeCat === cat.id
                    ? "bg-orange-600 text-white border-orange-600"
                    : "bg-white text-slate-600 border-slate-300 hover:bg-slate-100"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto flex-1 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {filteredImages.map((img, idx) => {
            const isSelected = currentImage === img.file;
            return (
              <button
                key={`${img.file}-${idx}`}
                type="button"
                onClick={() => onSelect(img.file, img.cat)}
                className={`text-right rounded-xl p-2 border-2 transition-all flex flex-col gap-1.5 cursor-pointer hover:border-orange-400 hover:shadow-md ${
                  isSelected
                    ? "border-orange-600 bg-orange-50/70 ring-2 ring-orange-500/20"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="w-full h-24 rounded-lg overflow-hidden bg-slate-100">
                  <img
                    src={`/images/${img.file}`}
                    alt={img.title}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="font-extrabold text-xs text-slate-900 leading-snug">
                  {img.title}
                </div>
                <span className="self-start text-[10px] text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                  {img.cat_label}
                </span>
              </button>
            );
          })}
        </div>

        <div className="px-5 py-3 bg-slate-100 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
          <span>
            💡 انقر على أي صورة لاختيارها فوراً للصنف. يتم حفظ الاختيار وتحديث المعاينة تلقائياً.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-white border border-slate-300 font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
}
