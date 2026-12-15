"use client";

import React, { useMemo, useState } from "react";
import { Camera, PenLine, Sparkles, Upload, X } from "lucide-react";
import {
  findBestExistingMatch,
  findCatalogMatch,
  getDefaultImageForCategory,
  parseTextMenu,
  resolveImageUrl,
} from "@/lib/arabic";
import { SMART_IMAGE_CATALOG } from "@/lib/defaults";
import type {
  CookingService,
  GeminiKeySource,
  MenuCategory,
  MenuItem,
  ParsedImportItem,
  PosterSettings,
} from "@/lib/types";

export interface SmartImportPreviewRow {
  checked: boolean;
  title: string;
  price: string;
  old_price: string;
  unit: string;
  badge: string;
  desc: string;
  category: MenuCategory;
  image: string;
  target: string; // "__new__" or existing item id
  orig: ParsedImportItem;
}

export interface SmartImportApplyPayload {
  rows: SmartImportPreviewRow[];
  hideMissing: boolean;
  updateMatchedDetails: boolean;
  cookingServices?: CookingService[];
  posterPatch?: Partial<PosterSettings>;
  saveImmediately: boolean;
}

interface SmartImportModalProps {
  open: boolean;
  existingItems: MenuItem[];
  geminiKeySource: GeminiKeySource;
  onGeminiKeySourceChange: (src: GeminiKeySource) => void;
  onClose: () => void;
  onApply: (payload: SmartImportApplyPayload) => void;
}

