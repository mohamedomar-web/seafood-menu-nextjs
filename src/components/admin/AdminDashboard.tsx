"use client";

import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { optimizeImageFileForUpload } from "@/lib/client-image";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Flame,
  Image as ImageIcon,
  LogOut,
  Plus,
  RotateCcw,
  Save,
  Search,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trash2,
  Upload,
  UtensilsCrossed,
  Wand2,
  X,
} from "lucide-react";
import {
  findCatalogMatch,
  getDefaultImageForCategory,
  normalizeArabic,
  resolveImageUrl,
} from "@/lib/arabic";
import type {
  AdminData,
  CookingService,
  GeminiKeySource,
  MenuCategory,
  MenuItem,
  PosterSettings,
} from "@/lib/types";
import { SmartImageModal } from "./SmartImageModal";
import {
  SmartImportModal,
  type SmartImportApplyPayload,
} from "./SmartImportModal";
import { BulkImageGenModal } from "./BulkImageGenModal";
import { PrintablePosterTab } from "./PrintablePosterTab";
import { TelegramSettingsCard } from "./TelegramSettingsCard";

interface AdminDashboardProps {
  initialData: AdminData;
  defaultPasswordWarning: boolean;
}

type AdminTab = "items" | "services" | "poster" | "settings";

const TABLE_FILTER_PILLS = [
  { id: "all", label: "الكل" },
  { id: "fish", label: "أسماك طازجة" },
  { id: "shrimp", label: "جمبري وسيفود" },
  { id: "frozen", label: "مجمدات ورنجة" },
  { id: "sides", label: "أرز وسلطات" },
  { id: "available", label: "المتاح فقط" },
  { id: "hidden", label: "المخفي فقط" },
];

const CATEGORY_OPTIONS: Array<{ value: MenuCategory; label: string }> = [
  { value: "fish", label: "أسماك طازجة" },
  { value: "fish offers", label: "أسماك وعروض" },
  { value: "shrimp", label: "جمبري وسيفود" },
  { value: "shrimp offers", label: "جمبري وعروض" },
  { value: "frozen", label: "مجمدات ورنجة" },
  { value: "frozen offers", label: "مجمدات وعروض" },
  { value: "sides", label: "أرز وسلطات" },
];

const DRAFT_STORAGE_KEY = "abu_ammar_admin_draft";

function subscribeToDraftStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function getDraftSnapshot(): boolean {
  try {
    return Boolean(window.localStorage.getItem(DRAFT_STORAGE_KEY));
  } catch {
    return false;
  }
}

function getServerDraftSnapshot(): boolean {
  return false;
}

interface AdminDraft {
  items: MenuItem[];
  cookingServices: CookingService[];
  heroDealId: string;
  posterSettings: PosterSettings;
}

interface ConfirmDialogState {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
}

