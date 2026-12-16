"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Bike,
  Flame,
  Info,
  PenSquare,
  Phone,
  Search,
  X,
} from "lucide-react";
import { WhatsAppIcon } from "@/components/BrandIcons";
import {
  ADMIN_HINT_COOKIE,
  DEFAULT_PHONE1,
  normalizeArabic,
  resolveImageUrl,
} from "@/lib/storefront-utils";
import { buildWhatsAppUrl, stripPhoneToTel } from "@/lib/contact";
import type { CookingService, MenuItem, PosterSettings } from "@/lib/types";

interface MenuSectionProps {
  items: MenuItem[];
  cookingServices: CookingService[];
  posterSettings?: PosterSettings;
}

const CATEGORY_TABS = [
  { id: "all", label: "الكل" },
  { id: "fish", label: "أسماك طازجة" },
  { id: "shrimp", label: "جمبري وسيفود" },
  { id: "frozen", label: "مجمدات ورنجة" },
  { id: "offers", label: "عروض وتخفيضات" },
  { id: "sides", label: "أرز وسلطات" },
] as const;

export function MenuSection({
  items,
  cookingServices,
  posterSettings,
}: MenuSectionProps) {
  const phone1 = posterSettings?.phone1 || DEFAULT_PHONE1;
  const tel1 = stripPhoneToTel(phone1);
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!document.cookie.includes(`${ADMIN_HINT_COOKIE}=1`)) return;
    fetch("/api/auth/me", { credentials: "same-origin" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.authenticated) setIsAdmin(true);
      })
      .catch(() => {});
  }, []);

  const availableItems = useMemo(
    () => items.filter((it) => it.available),
    [items]
  );

  const filteredItems = useMemo(() => {
    const q = normalizeArabic(searchQuery);
    return availableItems.filter((item) => {
      const matchesCat =
        activeCategory === "all" || item.category.includes(activeCategory);
      if (!matchesCat) return false;
      if (!q) return true;
      const text = normalizeArabic(`${item.title} ${item.desc}`);
      return text.includes(q);
    });
  }, [availableItems, activeCategory, searchQuery]);

  function handleWhatsAppOrder(item: MenuItem) {
    const unit = item.unit || "ج.م / كيلو";
    const priceText = `${item.price} ${unit}`;
    let message = "مرحباً أسماك أبو عمار 🐟،\nأود الاستفسار والطلب:\n";
    message += `• الصنف: ${item.title}\n`;
    if (priceText.trim()) {
      message += `• السعر: ${priceText}\n`;
    }
    message += "\nمن فضلك تأكيد توفر الطلب ووقت التوصيل.";
    const url = buildWhatsAppUrl(phone1, message);
    window.open(url, "_blank", "noopener,noreferrer");
  }

  return (
    <section id="menu" className="py-12 sm:py-20 bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {isAdmin && (
          <div className="mb-5 text-center">
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs sm:text-sm shadow-md transition-all"
            >
              <PenSquare className="w-4 h-4" />
              <span>
                لوحة إدارة الأصناف وتعديل الأسعار وطباعة المنيو (لوحة التحكم) ↗
              </span>
            </Link>
          </div>
        )}

        <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-10">
          <span className="text-orange-600 font-bold text-sm tracking-wider uppercase inline-block mb-1">
            قائمة أسعار المحل الرسمية
          </span>
          <h2 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight mb-2">
            منيو وأسعار أسماك أبو عمار اليوم
          </h2>
          <p className="text-slate-600 text-sm sm:text-base">
            أسعار السمك والجمبري والمأكولات البحرية اليوم بالورديان الإسكندرية · اطلب بالتليفون أو الواتساب مع توصيل سريع لغرب الإسكندرية.
          </p>

          <div className="mt-3 sm:mt-4 inline-flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-800 px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold shadow-sm">
            <Info className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              ملاحظة: الأسعار غير شاملة التسوية أو السلطات · وعلى الله التساهيل
            </span>
          </div>
        </div>

        <div className="sticky top-16 sm:top-[72px] z-30 -mx-4 px-4 sm:mx-0 sm:px-0 py-3 mb-6 sm:mb-8 bg-slate-50/98 border-y border-slate-200/80 sm:border-none sm:bg-transparent sm:static">
          <div className="relative max-w-md mx-auto">
            <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="search"
              id="frontend-menu-search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن صنف (بلطي، جمبري، بوري...)"
              className="w-full bg-white border border-slate-200 focus:border-orange-500 rounded-xl pr-10 pl-10 py-2.5 text-base sm:text-sm font-semibold text-slate-800 placeholder:text-slate-400 shadow-sm focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                id="frontend-search-clear"
                onClick={() => {
                  setSearchQuery("");
                  searchInputRef.current?.focus();
                }}
                className="flex absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 items-center justify-center"
                aria-label="مسح البحث"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-start lg:justify-center gap-2 overflow-x-auto pb-1 pt-2.5 scrollbar-none snap-x">
            {CATEGORY_TABS.map((tab) => {
              const isActive = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={(e) => {
                    setActiveCategory(tab.id);
                    e.currentTarget.scrollIntoView?.({
                      behavior: "smooth",
                      inline: "center",
                      block: "nearest",
                    });
                  }}
                  className={`filter-tab ${
                    isActive ? "active" : ""
                  } min-h-[40px] px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-bold bg-white text-slate-700 border border-slate-200/80 shadow-sm whitespace-nowrap hover:bg-slate-100 snap-start`}
                >
                  {tab.id === "all"
                    ? `الكل (${availableItems.length} صنف)`
                    : tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div
          id="menu-grid"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6"
        >
          {filteredItems.map((item) => {
            const unit = item.unit || "ج.م / كيلو";
            const isOffer = Boolean(item.oldPrice);
            return (
              <article
                key={item.id}
                className={`product-card bg-white rounded-2xl border ${
                  isOffer
                    ? "border-2 border-amber-400/80 shadow-md"
                    : "border-slate-200/90 shadow-sm"
                } hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col group`}
              >
                <div className="flex flex-row sm:flex-col items-start sm:items-stretch gap-3 sm:gap-0 p-3 pb-2.5 sm:p-0 flex-1">
                  <div className="relative w-24 h-24 sm:w-full sm:h-48 rounded-xl sm:rounded-none shrink-0 overflow-hidden bg-slate-100">
                    {item.badge && (
                      <span
                        className={`hidden sm:inline-block absolute top-3 right-3 z-10 max-w-[calc(100%-24px)] truncate ${
                          isOffer ? "bg-red-600" : "bg-emerald-600"
                        } text-white text-[11px] font-bold px-2.5 py-1 rounded-md shadow`}
                      >
                        {item.badge}
                      </span>
                    )}
                    <Image
                      src={resolveImageUrl(item.image)}
                      alt={item.title}
                      width={320}
                      height={192}
                      sizes="(max-width: 640px) 112px, (max-width: 1024px) 320px, 300px"
                      quality={72}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="flex flex-col flex-1 min-w-0 sm:p-4 sm:pb-2">
                    {item.badge && (
                      <span
                        className={`sm:hidden self-start inline-block max-w-full truncate text-[11px] font-bold px-2 py-0.5 rounded-md mb-1 ${
                          isOffer
                            ? "bg-red-50 text-red-700 border border-red-200/80"
                            : "bg-emerald-50 text-emerald-700 border border-emerald-200/80"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                    <div className="sm:flex sm:items-baseline sm:justify-between sm:gap-2 mb-1">
                      <h3 className="text-[15px] sm:text-base font-extrabold text-slate-900 product-title leading-snug">
                        {item.title}
                      </h3>
                      <div className="hidden sm:block text-left shrink-0">
                        <span className="text-base font-black text-orange-600">
                          {item.price}{" "}
                          <span className="text-[10px] text-slate-500 font-normal">
                            {unit}
                          </span>
                        </span>
                        {isOffer && (
                          <span className="text-xs text-slate-400 line-through block">
                            {item.oldPrice} ج.م
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 leading-relaxed line-clamp-2">
                      {item.desc}
                    </p>
                  </div>
                </div>

                <div className="px-3 pb-3 pt-2.5 sm:px-4 sm:pb-4 sm:pt-3 border-t border-slate-100 flex items-center justify-between gap-2 mt-auto">
                  <div className="sm:hidden flex flex-col min-w-0">
                    <div className="flex items-baseline gap-1 whitespace-nowrap">
                      <span className="text-lg font-black text-orange-600 leading-none">
                        {item.price}
                      </span>
                      <span className="text-[11px] text-slate-500 font-semibold">
                        {unit}
                      </span>
                    </div>
                    {isOffer && (
                      <span className="text-[11px] text-slate-400 line-through leading-tight mt-0.5 whitespace-nowrap">
                        {item.oldPrice} ج.م
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 sm:w-full">
                    <button
                      type="button"
                      onClick={() => handleWhatsAppOrder(item)}
                      className="whatsapp-order-btn sm:flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold min-h-[40px] sm:min-h-[42px] px-3 py-2 rounded-xl text-xs flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors shadow-sm"
                    >
                      <WhatsAppIcon className="w-4 h-4" />
                      <span className="sm:hidden">اطلب واتساب</span>
                      <span className="hidden sm:inline">اطلب عبر واتساب</span>
                    </button>
                    <a
                      href={`tel:${tel1}`}
                      className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center text-xs transition-colors shrink-0"
                      title={`اتصل للطلب: ${phone1}`}
                    >
                      <Phone className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {filteredItems.length === 0 && (
          <div
            id="menu-empty-state"
            className="text-center py-10 px-4 bg-white rounded-2xl border border-slate-200 mt-4"
          >
            <p className="text-slate-700 font-bold text-base mb-1">
              لا توجد أصناف مطابقة لبحثك
            </p>
            <p className="text-slate-500 text-xs mb-4">
              جرب البحث بكلمة أخرى أو اعرض كل الأصناف المتاحة.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setActiveCategory("all");
              }}
              className="px-5 py-2.5 min-h-[44px] rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs transition-colors"
            >
              عرض كل الأصناف
            </button>
          </div>
        )}

        <div
          id="custom-cook"
          className="mt-10 sm:mt-12 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 rounded-2xl p-4 sm:p-7 text-white border border-slate-700/80 shadow-xl"
        >
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 pb-4 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-orange-500/20 border border-orange-500/30 flex items-center justify-center text-orange-400 text-xl shrink-0">
                <Flame className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-black text-lg text-white block">
                  خدمات التسوية والطهي بالطلب
                </h3>
                <span className="text-xs text-slate-300">
                  بنجهزلك طلبك بأي طريقة تسوية تحبها وبأعلى معايير النظافة والجودة:
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-bold">
                <Bike className="w-4 h-4" />
                <span>يوجد توصيل (حسب المكان)</span>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3 pt-4 text-xs">
            {cookingServices.map((srv, idx) => (
              <div
                key={srv.id ?? idx}
                className="bg-slate-800/80 p-3 rounded-xl border border-slate-700/60 text-center"
              >
                <span className="text-slate-200 block mb-1">{srv.title}</span>
                <span className="font-black text-orange-400 text-sm">
                  {srv.price}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="font-bold text-amber-300">
                صوصات وطواجن مخصوصة (من ربع كيلو لكيلو):
              </span>
              <span>
                بترفلاي بالزبدة والليمون · وايت صوص بوش موتزاريلا سايحة · ريد صوص إسكندراني
              </span>
            </div>
            <a
              href={buildWhatsAppUrl(
                phone1,
                "مرحباً أسماك أبو عمار، أود الاستفسار عن تفاصيل وخدمات التسوية"
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-400 hover:text-emerald-300 font-bold flex items-center gap-1 transition-colors"
            >
              <span>استفسر عبر واتساب</span>
              <ArrowLeft className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