export function SmartImportModal({
  open,
  existingItems,
  geminiKeySource,
  onGeminiKeySourceChange,
  onClose,
  onApply,
}: SmartImportModalProps) {
  const [mode, setMode] = useState<"image" | "text">("image");
  const [imageBase64, setImageBase64] = useState("");
  const [imageMime, setImageMime] = useState("image/jpeg");
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [textInput, setTextInput] = useState("");
  const [status, setStatus] = useState<{
    msg: string;
    type: "success" | "error" | "loading";
  } | null>(null);
  const [loadingAI, setLoadingAI] = useState(false);
  const [previewRows, setPreviewRows] = useState<SmartImportPreviewRow[]>([]);
  const [extractedServices, setExtractedServices] = useState<CookingService[]>(
    []
  );
  const [extractedPosterPatch, setExtractedPosterPatch] = useState<
    Partial<PosterSettings>
  >({});
  const [hideMissing, setHideMissing] = useState(true);
  const updateMatchedDetails = true;
  const applyCookingServices = true;
  const applyPosterPatch = true;

  const duplicateTargets = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const row of previewRows) {
      if (row.checked && row.target !== "__new__") {
        counts[row.target] = (counts[row.target] || 0) + 1;
      }
    }
    return new Set(
      Object.entries(counts)
        .filter(([, c]) => c > 1)
        .map(([k]) => k)
    );
  }, [previewRows]);

  const missingCount = useMemo(() => {
    const matched = new Set(
      previewRows
        .filter((r) => r.checked && r.target !== "__new__")
        .map((r) => r.target)
    );
    return existingItems.filter((ex) => ex.available && !matched.has(ex.id))
      .length;
  }, [previewRows, existingItems]);

  if (!open) return null;

  function buildPreview(
    items: ParsedImportItem[],
    services: CookingService[] = [],
    posterPatch: Partial<PosterSettings> = {}
  ) {
    const usedIds = new Set<string>();
    const existingSimple = existingItems.map((ex) => ({
      id: ex.id,
      title: ex.title,
      price: ex.price,
    }));

    const rows: SmartImportPreviewRow[] = items.map((item) => {
      const match = findBestExistingMatch(item.title, existingSimple, usedIds);
      if (match) usedIds.add(match.id);
      const existingMatched = match
        ? existingItems.find((ex) => ex.id === match.id)
        : undefined;
      const matchedImg =
        existingMatched && existingMatched.image.startsWith("/api/uploads/")
          ? existingMatched.image
          : findCatalogMatch(item.title, item.category)?.file ||
            item.image ||
            getDefaultImageForCategory(item.category);
      return {
        checked: true,
        title: item.title,
        price: item.price,
        old_price: item.old_price || "",
        unit: item.unit || "ج.م / كيلو",
        badge: item.badge || "",
        desc: item.desc || "",
        category: item.category,
        image: matchedImg,
        target: match ? match.id : "__new__",
        orig: item,
      };
    });
    setPreviewRows(rows);
    setExtractedServices(services);
    setExtractedPosterPatch(posterPatch);
  }

  function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1600;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
        }
        const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
        setImageBase64(dataUrl);
        setImageMime("image/jpeg");
        setStatus({
          msg: 'تم تجهيز الصورة بنجاح. اضغط "قراءة الأسعار من الصورة بالـ AI".',
          type: "success",
        });
      };
      img.src = String(ev.target?.result || "");
    };
    reader.readAsDataURL(file);
  }

  async function handleParseImageAI() {
    if (!imageBase64) {
      setStatus({ msg: "من فضلك اختر صورة قائمة الأسعار أولاً.", type: "error" });
      return;
    }
    setLoadingAI(true);
    setStatus({
      msg: "جاري قراءة الأصناف والأسعار من الصورة...",
      type: "loading",
    });

    try {
      const res = await fetch("/api/admin/parse-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64,
          mimeType: imageMime,
          apiKey: apiKeyInput.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => null);
      setLoadingAI(false);

      if (!res.ok || !data?.success) {
        setStatus({
          msg: data?.message || "حدث خطأ أثناء قراءة الصورة.",
          type: "error",
        });
        return;
      }

      if (apiKeyInput.trim() && geminiKeySource !== "env") {
        setApiKeyInput("");
        onGeminiKeySourceChange("db");
      }

      const items: ParsedImportItem[] = data.items || [];
      const services: CookingService[] = Array.isArray(data.cookingServices)
        ? data.cookingServices
        : [];
      const patch: Partial<PosterSettings> =
        data.posterPatch && typeof data.posterPatch === "object"
          ? data.posterPatch
          : {};
      buildPreview(items, services, patch);
      setStatus({
        msg: `تم استخراج ${items.length} صنف${
          services.length > 0 ? ` و ${services.length} خدمة تسوية` : ""
        } من الصورة بنجاح! راجعهم بالأسفل ثم اضغط تطبيق.`,
        type: "success",
      });
    } catch {
      setLoadingAI(false);
      setStatus({
        msg: "تعذر الاتصال بالسيرفر أثناء تحليل الصورة.",
        type: "error",
      });
    }
  }

  async function handleDeleteGeminiKey() {
    if (!confirm("هل تريد حذف مفتاح Gemini API المحفوظ؟")) return;
    try {
      const res = await fetch("/api/admin/gemini-key", { method: "DELETE" });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        onGeminiKeySourceChange("none");
        setApiKeyInput("");
        setStatus({
          msg: data.message || "تم حذف المفتاح.",
          type: "success",
        });
      } else {
        setStatus({
          msg: data?.message || "تعذر حذف المفتاح.",
          type: "error",
        });
      }
    } catch {
      setStatus({ msg: "تعذر الاتصال بالسيرفر.", type: "error" });
    }
  }

  function handleCopyAiPrompt() {
    const promptText =
      "اقرأ قائمة أسعار الأسماك من هذه الصورة واكتب كل صنف في سطر منفصل بهذا الشكل فقط بدون مقدمات:\nاسم الصنف | السعر الحالي | السعر القديم إن وجد\nمثال:\nبلطي كبير وسمين | 95 | \nجمبري جامبو | 850 | 1000";
    navigator.clipboard?.writeText(promptText).then(() => {
      setStatus({
        msg: "تم نسخ الأمر! ابعت الصورة + الأمر لـ ChatGPT أو Gemini والصق النتيجة هنا.",
        type: "success",
      });
    });
  }

  function handleParseText() {
    if (!textInput.trim()) {
      setStatus({
        msg: "من فضلك اكتب أو الصق قائمة الأسعار أولاً.",
        type: "error",
      });
      return;
    }
    const parsed = parseTextMenu(textInput);
    if (parsed.length === 0) {
      setStatus({
        msg: "لم نتمكن من استخراج أصناف. اكتب كل صنف وسعره في سطر مثل: بلطي 95",
        type: "error",
      });
      return;
    }
    buildPreview(parsed);
    setStatus({
      msg: `تم استخراج ${parsed.length} صنف. راجع المطابقة بالأسفل ثم اضغط تطبيق.`,
      type: "success",
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
        <div className="px-5 py-4 bg-gradient-to-l from-emerald-900 to-teal-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center text-emerald-200">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black">
                استيراد وتحديث الأسعار بسرعة (من صورة أو نص) ⚡
              </h3>
              <p className="text-xs text-emerald-100">
                ارفع صورة قائمة الأسعار أو الصق نصاً من واتساب، وسيتم مطابقة الأصناف الموجودة أو إضافة الجديدة تلقائياً.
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

        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
          <div className="flex flex-wrap gap-2 pb-3 border-b border-slate-200">
            <button
              type="button"
              onClick={() => setMode("image")}
              className={`px-4 py-2 rounded-xl font-extrabold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer ${
                mode === "image"
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-100 text-slate-700 border border-slate-300"
              }`}
            >
              <Camera className="w-4 h-4" />
              <span>من صورة بالذكاء الاصطناعي (Gemini AI)</span>
            </button>
            <button
              type="button"
              onClick={() => setMode("text")}
              className={`px-4 py-2 rounded-xl font-extrabold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer ${
                mode === "text"
                  ? "bg-sky-600 text-white"
                  : "bg-slate-100 text-slate-700 border border-slate-300"
              }`}
            >
              <PenLine className="w-4 h-4" />
              <span>لصق نص سريع / واتساب (بدون API)</span>
            </button>
          </div>

          {mode === "image" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-extrabold text-xs sm:text-sm text-slate-900 mb-1.5">
                  1. اختر أو التقط صورة قائمة الأسعار:
                </label>
                <label className="flex flex-col items-center justify-center gap-2 p-5 border-2 border-dashed border-emerald-500 rounded-2xl bg-emerald-50/70 cursor-pointer text-center hover:bg-emerald-50">
                  <Upload className="w-7 h-7 text-emerald-600" />
                  <span className="font-extrabold text-xs sm:text-sm text-emerald-900">
                    اضغط هنا لاختيار الصورة أو التصوير بالكاميرا
                  </span>
                  <span className="text-[11px] text-emerald-700">
                    JPG / PNG / WebP — يتم تصغيرها تلقائياً قبل الإرسال
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleImageSelect}
                  />
                </label>
                {imageBase64 && (
                  <div className="mt-3 text-center">
                    <img
                      src={imageBase64}
                      alt="معاينة الصورة"
                      className="max-h-36 mx-auto rounded-xl border border-slate-300 object-contain"
                    />
                  </div>
                )}
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <label className="font-extrabold text-xs sm:text-sm text-slate-900">
                      2. مفتاح Gemini API (مجاني):{" "}
                      {geminiKeySource === "env" && (
                        <span className="text-emerald-600 text-[11px]">
                          (مُعرّف في البيئة ✓)
                        </span>
                      )}
                      {geminiKeySource === "db" && (
                        <span className="text-emerald-600 text-[11px]">
                          (محفوظ وجاهز ✓)
                        </span>
                      )}
                    </label>
                    {geminiKeySource === "db" && (
                      <button
                        type="button"
                        onClick={handleDeleteGeminiKey}
                        className="bg-red-100 text-red-700 border border-red-300 rounded-md px-2 py-0.5 text-[11px] font-bold cursor-pointer"
                      >
                        حذف المفتاح
                      </button>
                    )}
                  </div>

                  {geminiKeySource !== "env" ? (
                    <>
                      <input
                        type="password"
                        value={apiKeyInput}
                        onChange={(e) => setApiKeyInput(e.target.value)}
                        dir="ltr"
                        placeholder={
                          geminiKeySource === "db"
                            ? "•••••••• (محفوظ — اتركه فارغاً أو اكتب مفتاح جديد)"
                            : "الصق مفتاح Gemini API هنا (AIza...)"
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-left bg-white"
                      />
                      <p className="text-[11px] text-slate-500 mt-2 mb-3 leading-relaxed">
                        تحصل على مفتاح مجاني من{" "}
                        <a
                          href="https://aistudio.google.com/apikey"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sky-600 font-bold hover:underline"
                        >
                          Google AI Studio ↗
                        </a>{" "}
                        ويُحفظ بأمان في قاعدة البيانات.
                      </p>
                    </>
                  ) : (
                    <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 p-2.5 rounded-lg mb-3">
                      المفتاح محمي ومُعرّف في متغيرات البيئة وجاهز للاستخدام مباشرة.
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  disabled={loadingAI}
                  onClick={handleParseImageAI}
                  className="w-full bg-gradient-to-l from-emerald-600 to-emerald-500 disabled:opacity-60 text-white py-2.5 px-4 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>
                    {loadingAI
                      ? "جاري تحليل الصورة بالذكاء الاصطناعي... ⏳"
                      : "قراءة الأسعار من الصورة بالـ AI"}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="font-extrabold text-xs sm:text-sm text-slate-900">
                  اكتب أو الصق قائمة الأسعار (كل صنف في سطر):
                </label>
                <button
                  type="button"
                  onClick={handleCopyAiPrompt}
                  className="bg-blue-50 text-blue-700 border border-blue-200 rounded-lg px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>نسخ أمر جاهز لـ ChatGPT / Gemini</span>
                </button>
              </div>
              <textarea
                rows={6}
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder={
                  "مثال:\nبلطي 95\nبوري كفر الشيخ: 180\nدنيس 200 - 400\nجمبري جامبو 850 بدل 1000\nسلطة خضراء | 10 | ج.م / علبة"
                }
                className="w-full p-3 border border-slate-300 rounded-xl text-sm focus:border-sky-500 focus:outline-none"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleParseText}
                  className="bg-sky-600 hover:bg-sky-500 text-white px-5 py-2.5 rounded-xl font-black text-xs sm:text-sm cursor-pointer"
                >
                  ⚡ تحليل النص ومطابقة الأصناف
                </button>
              </div>
            </div>
          )}

          {status && (
            <div
              className={`p-3 rounded-xl text-xs sm:text-sm font-bold border ${
                status.type === "error"
                  ? "bg-red-50 text-red-800 border-red-200"
                  : status.type === "loading"
                  ? "bg-blue-50 text-blue-800 border-blue-200"
                  : "bg-emerald-50 text-emerald-800 border-emerald-200"
              }`}
            >
              {status.msg}
            </div>
          )}

          {previewRows.length > 0 && (
            <div className="pt-4 border-t-2 border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="text-sm text-slate-900">
                  📋 معاينة ومطابقة الأصناف قبل التعديل ({previewRows.length} صنف):
                </strong>
                <span className="text-xs text-slate-500">
                  راجع الأسعار أو عدّلها قبل التطبيق
                </span>
              </div>

              {duplicateTargets.size > 0 && (
                <div className="bg-red-50 border border-red-200 text-red-800 p-2.5 rounded-xl text-xs font-extrabold">
                  ⚠️ تنبيه: يوجد أكثر من سطر موجه لتحديث نفس الصنف الموجود (مظلل بالأحمر). راجع الاختيارات لتجنب الكتابة فوق السعر.
                </div>
              )}

              <label className="flex items-center gap-2.5 bg-orange-50 border border-orange-200 p-3 rounded-xl cursor-pointer text-xs font-extrabold text-orange-900">
                <input
                  type="checkbox"
                  checked={hideMissing}
                  onChange={(e) => setHideMissing(e.target.checked)}
                  className="w-4 h-4 accent-orange-600"
                />
                <span>
                  إخفاء الأصناف غير الموجودة في الصورة/القائمة الجديدة تلقائياً ({missingCount} صنف سيتم إخفاؤه)
                </span>
              </label>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-xs text-right border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800">
                      <th className="p-2 text-center w-10">تطبيق</th>
                      <th className="p-2">اسم الصنف المستخرج</th>
                      <th className="p-2 w-24 text-center">السعر الجديد</th>
                      <th className="p-2 w-24 text-center">السعر القديم</th>
                      <th className="p-2 w-56">الإجراء (تحديث موجود / إضافة جديد)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewRows.map((row, idx) => {
                      const isDup =
                        row.checked &&
                        row.target !== "__new__" &&
                        duplicateTargets.has(row.target);
                      return (
                        <tr
                          key={idx}
                          className={`border-t border-slate-100 ${
                            isDup ? "bg-red-50" : ""
                          }`}
                        >
                          <td className="p-2 text-center align-top pt-3">
                            <input
                              type="checkbox"
                              checked={row.checked}
                              onChange={(e) => {
                                const next = [...previewRows];
                                next[idx] = { ...row, checked: e.target.checked };
                                setPreviewRows(next);
                              }}
                            />
                          </td>
                          <td className="p-2 space-y-1.5">
                            <div className="flex items-center gap-2">
                              <img
                                src={resolveImageUrl(row.image)}
                                alt={row.title}
                                className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0"
                              />
                              <input
                                type="text"
                                value={row.title}
                                onChange={(e) => {
                                  const nextTitle = e.target.value;
                                  const next = [...previewRows];
                                  const nextImage = row.image.startsWith(
                                    "/api/uploads/"
                                  )
                                    ? row.image
                                    : findCatalogMatch(nextTitle, row.category)
                                        ?.file || row.image;
                                  next[idx] = {
                                    ...row,
                                    title: nextTitle,
                                    image: nextImage,
                                  };
                                  setPreviewRows(next);
                                }}
                                className="w-full px-2 py-1 border border-slate-300 rounded-md font-bold"
                              />
                            </div>
                            <select
                              value={row.image}
                              onChange={(e) => {
                                const next = [...previewRows];
                                next[idx] = { ...row, image: e.target.value };
                                setPreviewRows(next);
                              }}
                              aria-label={`صورة ${row.title}`}
                              className="w-full px-2 py-1 border border-slate-200 rounded-md text-[11px] text-slate-700 bg-white font-semibold"
                            >
                              {row.image.startsWith("/api/uploads/") && (
                                <option value={row.image}>
                                  📷 صورة مرفوعة مسبقاً
                                </option>
                              )}
                              {SMART_IMAGE_CATALOG.map((catImg) => (
                                <option key={catImg.file} value={catImg.file}>
                                  🖼️ {catImg.title} ({catImg.cat_label})
                                </option>
                              ))}
                            </select>
                            <input
                              type="text"
                              value={row.desc}
                              onChange={(e) => {
                                const next = [...previewRows];
                                next[idx] = { ...row, desc: e.target.value };
                                setPreviewRows(next);
                              }}
                              placeholder="وصف مختصر للصنف..."
                              className="w-full px-2 py-1 border border-slate-200 rounded-md text-[11px] text-slate-600 bg-slate-50"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="text"
                              value={row.price}
                              onChange={(e) => {
                                const next = [...previewRows];
                                next[idx] = { ...row, price: e.target.value };
                                setPreviewRows(next);
                              }}
                              className="w-full px-2 py-1 border border-orange-500 rounded-md text-center font-black text-orange-600"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="text"
                              value={row.old_price}
                              onChange={(e) => {
                                const next = [...previewRows];
                                next[idx] = { ...row, old_price: e.target.value };
                                setPreviewRows(next);
                              }}
                              className="w-full px-2 py-1 border border-slate-300 rounded-md text-center"
                            />
                          </td>
                          <td className="p-2">
                            <select
                              value={row.target}
                              onChange={(e) => {
                                const next = [...previewRows];
                                next[idx] = { ...row, target: e.target.value };
                                setPreviewRows(next);
                              }}
                              className="w-full px-2 py-1 border border-slate-300 rounded-md font-bold"
                            >
                              <option value="__new__">➕ إضافة كصنف جديد</option>
                              {existingItems.map((ex) => (
                                <option key={ex.id} value={ex.id}>
                                  🔄 تحديث: {ex.title} ({ex.price} ج)
                                </option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3 bg-slate-100 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-white border border-slate-300 font-bold text-xs text-slate-700 cursor-pointer"
          >
            إغلاق
          </button>
          {previewRows.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={
                  duplicateTargets.size > 0 ||
                  !previewRows.some((r) => r.checked)
                }
                onClick={() =>
                  onApply({
                    rows: previewRows,
                    hideMissing,
                    updateMatchedDetails,
                    cookingServices: applyCookingServices
                      ? extractedServices
                      : undefined,
                    posterPatch: applyPosterPatch
                      ? extractedPosterPatch
                      : undefined,
                    saveImmediately: false,
                  })
                }
                className="px-4 py-2 rounded-xl bg-white border-2 border-emerald-600 text-emerald-700 font-extrabold text-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                ✅ تطبيق على الجدول للمراجعة
              </button>
              <button
                type="button"
                disabled={
                  duplicateTargets.size > 0 ||
                  !previewRows.some((r) => r.checked)
                }
                onClick={() =>
                  onApply({
                    rows: previewRows,
                    hideMissing,
                    updateMatchedDetails,
                    cookingServices: applyCookingServices
                      ? extractedServices
                      : undefined,
                    posterPatch: applyPosterPatch
                      ? extractedPosterPatch
                      : undefined,
                    saveImmediately: true,
                  })
                }
                className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-extrabold text-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                💾 تطبيق وحفظ في الموقع فوراً
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