export function AdminDashboard({
  initialData,
  defaultPasswordWarning,
}: AdminDashboardProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>("items");
  const [items, setItems] = useState<MenuItem[]>(initialData.items);
  const [cookingServices, setCookingServices] = useState<CookingService[]>(
    initialData.cookingServices
  );
  const [heroDealId, setHeroDealId] = useState<string>(initialData.heroDealId);
  const [posterSettings, setPosterSettings] = useState<PosterSettings>(
    initialData.posterSettings
  );
  const [geminiKeySource, setGeminiKeySource] = useState<GeminiKeySource>(
    initialData.geminiKeySource
  );

  const lastSavedRef = useRef<AdminDraft>({
    items: initialData.items,
    cookingServices: initialData.cookingServices,
    heroDealId: initialData.heroDealId,
    posterSettings: initialData.posterSettings,
  });

  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showPwdWarning, setShowPwdWarning] = useState(defaultPasswordWarning);
  const [draftDismissed, setDraftDismissed] = useState(false);
  const hasStoredDraft = useSyncExternalStore(
    subscribeToDraftStorage,
    getDraftSnapshot,
    getServerDraftSnapshot
  );
  const hasDraft = hasStoredDraft && !draftDismissed;
  const [invalidItemIds, setInvalidItemIds] = useState<Set<string>>(new Set());
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(
    null
  );
  const [notice, setNotice] = useState<{
    msg: string;
    type: "success" | "error";
  } | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [tableFilter, setTableFilter] = useState("all");
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});
  const [manualImageRows, setManualImageRows] = useState<Record<string, boolean>>(
    {}
  );

  const [imageModalItemId, setImageModalItemId] = useState<string | null>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [bulkImageModalOpen, setBulkImageModalOpen] = useState(false);
  const [generatingItemId, setGeneratingItemId] = useState<string | null>(null);

  const uploadInputRef = useRef<HTMLInputElement>(null);
  const uploadTargetIdRef = useRef<string | null>(null);

  const handleSaveRef = useRef(handleSave);

  useEffect(() => {
    handleSaveRef.current = handleSave;
  });

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (!saving) {
          void handleSaveRef.current();
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [saving]);

  useEffect(() => {
    function handleBeforeUnload(e: BeforeUnloadEvent) {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  const stats = useMemo(() => {
    const total = items.length;
    const available = items.filter((it) => it.available).length;
    const hidden = total - available;
    const offers = items.filter(
      (it) => it.category.includes("offers") || Boolean(it.oldPrice)
    ).length;
    return { total, available, hidden, offers };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = normalizeArabic(searchQuery);
    return items.filter((item) => {
      if (tableFilter === "available" && !item.available) return false;
      if (tableFilter === "hidden" && item.available) return false;
      if (
        tableFilter !== "all" &&
        tableFilter !== "available" &&
        tableFilter !== "hidden" &&
        !item.category.includes(tableFilter)
      ) {
        return false;
      }
      if (!q) return true;
      const combined = normalizeArabic(
        `${item.title} ${item.desc} ${item.price}`
      );
      return combined.includes(q);
    });
  }, [items, searchQuery, tableFilter]);

  function markDirty() {
    setIsDirty(true);
  }

  function updateItem(id: string, patch: Partial<MenuItem>) {
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, ...patch } : it))
    );
    markDirty();
  }

  function handleTitleChange(id: string, newTitle: string) {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== id) return it;
        const next: MenuItem = { ...it, title: newTitle };
        if (!manualImageRows[id] && newTitle.trim().length >= 2) {
          const matched = findCatalogMatch(newTitle);
          if (matched) {
            next.image = matched.file;
            if (matched.cat) {
              next.category = matched.cat as MenuCategory;
            }
          }
        }
        return next;
      })
    );
    markDirty();
  }

  function handleAutoSuggestRow(id: string) {
    setManualImageRows((prev) => ({ ...prev, [id]: false }));
    const target = items.find((it) => it.id === id);
    if (!target) return;
    const matched = findCatalogMatch(target.title);
    if (matched) {
      updateItem(id, {
        image: matched.file,
        category: (matched.cat as MenuCategory) || target.category,
      });
    }
  }

  function handleAddNewRow() {
    const newId = `item_new_${Date.now()}`;
    const newItem: MenuItem = {
      id: newId,
      title: "",
      price: "",
      oldPrice: "",
      unit: "ج.م / كيلو",
      desc: "",
      badge: "",
      category: "fish",
      image: "shrimp.webp",
      available: true,
    };
    setItems((prev) => [newItem, ...prev]);
    setExpandedRows((prev) => ({ ...prev, [newId]: true }));
    setTableFilter("all");
    setSearchQuery("");
    markDirty();
  }

  function handleDeleteRow(id: string, title: string) {
    setConfirmDialog({
      title: "حذف صنف",
      message: `هل تريد حذف "${title || "هذا الصنف"}" من المنيو؟`,
      confirmLabel: "حذف الصنف",
      onConfirm: () => {
        setItems((prev) => prev.filter((it) => it.id !== id));
        markDirty();
        setConfirmDialog(null);
      },
    });
  }

  async function handleGenerateSingleImage(item: MenuItem) {
    if (!item.title.trim()) {
      setNotice({ msg: "يرجى كتابة اسم الصنف أولاً قبل توليد الصورة.", type: "error" });
      return;
    }
    setGeneratingItemId(item.id);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: item.title,
          category: item.category,
          desc: item.desc,
        }),
      });
      const data = await res.json().catch(() => null);
      setGeneratingItemId(null);

      if (!res.ok || !data?.success || !data?.url) {
        setNotice({
          msg: data?.message || "تعذر توليد الصورة بالذكاء الاصطناعي.",
          type: "error",
        });
        return;
      }

      setManualImageRows((prev) => ({ ...prev, [item.id]: true }));
      updateItem(item.id, { image: data.url });
      if (geminiKeySource === "none") setGeminiKeySource("db");
      setNotice({
        msg: `تم توليد صورة جديدة للصنف "${item.title}" بنجاح! اضغط حفظ التعديلات لنشرها.`,
        type: "success",
      });
    } catch {
      setGeneratingItemId(null);
      setNotice({ msg: "تعذر الاتصال بالسيرفر أثناء توليد الصورة.", type: "error" });
    }
  }

  function triggerUploadFor(id: string) {
    uploadTargetIdRef.current = id;
    uploadInputRef.current?.click();
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    const targetId = uploadTargetIdRef.current;
    e.target.value = "";
    if (!file || !targetId) return;

    const readyFile = await optimizeImageFileForUpload(file);
    const formData = new FormData();
    formData.append("file", readyFile);

    try {
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.url) {
        setNotice({
          msg: data?.error || "تعذر رفع الصورة.",
          type: "error",
        });
        return;
      }
      setManualImageRows((prev) => ({ ...prev, [targetId]: true }));
      updateItem(targetId, { image: data.url });
    } catch {
      setNotice({ msg: "حدث خطأ أثناء رفع الصورة.", type: "error" });
    }
  }

  async function handleSave(
    overrideItems?: MenuItem[],
    overrideServices?: CookingService[],
    overridePoster?: PosterSettings
  ) {
    const itemsToSave = overrideItems ?? items;
    const servicesToSave = overrideServices ?? cookingServices;
    const posterToSave = overridePoster ?? posterSettings;

    const badIds = new Set<string>();
    for (const it of itemsToSave) {
      if (!it.title.trim() || !it.price.trim()) {
        badIds.add(it.id);
      }
    }
    if (badIds.size > 0) {
      setInvalidItemIds(badIds);
      setActiveTab("items");
      setNotice({
        msg: "يرجى إكمال اسم الصنف والسعر لجميع الأصناف المحددة بالأحمر قبل الحفظ.",
        type: "error",
      });
      return;
    }

    for (const srv of servicesToSave) {
      if (!srv.title.trim() || !srv.price.trim()) {
        setActiveTab("services");
        setNotice({
          msg: "يرجى إكمال اسم طريقة التسوية والسعر قبل الحفظ.",
          type: "error",
        });
        return;
      }
    }

    setInvalidItemIds(new Set());
    setSaving(true);
    setNotice(null);

    try {
      const res = await fetch("/api/admin/menu", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: itemsToSave,
          cookingServices: servicesToSave,
          heroDealId,
          posterSettings: posterToSave,
        }),
      });

      if (res.status === 401) {
        try {
          window.localStorage.setItem(
            DRAFT_STORAGE_KEY,
            JSON.stringify({
              items: itemsToSave,
              cookingServices: servicesToSave,
              heroDealId,
              posterSettings,
            })
          );
        } catch {
          // ignore storage quota errors
        }
        setSaving(false);
        router.push("/admin/login");
        return;
      }

      const data = await res.json().catch(() => null);
      setSaving(false);

      if (!res.ok || !data?.data) {
        setNotice({
          msg: data?.error || "حدث خطأ أثناء حفظ التعديلات.",
          type: "error",
        });
        return;
      }

      setItems(data.data.items);
      setCookingServices(data.data.cookingServices);
      setHeroDealId(data.data.heroDealId);
      setPosterSettings(data.data.posterSettings);
      lastSavedRef.current = {
        items: data.data.items,
        cookingServices: data.data.cookingServices,
        heroDealId: data.data.heroDealId,
        posterSettings: data.data.posterSettings,
      };
      setIsDirty(false);
      setDraftDismissed(true);
      try {
        window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {
        // ignore
      }
      setNotice({
        msg: data.message || "تم حفظ كافة التعديلات بنجاح!",
        type: "success",
      });
    } catch {
      setSaving(false);
      setNotice({
        msg: "تعذر الاتصال بالسيرفر أثناء الحفظ.",
        type: "error",
      });
    }
  }

  function handleDiscardChanges() {
    const saved = lastSavedRef.current;
    setItems(saved.items);
    setCookingServices(saved.cookingServices);
    setHeroDealId(saved.heroDealId);
    setPosterSettings(saved.posterSettings);
    setInvalidItemIds(new Set());
    setIsDirty(false);
    setNotice({ msg: "تم التراجع عن التعديلات غير المحفوظة.", type: "success" });
  }

  function handleRestoreDraft() {
    try {
      const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
      if (!raw) {
        setDraftDismissed(true);
        return;
      }
      const draft = JSON.parse(raw) as AdminDraft;
      if (Array.isArray(draft.items)) setItems(draft.items);
      if (Array.isArray(draft.cookingServices)) {
        setCookingServices(draft.cookingServices);
      }
      if (draft.heroDealId) setHeroDealId(draft.heroDealId);
      if (draft.posterSettings) setPosterSettings(draft.posterSettings);
      setIsDirty(true);
      setDraftDismissed(true);
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      setNotice({
        msg: "تمت استعادة المسودة غير المحفوظة. اضغط حفظ التعديلات لنشرها.",
        type: "success",
      });
    } catch {
      setDraftDismissed(true);
    }
  }

  function handleDismissDraft() {
    setDraftDismissed(true);
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  function handleResetDefaults() {
    setConfirmDialog({
      title: "استعادة القائمة الافتراضية",
      message:
        "هل أنت متأكد من رغبتك في استعادة الأسعار والأصناف الافتراضية الأصلية؟",
      confirmLabel: "استعادة الافتراضي",
      onConfirm: async () => {
        setConfirmDialog(null);
        setSaving(true);
        try {
          const res = await fetch("/api/admin/menu/reset", { method: "POST" });
          const data = await res.json().catch(() => null);
          setSaving(false);
          if (res.ok && data?.data) {
            setItems(data.data.items);
            setCookingServices(data.data.cookingServices);
            setHeroDealId(data.data.heroDealId);
            setPosterSettings(data.data.posterSettings);
            lastSavedRef.current = {
              items: data.data.items,
              cookingServices: data.data.cookingServices,
              heroDealId: data.data.heroDealId,
              posterSettings: data.data.posterSettings,
            };
            setInvalidItemIds(new Set());
            setIsDirty(false);
            setNotice({ msg: data.message, type: "success" });
          }
        } catch {
          setSaving(false);
        }
      },
    });
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  function handleApplyImport(payload: SmartImportApplyPayload) {
    const {
      rows,
      hideMissing,
      updateMatchedDetails,
      cookingServices: importedServices,
      posterPatch,
      saveImmediately,
    } = payload;

    const matchedTargets = new Set<string>();
    const newlyAddedIds = new Set<string>();
    let updatedCount = 0;
    let addedCount = 0;
    let hiddenCount = 0;

    let nextItems = [...items];

    for (const row of rows) {
      if (!row.checked || !row.title.trim()) continue;

      if (row.target !== "__new__") {
        matchedTargets.add(row.target);
        nextItems = nextItems.map((it) => {
          if (it.id !== row.target) return it;
          const basePatch: Partial<MenuItem> = {
            price: row.price.trim(),
            oldPrice: row.old_price.trim(),
            available: true,
          };
          if (updateMatchedDetails) {
            basePatch.title = row.title.trim();
            basePatch.unit = row.unit || it.unit;
            basePatch.badge = row.badge || it.badge;
            basePatch.desc = row.desc || it.desc;
            basePatch.category = row.category || it.category;
            if (!it.image.startsWith("/api/uploads/")) {
              basePatch.image =
                row.image ||
                findCatalogMatch(row.title, row.category)?.file ||
                it.image;
            }
          }
          return { ...it, ...basePatch };
        });
        updatedCount++;
      } else {
        const matchedImg =
          row.image ||
          findCatalogMatch(row.title, row.category)?.file ||
          getDefaultImageForCategory(row.category);
        const newId = `item_new_${Date.now()}_${addedCount}`;
        newlyAddedIds.add(newId);
        const newItem: MenuItem = {
          id: newId,
          title: row.title.trim(),
          price: row.price.trim(),
          oldPrice: row.old_price.trim(),
          unit: row.unit || "ج.م / كيلو",
          desc: row.desc || "",
          badge: row.badge || "",
          category: row.category || "fish",
          image: matchedImg,
          available: true,
        };
        nextItems.push(newItem);
        addedCount++;
      }
    }

    if (hideMissing) {
      nextItems = nextItems.map((it) => {
        if (
          !matchedTargets.has(it.id) &&
          !newlyAddedIds.has(it.id) &&
          it.available
        ) {
          hiddenCount++;
          return { ...it, available: false };
        }
        return it;
      });
    }

    const nextServices =
      importedServices && importedServices.length > 0
        ? importedServices
        : cookingServices;
    const nextPoster =
      posterPatch && Object.keys(posterPatch).length > 0
        ? { ...posterSettings, ...posterPatch }
        : posterSettings;

    setItems(nextItems);
    if (importedServices && importedServices.length > 0) {
      setCookingServices(nextServices);
    }
    if (posterPatch && Object.keys(posterPatch).length > 0) {
      setPosterSettings(nextPoster);
    }
    setImportModalOpen(false);
    markDirty();

    if (saveImmediately) {
      void handleSave(nextItems, nextServices, nextPoster);
    } else {
      setNotice({
        msg: `تم تطبيق الاستيراد في الجدول (تحديث: ${updatedCount}، إضافة: ${addedCount}، إخفاء: ${hiddenCount}). اضغط "حفظ التعديلات" للنشر على الموقع.`,
        type: "success",
      });
    }
  }

  const modalItem = items.find((it) => it.id === imageModalItemId) || null;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 pb-24 sm:pb-12">
      <input
        ref={uploadInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="hidden"
        onChange={handleFileUpload}
      />

      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-30 bg-slate-950 text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center shrink-0">
              <img
                src="/images/abu-ammar-logo.webp"
                alt="أسماك أبو عمار"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="flex items-center gap-2.5 min-w-0">
              <h1 className="text-sm sm:text-base font-black tracking-tight truncate">
                إدارة أسماك أبو عمار
              </h1>
              {isDirty ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[11px] font-bold shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                  <span className="hidden sm:inline">تعديلات غير محفوظة</span>
                  <span className="sm:hidden">غير محفوظ</span>
                </span>
              ) : (
                <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-bold shrink-0">
                  محفوظ
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isDirty && (
              <button
                type="button"
                disabled={saving}
                onClick={handleDiscardChanges}
                className="hidden sm:inline-flex items-center gap-1 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-bold text-xs px-3 py-2 rounded-xl cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>تجاهل</span>
              </button>
            )}

            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave()}
              className={`bg-orange-600 hover:bg-orange-500 disabled:opacity-60 text-white font-extrabold text-xs px-3.5 sm:px-4 py-2 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer ${
                !isDirty ? "opacity-90 hover:opacity-100" : "shadow-md shadow-orange-600/30"
              }`}
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? "جاري الحفظ..." : "حفظ التعديلات"}</span>
            </button>

            <Link
              href="/"
              target="_blank"
              className="hidden sm:inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 font-bold text-xs px-3 py-2 rounded-xl transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>معاينة الموقع</span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              title="تسجيل الخروج"
              className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-red-950/60 border border-slate-800 hover:border-red-800/60 text-slate-300 hover:text-red-300 font-bold text-xs px-3 py-2 rounded-xl transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden md:inline">خروج</span>
            </button>
          </div>
        </div>
      </header>

      {/* Clean Horizontal Tab Bar */}
      <nav className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-1 sm:gap-4 overflow-x-auto scrollbar-none">
          <button
            type="button"
            onClick={() => setActiveTab("items")}
            className={`py-3.5 px-3 text-xs sm:text-sm font-extrabold border-b-2 flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === "items"
                ? "border-orange-600 text-orange-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <UtensilsCrossed className="w-4 h-4" />
            <span>الأصناف والأسعار</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] tabular-nums ${
                activeTab === "items"
                  ? "bg-orange-50 text-orange-700"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {items.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("services")}
            className={`py-3.5 px-3 text-xs sm:text-sm font-extrabold border-b-2 flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === "services"
                ? "border-orange-600 text-orange-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Flame className="w-4 h-4" />
            <span>خدمات التسوية</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] tabular-nums ${
                activeTab === "services"
                  ? "bg-orange-50 text-orange-700"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {cookingServices.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("poster")}
            className={`py-3.5 px-3 text-xs sm:text-sm font-extrabold border-b-2 flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === "poster"
                ? "border-orange-600 text-orange-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <ImageIcon className="w-4 h-4" />
            <span>البوستر وواتساب</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("settings")}
            className={`py-3.5 px-3 text-xs sm:text-sm font-extrabold border-b-2 flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === "settings"
                ? "border-orange-600 text-orange-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>إعدادات المحل</span>
          </button>
        </div>
      </nav>

      {/* Main Content Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 space-y-4">
        {hasDraft && (
          <div className="bg-sky-50 border border-sky-200 text-sky-900 px-4 py-2.5 rounded-xl text-xs font-bold flex flex-wrap items-center justify-between gap-2">
            <span>
              تم العثور على مسودة تعديلات غير محفوظة من جلسة سابقة.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRestoreDraft}
                className="bg-sky-600 hover:bg-sky-500 text-white px-3 py-1 rounded-lg cursor-pointer"
              >
                استعادة المسودة
              </button>
              <button
                type="button"
                onClick={handleDismissDraft}
                className="bg-white border border-sky-300 text-sky-800 px-3 py-1 rounded-lg cursor-pointer"
              >
                تجاهل
              </button>
            </div>
          </div>
        )}

        {showPwdWarning && (
          <div className="bg-amber-50 border border-amber-200 text-amber-900 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                كلمة المرور الافتراضية مفعلة حالياً — يُنصح بتغيير{" "}
                <code className="font-mono bg-amber-100 px-1 rounded">
                  ADMIN_PASSWORD
                </code>{" "}
                في{" "}
                <code className="font-mono bg-amber-100 px-1 rounded">
                  .env.local
                </code>{" "}
                قبل النشر.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowPwdWarning(false)}
              className="text-amber-700 hover:text-amber-950 p-1 cursor-pointer"
              aria-label="إغلاق التنبيه"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {notice && (
          <div
            className={`px-4 py-3 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-between gap-3 ${
              notice.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                : "bg-red-50 border-red-200 text-red-900"
            }`}
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{notice.msg}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="p-1 opacity-70 hover:opacity-100 cursor-pointer"
              aria-label="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* TAB 1: ITEMS & PRICES */}
        {activeTab === "items" && (
          <div className="space-y-4">
            {/* Compact Overview & Hero Deal Strip */}
            <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-xs">
                <div>
                  <span className="text-slate-500 block">إجمالي الأصناف</span>
                  <strong className="text-base font-black text-slate-900 tabular-nums">
                    {stats.total}
                  </strong>
                </div>
                <div className="h-7 w-px bg-slate-200" />
                <div>
                  <span className="text-slate-500 block">متاح</span>
                  <strong className="text-base font-black text-emerald-600 tabular-nums">
                    {stats.available}
                  </strong>
                </div>
                <div className="h-7 w-px bg-slate-200" />
                <div>
                  <span className="text-slate-500 block">مخفي</span>
                  <strong className="text-base font-black text-slate-500 tabular-nums">
                    {stats.hidden}
                  </strong>
                </div>
                <div className="h-7 w-px bg-slate-200" />
                <div>
                  <span className="text-slate-500 block">العروض</span>
                  <strong className="text-base font-black text-amber-600 tabular-nums">
                    {stats.offers}
                  </strong>
                </div>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap w-full sm:w-auto">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5 shrink-0">
                  <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
                  <span>عرض اليوم (الهيرو):</span>
                </label>
                <select
                  value={heroDealId}
                  onChange={(e) => {
                    setHeroDealId(e.target.value);
                    markDirty();
                  }}
                  className="flex-1 sm:flex-initial min-w-[220px] bg-slate-50 border border-slate-300 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none"
                >
                  {items.map((it) => (
                    <option key={it.id} value={it.id}>
                      {it.title || "صنف بدون اسم"} — ({it.price || "0"} ج.م)
                      {!it.available ? " [مخفي]" : ""}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Main Items Card */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              {/* Unified Filter & Action Toolbar */}
              <div className="p-4 border-b border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="relative w-full sm:w-80">
                    <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="ابحث باسم الصنف أو السعر..."
                      className="w-full pr-9 pl-8 py-2 border border-slate-300 rounded-xl text-xs sm:text-sm focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 focus:outline-none"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                        aria-label="مسح البحث"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => setBulkImageModalOpen(true)}
                      className="flex-1 sm:flex-initial bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-300 font-bold text-xs px-3.5 py-2 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Wand2 className="w-4 h-4" />
                      <span>توليد صور AI</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setImportModalOpen(true)}
                      className="flex-1 sm:flex-initial bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-3.5 py-2 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Camera className="w-4 h-4" />
                      <span>استيراد ذكي (AI / نص)</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleAddNewRow}
                      className="flex-1 sm:flex-initial bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-3.5 py-2 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      <span>إضافة صنف</span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap gap-1.5">
                    {TABLE_FILTER_PILLS.map((pill) => (
                      <button
                        key={pill.id}
                        type="button"
                        onClick={() => setTableFilter(pill.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition-colors ${
                          tableFilter === pill.id
                            ? "bg-slate-900 text-white border-slate-900"
                            : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {pill.label}
                      </button>
                    ))}
                  </div>
                  <span className="text-xs text-slate-500 font-semibold tabular-nums">
                    عرض {filteredItems.length} من {items.length}
                  </span>
                </div>
              </div>

              {/* Desktop Structured Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-right border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500">
                      <th className="py-3 px-3 w-10 text-center">#</th>
                      <th className="py-3 px-3">الصنف</th>
                      <th className="py-3 px-3 w-36">الفئة</th>
                      <th className="py-3 px-3 w-32 text-center">السعر (ج.م)</th>
                      <th className="py-3 px-3 w-28 text-center">السعر القديم</th>
                      <th className="py-3 px-3 w-36">الشارة</th>
                      <th className="py-3 px-3 w-16 text-center">متاح</th>
                      <th className="py-3 px-3 w-24 text-center">إجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {filteredItems.map((item, idx) => {
                      const isExpanded = Boolean(expandedRows[item.id]);
                      return (
                        <React.Fragment key={item.id}>
                          <tr
                            className={`transition-colors ${
                              invalidItemIds.has(item.id)
                                ? "bg-rose-50/70"
                                : !item.available
                                ? "bg-slate-50/70 opacity-65"
                                : "bg-white hover:bg-slate-50/60"
                            }`}
                          >
                            <td className="py-2.5 px-3 text-center text-xs font-bold text-slate-400 tabular-nums">
                              {idx + 1}
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="flex items-center gap-2.5">
                                <button
                                  type="button"
                                  onClick={() => setImageModalItemId(item.id)}
                                  className="relative w-11 h-11 rounded-lg overflow-hidden border border-slate-200 shrink-0 group cursor-pointer bg-slate-100"
                                  title="تغيير الصورة"
                                >
                                  <img
                                    src={resolveImageUrl(item.image)}
                                    alt={item.title}
                                    className="w-full h-full object-cover"
                                  />
                                  <span className="absolute inset-0 bg-slate-950/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                                    <ImageIcon className="w-4 h-4" />
                                  </span>
                                </button>
                                <input
                                  type="text"
                                  value={item.title}
                                  onChange={(e) =>
                                    handleTitleChange(item.id, e.target.value)
                                  }
                                  placeholder="اسم الصنف"
                                  className="w-full px-2.5 py-1.5 border border-slate-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 rounded-lg text-sm font-bold text-slate-900 focus:outline-none bg-white"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleAutoSuggestRow(item.id)}
                                  title="اقتراح ذكي للصورة والفئة"
                                  className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50 border border-transparent hover:border-amber-200 shrink-0 cursor-pointer"
                                >
                                  <Sparkles className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                            <td className="py-2.5 px-3">
                              <select
                                value={item.category}
                                onChange={(e) =>
                                  updateItem(item.id, {
                                    category: e.target.value as MenuCategory,
                                  })
                                }
                                className="w-full px-2 py-1.5 border border-slate-200 focus:border-orange-500 rounded-lg text-xs font-bold text-slate-700 bg-white focus:outline-none"
                              >
                                {CATEGORY_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-2.5 px-3">
                              <input
                                type="text"
                                inputMode="decimal"
                                value={item.price}
                                onChange={(e) =>
                                  updateItem(item.id, { price: e.target.value })
                                }
                                placeholder="0"
                                className="w-full px-2 py-1.5 border border-orange-300 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 rounded-lg text-sm font-black text-orange-600 text-center tabular-nums focus:outline-none bg-white"
                              />
                            </td>
                            <td className="py-2.5 px-3">
                              <input
                                type="text"
                                inputMode="decimal"
                                value={item.oldPrice}
                                onChange={(e) =>
                                  updateItem(item.id, {
                                    oldPrice: e.target.value,
                                  })
                                }
                                placeholder="—"
                                className="w-full px-2 py-1.5 border border-slate-200 focus:border-orange-500 rounded-lg text-xs text-slate-500 text-center tabular-nums focus:outline-none bg-white"
                              />
                            </td>
                            <td className="py-2.5 px-3">
                              <input
                                type="text"
                                value={item.badge}
                                onChange={(e) =>
                                  updateItem(item.id, { badge: e.target.value })
                                }
                                placeholder="اختياري"
                                className="w-full px-2.5 py-1.5 border border-slate-200 focus:border-orange-500 rounded-lg text-xs text-slate-700 focus:outline-none bg-white"
                              />
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <button
                                type="button"
                                role="switch"
                                aria-checked={item.available}
                                aria-label={`تفعيل ${item.title}`}
                                onClick={() =>
                                  updateItem(item.id, {
                                    available: !item.available,
                                  })
                                }
                                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                                  item.available
                                    ? "bg-emerald-500"
                                    : "bg-slate-300"
                                }`}
                              >
                                <span
                                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                                    item.available
                                      ? "-translate-x-4"
                                      : "translate-x-0"
                                  }`}
                                />
                              </button>
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedRows((prev) => ({
                                      ...prev,
                                      [item.id]: !isExpanded,
                                    }))
                                  }
                                  title="تفاصيل إضافية"
                                  className={`p-1.5 rounded-lg border cursor-pointer transition-colors ${
                                    isExpanded
                                      ? "bg-slate-900 text-white border-slate-900"
                                      : "bg-white text-slate-500 border-slate-200 hover:bg-slate-100"
                                  }`}
                                >
                                  <SlidersHorizontal className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleDeleteRow(item.id, item.title)
                                  }
                                  title="حذف الصنف"
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200 cursor-pointer transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>

                          {isExpanded && (
                            <tr className="bg-slate-50/90">
                              <td colSpan={8} className="px-6 py-4">
                                <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
                                  <div className="lg:col-span-3">
                                    <label className="block text-[11px] font-bold text-slate-500 mb-1">
                                      الوحدة
                                    </label>
                                    <input
                                      type="text"
                                      value={item.unit}
                                      onChange={(e) =>
                                        updateItem(item.id, {
                                          unit: e.target.value,
                                        })
                                      }
                                      className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white focus:border-orange-500 focus:outline-none"
                                    />
                                  </div>
                                  <div className="lg:col-span-5">
                                    <label className="block text-[11px] font-bold text-slate-500 mb-1">
                                      الوصف المختصر
                                    </label>
                                    <input
                                      type="text"
                                      value={item.desc}
                                      onChange={(e) =>
                                        updateItem(item.id, {
                                          desc: e.target.value,
                                        })
                                      }
                                      placeholder="وصف مختصر يظهر للعملاء"
                                      className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white focus:border-orange-500 focus:outline-none"
                                    />
                                  </div>
                                  <div className="lg:col-span-4 flex flex-wrap items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setImageModalItemId(item.id)
                                      }
                                      className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer"
                                    >
                                      <ImageIcon className="w-3.5 h-3.5 text-orange-600" />
                                      <span>المعرض</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => triggerUploadFor(item.id)}
                                      className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer"
                                    >
                                      <Upload className="w-3.5 h-3.5 text-sky-600" />
                                      <span>رفع صورة</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setHeroDealId(item.id);
                                        markDirty();
                                      }}
                                      className={`px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                                        heroDealId === item.id
                                          ? "bg-amber-50 border-amber-300 text-amber-800"
                                          : "bg-white border-slate-300 hover:bg-slate-100 text-slate-700"
                                      }`}
                                    >
                                      <Star className="w-3.5 h-3.5 text-amber-500" />
                                      <span>
                                        {heroDealId === item.id
                                          ? "عرض اليوم الحالي"
                                          : "تعيين كعرض اليوم"}
                                      </span>
                                    </button>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Operate-Mode Cards */}
              <div className="md:hidden divide-y divide-slate-200">
                {filteredItems.map((item) => {
                  const isExpanded = Boolean(expandedRows[item.id]);
                  return (
                    <div
                      key={item.id}
                      className={`p-3.5 space-y-3 ${
                        !item.available ? "bg-slate-50 opacity-65" : "bg-white"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setImageModalItemId(item.id)}
                          className="w-12 h-12 rounded-xl overflow-hidden border border-slate-200 shrink-0 bg-slate-100"
                        >
                          <img
                            src={resolveImageUrl(item.image)}
                            alt={item.title}
                            className="w-full h-full object-cover"
                          />
                        </button>
                        <input
                          type="text"
                          value={item.title}
                          onChange={(e) =>
                            handleTitleChange(item.id, e.target.value)
                          }
                          placeholder="اسم الصنف"
                          className="flex-1 min-w-0 px-2.5 py-2 border border-slate-300 rounded-xl text-sm font-bold focus:border-orange-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          role="switch"
                          aria-checked={item.available}
                          aria-label={`تفعيل ${item.title}`}
                          onClick={() =>
                            updateItem(item.id, { available: !item.available })
                          }
                          className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors ${
                            item.available ? "bg-emerald-500" : "bg-slate-300"
                          }`}
                        >
                          <span
                            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                              item.available
                                ? "-translate-x-4"
                                : "translate-x-0"
                            }`}
                          />
                        </button>
                      </div>

                      <div className="flex items-end gap-2">
                        <div className="flex-1">
                          <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                            السعر الحالي
                          </label>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={item.price}
                            onChange={(e) =>
                              updateItem(item.id, { price: e.target.value })
                            }
                            className="w-full px-2.5 py-2 border border-orange-300 rounded-xl text-sm font-black text-orange-600 text-center tabular-nums"
                          />
                        </div>
                        <div className="flex-1">
                          <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                            السعر القديم
                          </label>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={item.oldPrice}
                            onChange={(e) =>
                              updateItem(item.id, { oldPrice: e.target.value })
                            }
                            placeholder="—"
                            className="w-full px-2.5 py-2 border border-slate-300 rounded-xl text-xs text-center text-slate-500 tabular-nums"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedRows((prev) => ({
                              ...prev,
                              [item.id]: !isExpanded,
                            }))
                          }
                          className="px-2.5 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1"
                        >
                          <span>تفاصيل</span>
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform ${
                              isExpanded ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRow(item.id, item.title)}
                          className="p-2 rounded-xl bg-red-50 text-red-600 border border-red-200"
                          aria-label="حذف"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {isExpanded && (
                        <div className="pt-2.5 border-t border-slate-100 grid grid-cols-2 gap-2.5 text-xs">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 mb-1">
                              الفئة
                            </label>
                            <select
                              value={item.category}
                              onChange={(e) =>
                                updateItem(item.id, {
                                  category: e.target.value as MenuCategory,
                                })
                              }
                              className="w-full px-2 py-1.5 border border-slate-300 rounded-lg font-bold bg-white"
                            >
                              {CATEGORY_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 mb-1">
                              الشارة
                            </label>
                            <input
                              type="text"
                              value={item.badge}
                              onChange={(e) =>
                                updateItem(item.id, { badge: e.target.value })
                              }
                              placeholder="الأكثر طلباً"
                              className="w-full px-2 py-1.5 border border-slate-300 rounded-lg"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 mb-1">
                              الوحدة
                            </label>
                            <input
                              type="text"
                              value={item.unit}
                              onChange={(e) =>
                                updateItem(item.id, { unit: e.target.value })
                              }
                              className="w-full px-2 py-1.5 border border-slate-300 rounded-lg"
                            />
                          </div>
                          <div className="flex items-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => triggerUploadFor(item.id)}
                              className="flex-1 py-1.5 rounded-lg bg-sky-50 text-sky-700 border border-sky-200 font-bold"
                            >
                              رفع صورة
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAutoSuggestRow(item.id)}
                              className="p-1.5 rounded-lg bg-amber-50 text-amber-600 border border-amber-200"
                              title="اقتراح ذكي"
                            >
                              <Sparkles className="w-4 h-4" />
                            </button>
                          </div>
                          <div className="col-span-2">
                            <label className="block text-[10px] font-bold text-slate-500 mb-1">
                              الوصف المختصر
                            </label>
                            <input
                              type="text"
                              value={item.desc}
                              onChange={(e) =>
                                updateItem(item.id, { desc: e.target.value })
                              }
                              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {filteredItems.length === 0 && (
                <div className="py-12 px-4 text-center">
                  <p className="text-sm font-bold text-slate-700 mb-1">
                    لا توجد أصناف مطابقة للبحث أو الفلتر الحالي
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setTableFilter("all");
                    }}
                    className="mt-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
                  >
                    عرض جميع الأصناف
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: COOKING SERVICES */}
        {activeTab === "services" && (
          <div className="max-w-5xl mx-auto bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-black text-slate-900">
                  أسعار وطرق التسوية والطهي بالطلب
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  تظهر مباشرة في واجهة الموقع ولوحة المنيو المطبوعة
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCookingServices((prev) => [
                    ...prev,
                    { title: "", price: "45 ج.م" },
                  ]);
                  markDirty();
                }}
                className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-3.5 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة طريقة تسوية</span>
              </button>
            </div>

            <div className="px-4 sm:px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-slate-600 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-orange-500" />
                <span>اقتراحات سريعة:</span>
              </span>
              {[
                ["طاجن وايت صوص بالموتزاريلا", "55 ج.م"],
                ["بترفلاي بالزبدة والليمون", "50 ج.م"],
                ["شوي زيت وليمون عالفحم", "40 ج.م"],
                ["تسوية سبيط طاجن / مقلي", "45 ج.م"],
              ].map(([title, price]) => (
                <button
                  key={title}
                  type="button"
                  onClick={() => {
                    setCookingServices((prev) => [...prev, { title, price }]);
                    markDirty();
                  }}
                  className="bg-white hover:bg-orange-50 border border-slate-300 rounded-lg px-2.5 py-1 font-bold text-slate-700 cursor-pointer transition-colors"
                >
                  + {title} ({price})
                </button>
              ))}
            </div>

            <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-3">
              {cookingServices.map((srv, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 bg-slate-50 border border-slate-200 p-2.5 rounded-xl"
                >
                  <Flame className="w-4 h-4 text-orange-500 shrink-0" />
                  <input
                    type="text"
                    value={srv.title}
                    onChange={(e) => {
                      const next = [...cookingServices];
                      next[idx] = { ...srv, title: e.target.value };
                      setCookingServices(next);
                      markDirty();
                    }}
                    placeholder="طريقة التسوية"
                    className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-bold bg-white focus:border-orange-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={srv.price}
                    onChange={(e) => {
                      const next = [...cookingServices];
                      next[idx] = { ...srv, price: e.target.value };
                      setCookingServices(next);
                      markDirty();
                    }}
                    placeholder="السعر"
                    className="w-24 px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-black text-orange-600 text-center tabular-nums bg-white focus:border-orange-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setCookingServices((prev) =>
                        prev.filter((_, i) => i !== idx)
                      );
                      markDirty();
                    }}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                    aria-label="حذف"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="px-4 sm:px-5 py-4 bg-slate-50 border-t border-slate-200">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                ملاحظة أسفل خدمات التسوية (تظهر في البوستر):
              </label>
              <input
                type="text"
                value={posterSettings.cooking_note}
                onChange={(e) => {
                  setPosterSettings({
                    ...posterSettings,
                    cooking_note: e.target.value,
                  });
                  markDirty();
                }}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* TAB 3: POSTER & WHATSAPP */}
        {activeTab === "poster" && (
          <PrintablePosterTab
            items={items}
            cookingServices={cookingServices}
            posterSettings={posterSettings}
            isDirty={isDirty}
            saving={saving}
            onSaveNow={() => handleSave()}
            onBackToEditor={() => setActiveTab("items")}
          />
        )}

        {/* TAB 4: SHOP SETTINGS */}
        {activeTab === "settings" && (
          <div className="max-w-3xl mx-auto space-y-5">
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-slate-200">
                <h2 className="text-base font-black text-slate-900">
                  بيانات المحل والتواصل في البوستر وواتساب
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  تُستخدم هذه البيانات في تذييل بوستر المنيو الرسمي ورسالة المنيو النصية
                </p>
              </div>
              <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    عنوان شريط الطلب والتوصيل:
                  </label>
                  <input
                    type="text"
                    value={posterSettings.order_banner}
                    onChange={(e) => {
                      setPosterSettings({
                        ...posterSettings,
                        order_banner: e.target.value,
                      });
                      markDirty();
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    تسمية الرقم الأول:
                  </label>
                  <input
                    type="text"
                    value={posterSettings.phone1_label}
                    onChange={(e) => {
                      setPosterSettings({
                        ...posterSettings,
                        phone1_label: e.target.value,
                      });
                      markDirty();
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    الرقم الأول:
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={posterSettings.phone1}
                    onChange={(e) => {
                      setPosterSettings({
                        ...posterSettings,
                        phone1: e.target.value,
                      });
                      markDirty();
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    تسمية الرقم الثاني:
                  </label>
                  <input
                    type="text"
                    value={posterSettings.phone2_label}
                    onChange={(e) => {
                      setPosterSettings({
                        ...posterSettings,
                        phone2_label: e.target.value,
                      });
                      markDirty();
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    الرقم الثاني:
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={posterSettings.phone2}
                    onChange={(e) => {
                      setPosterSettings({
                        ...posterSettings,
                        phone2: e.target.value,
                      });
                      markDirty();
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    العنوان:
                  </label>
                  <input
                    type="text"
                    value={posterSettings.address}
                    onChange={(e) => {
                      setPosterSettings({
                        ...posterSettings,
                        address: e.target.value,
                      });
                      markDirty();
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    ملاحظة الفوتر:
                  </label>
                  <input
                    type="text"
                    value={posterSettings.footer_note}
                    onChange={(e) => {
                      setPosterSettings({
                        ...posterSettings,
                        footer_note: e.target.value,
                      });
                      markDirty();
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <TelegramSettingsCard />

            <div className="bg-white border border-rose-200 rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-black text-rose-900">
                  استعادة البيانات الافتراضية
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  سيتم استبدال كافة الأصناف والأسعار وخدمات التسوية الحالية بالقائمة الافتراضية الأصلية.
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={handleResetDefaults}
                className="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 font-bold text-xs px-4 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>استعادة القائمة الافتراضية</span>
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Mobile Sticky Bottom Action Bar */}
      {activeTab === "items" && (
        <div className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-slate-950/95 backdrop-blur-md border-t border-slate-800 px-3 py-2.5 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setImportModalOpen(true)}
            className="flex-1 py-2.5 rounded-xl bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 font-bold text-xs flex items-center justify-center gap-1"
          >
            <Camera className="w-4 h-4" />
            <span>استيراد AI</span>
          </button>
          <button
            type="button"
            onClick={handleAddNewRow}
            className="flex-1 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white font-bold text-xs flex items-center justify-center gap-1"
          >
            <Plus className="w-4 h-4 text-emerald-400" />
            <span>صنف جديد</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave()}
            className="flex-[1.5] py-2.5 rounded-xl bg-orange-600 text-white font-extrabold text-xs flex items-center justify-center gap-1.5"
          >
            {isDirty && (
              <span className="w-2 h-2 rounded-full bg-amber-300 animate-pulse" />
            )}
            <Save className="w-4 h-4" />
            <span>{saving ? "جاري الحفظ..." : "حفظ التعديلات"}</span>
          </button>
        </div>
      )}

      <SmartImageModal
        key={modalItem?.id ?? "closed"}
        open={Boolean(modalItem)}
        itemTitle={modalItem?.title || ""}
        currentImage={modalItem?.image || ""}
        generatingAI={Boolean(modalItem && generatingItemId === modalItem.id)}
        onGenerateAI={
          modalItem
            ? () => {
                void handleGenerateSingleImage(modalItem).then(() => {
                  setImageModalItemId(null);
                });
              }
            : undefined
        }
        onClose={() => setImageModalItemId(null)}
        onSelect={(filename, cat) => {
          if (!modalItem) return;
          setManualImageRows((prev) => ({ ...prev, [modalItem.id]: true }));
          const patch: Partial<MenuItem> = { image: filename };
          if (modalItem.category === "fish" && cat && cat !== "fish") {
            patch.category = cat as MenuCategory;
          }
          updateItem(modalItem.id, patch);
          setImageModalItemId(null);
        }}
        onTriggerUpload={() => {
          if (modalItem) triggerUploadFor(modalItem.id);
        }}
      />

      {importModalOpen && (
        <SmartImportModal
          open={importModalOpen}
          existingItems={items}
          geminiKeySource={geminiKeySource}
          onGeminiKeySourceChange={setGeminiKeySource}
          onClose={() => setImportModalOpen(false)}
          onApply={handleApplyImport}
        />
      )}

      {bulkImageModalOpen && (
        <BulkImageGenModal
          open={bulkImageModalOpen}
          items={items}
          geminiKeySource={geminiKeySource}
          onGeminiKeySourceChange={setGeminiKeySource}
          onClose={() => setBulkImageModalOpen(false)}
          onItemImageGenerated={(itemId, newUrl) => {
            setManualImageRows((prev) => ({ ...prev, [itemId]: true }));
            updateItem(itemId, { image: newUrl });
          }}
          onSaveAll={() => {
            void handleSave();
          }}
        />
      )}

      {confirmDialog && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmDialog(null);
          }}
        >
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="text-base font-black text-slate-900">
              {confirmDialog.title}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {confirmDialog.message}
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={confirmDialog.onConfirm}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
              >
                {confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
