"use client";

import React, { useMemo, useRef, useState } from "react";
import { CheckCircle2, Loader2, Save, Square, Wand2, X } from "lucide-react";
import { resolveImageUrl } from "@/lib/arabic";
import type { GeminiKeySource, MenuItem } from "@/lib/types";

interface BulkImageGenModalProps {
  open: boolean;
  items: MenuItem[];
  geminiKeySource: GeminiKeySource;
  onGeminiKeySourceChange: (src: GeminiKeySource) => void;
  onClose: () => void;
  onItemImageGenerated: (itemId: string, newUrl: string) => void;
  onSaveAll: () => void;
}

export function BulkImageGenModal({
  open,
  items,
  geminiKeySource,
  onGeminiKeySourceChange,
  onClose,
  onItemImageGenerated,
  onSaveAll,
}: BulkImageGenModalProps) {
  const [scope, setScope] = useState<"all" | "needs_unique">("all");
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [running, setRunning] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentTitle, setCurrentTitle] = useState("");
  const [totalCount, setTotalCount] = useState(0);
  const [generatedList, setGeneratedList] = useState<
    Array<{ id: string; title: string; url: string }>
  >([]);
  const [errors, setErrors] = useState<string[]>([]);
  const cancelRef = useRef(false);

  const duplicateOrCookedItems = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const it of items) {
      counts[it.image] = (counts[it.image] || 0) + 1;
    }
    return items.filter(
      (it) =>
        it.image.startsWith("dish-") ||
        it.image.startsWith("gallery-") ||
        counts[it.image] > 1
    );
  }, [items]);

  if (!open) return null;

  const targetItems = scope === "all" ? items : duplicateOrCookedItems;

  async function handleStart() {
    if (targetItems.length === 0) return;
    cancelRef.current = false;
    setRunning(true);
    setCurrentIndex(0);
    setTotalCount(targetItems.length);
    setGeneratedList([]);
    setErrors([]);

    for (let i = 0; i < targetItems.length; i++) {
      if (cancelRef.current) break;
      const item = targetItems[i];
      setCurrentIndex(i + 1);
      setCurrentTitle(item.title);

      try {
        const res = await fetch("/api/admin/generate-image", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: item.title,
            category: item.category,
            desc: item.desc,
            apiKey: apiKeyInput.trim() || undefined,
          }),
        });
        const data = await res.json().catch(() => null);

        if (!res.ok || !data?.success) {
          const msg = data?.message || `HTTP ${res.status}`;
          setErrors((prev) => [...prev, `${item.title}: ${msg}`]);
          if (res.status === 401 || res.status === 429) {
            break;
          }
        } else {
          if (apiKeyInput.trim() && geminiKeySource !== "env") {
            setApiKeyInput("");
            onGeminiKeySourceChange("db");
          }
          onItemImageGenerated(item.id, data.url);
          setGeneratedList((prev) => [
            { id: item.id, title: item.title, url: data.url },
            ...prev,
          ]);
        }
      } catch {
        setErrors((prev) => [...prev, `${item.title}: تعذر الاتصال بالسيرفر.`]);
      }

      if (i < targetItems.length - 1 && !cancelRef.current) {
        await new Promise((r) => setTimeout(r, 4500));
      }
    }

    setRunning(false);
    setCurrentTitle("");
  }

  function handleStop() {
    cancelRef.current = true;
  }

  const progressPct =
    totalCount > 0 ? Math.round((currentIndex / totalCount) * 100) : 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onClick={(e) => {
        if (!running && e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-orange-400">
              <Wand2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black">
                استوديو توليد صور السمك الطازج بالذكاء الاصطناعي
              </h3>
              <p className="text-xs text-slate-300">
                توليد صور حقيقية موحدة للأسماك النيئة على الثلج (أو الأطباق الجانبية) لكل صنف في المنيو
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={running}
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 flex items-center justify-center text-white cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4 text-xs sm:text-sm">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-slate-900">
                مفتاح Gemini API:
              </span>
              {geminiKeySource === "env" && (
                <span className="text-emerald-600 font-bold text-xs">
                  مُعرّف في البيئة ✓
                </span>
              )}
              {geminiKeySource === "db" && (
                <span className="text-emerald-600 font-bold text-xs">
                  محفوظ وجاهز ✓
                </span>
              )}
            </div>
            {geminiKeySource !== "env" && (
              <input
                type="password"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                dir="ltr"
                disabled={running}
                placeholder={
                  geminiKeySource === "db"
                    ? "•••••••• (محفوظ — اتركه فارغاً أو اكتب مفتاح جديد)"
                    : "الصق مفتاح Gemini API هنا (AIza...)"
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-left bg-white"
              />
            )}
          </div>

          <div className="space-y-2">
            <span className="block font-bold text-slate-900 text-xs">
              نطاق التوليد:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={running}
                onClick={() => setScope("all")}
                className={`p-3 rounded-xl border text-right cursor-pointer transition-colors ${
                  scope === "all"
                    ? "bg-orange-50 border-orange-500 text-orange-950 font-bold"
                    : "bg-white border-slate-200 text-slate-700"
                }`}
              >
                <div className="text-xs font-black">
                  كل الأصناف ({items.length} صنف)
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  توليد صورة جديدة مخصصة لكل صنف في المنيو
                </div>
              </button>
              <button
                type="button"
                disabled={running}
                onClick={() => setScope("needs_unique")}
                className={`p-3 rounded-xl border text-right cursor-pointer transition-colors ${
                  scope === "needs_unique"
                    ? "bg-orange-50 border-orange-500 text-orange-950 font-bold"
                    : "bg-white border-slate-200 text-slate-700"
                }`}
              >
                <div className="text-xs font-black">
                  الصور المكررة أو المسوية فقط ({duplicateOrCookedItems.length} صنف)
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  توليد صور للأصناف التي تفتقد صورة مستقلة فقط
                </div>
              </button>
            </div>
          </div>

          {(running || totalCount > 0) && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="flex items-center gap-1.5 text-slate-800">
                  {running ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-orange-600" />
                      <span>
                        جاري توليد {currentIndex} من {totalCount}:{" "}
                        {currentTitle}
                      </span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>
                        اكتمل توليد {generatedList.length} من {totalCount} صورة
                      </span>
                    </>
                  )}
                </span>
                <span className="tabular-nums text-slate-500">
                  {progressPct}%
                </span>
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-orange-600 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}

          {errors.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-800 space-y-1 max-h-28 overflow-y-auto">
              {errors.map((err, i) => (
                <div key={i}>• {err}</div>
              ))}
            </div>
          )}

          {generatedList.length > 0 && (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
              {generatedList.map((g) => (
                <div
                  key={g.id}
                  className="border border-slate-200 rounded-xl p-1.5 bg-white text-center space-y-1"
                >
                  <img
                    src={resolveImageUrl(g.url)}
                    alt={g.title}
                    className="w-full h-16 object-cover rounded-lg"
                  />
                  <div className="text-[10px] font-bold text-slate-800 truncate">
                    {g.title}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="px-5 py-3 bg-slate-100 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={running}
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-white border border-slate-300 font-bold text-xs text-slate-700 cursor-pointer disabled:opacity-50"
          >
            إغلاق
          </button>

          <div className="flex items-center gap-2">
            {running ? (
              <button
                type="button"
                onClick={handleStop}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" />
                <span>إيقاف</span>
              </button>
            ) : (
              <>
                {generatedList.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onSaveAll();
                      onClose();
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>حفظ الصور في الموقع فوراً</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={targetItems.length === 0}
                  onClick={handleStart}
                  className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white font-extrabold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>توليد الصور الآن ({targetItems.length})</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
