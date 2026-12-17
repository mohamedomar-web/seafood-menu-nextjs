"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Menu, Phone, Settings, X } from "lucide-react";
import { WhatsAppIcon } from "@/components/BrandIcons";
import { StoreStatusBadge } from "@/components/storefront/StoreStatusBadge";

import { buildWhatsAppUrl, stripPhoneToTel } from "@/lib/contact";
import { ADMIN_HINT_COOKIE, DEFAULT_PHONE1 } from "@/lib/storefront-utils";
import type { PosterSettings } from "@/lib/types";

export function Header({
  posterSettings,
}: {
  posterSettings?: PosterSettings;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const toggleBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!document.cookie.includes(`${ADMIN_HINT_COOKIE}=1`)) return;
    fetch("/api/auth/me", { credentials: "same-origin" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.authenticated) setIsAdmin(true);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        mobileOpen &&
        menuRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        toggleBtnRef.current &&
        !toggleBtnRef.current.contains(e.target as Node)
      ) {
        setMobileOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && mobileOpen) {
        setMobileOpen(false);
        toggleBtnRef.current?.focus();
      }
    }

    document.addEventListener("click", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("click", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen]);

  const phone1 = posterSettings?.phone1 || DEFAULT_PHONE1;
  const tel1 = stripPhoneToTel(phone1);
  const waUrl = buildWhatsAppUrl(
    phone1,
    "مرحباً أسماك أبو عمار، أود الاستفسار والطلب الآن"
  );

  return (
    <header className="sticky top-0 z-50 bg-slate-900/98 sm:bg-slate-900/95 sm:backdrop-blur-md border-b border-slate-800 text-white transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-[72px] sm:h-20">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2.5 sm:gap-3 group">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full overflow-hidden flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-lg shadow-black/40 ring-2 ring-amber-400/50">
                <Image
                  src="/images/abu-ammar-logo.webp"
                  alt="أسماك أبو عمار"
                  width={64}
                  height={64}
                  sizes="(max-width: 640px) 56px, 64px"
                  loading="eager"
                  fetchPriority="high"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="flex flex-col">
                <span className="text-sm sm:text-xl font-black tracking-tight text-white group-hover:text-orange-400 transition-colors leading-none whitespace-nowrap">
                  أسماك أبو عمار
                </span>
                <span className="text-[10px] text-amber-400/90 font-medium mt-0.5 hidden sm:block">
                  أفضل اختيار · أسماك طازجة
                </span>
              </div>
            </Link>
          </div>

          <nav className="hidden md:flex items-center gap-5 lg:gap-7 text-sm font-semibold text-slate-300">
            <a
              href="#hero"
              className="text-white font-bold hover:text-orange-400 transition-colors py-1"
            >
              الرئيسية
            </a>
            <a
              href="#menu"
              className="hover:text-orange-400 transition-colors py-1"
            >
              المنيو والأسعار
            </a>
            <a
              href="#offers"
              className="hover:text-orange-400 transition-colors py-1"
            >
              العروض
            </a>
            <a
              href="#location"
              className="hover:text-orange-400 transition-colors py-1"
            >
              موقعنا
            </a>
            <a
              href="#faq"
              className="hover:text-orange-400 transition-colors py-1"
            >
              الأسئلة الشائعة
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden xl:inline-flex">
              <StoreStatusBadge compact />
            </div>
            <a
              href={`tel:${tel1}`}
              className="hidden lg:flex items-center gap-1.5 text-xs text-slate-300 hover:text-white transition-colors py-1.5 px-3 rounded-lg hover:bg-slate-800"
            >
              <Phone className="w-3.5 h-3.5 text-orange-400" />
              <bdi dir="ltr" className="font-mono text-orange-400 font-bold phone-num">
                {phone1}
              </bdi>
            </a>

            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-3 py-2 sm:px-4 sm:py-2 rounded-xl shadow-md transition-all active:scale-95 group whitespace-nowrap shrink-0"
            >
              <WhatsAppIcon className="w-4 h-4 group-hover:scale-110 transition-transform" />
              <span className="sm:hidden">واتساب</span>
              <span className="hidden sm:inline">طلب واتساب</span>
            </a>

            <button
              ref={toggleBtnRef}
              id="mobile-menu-toggle"
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setMobileOpen((prev) => !prev);
              }}
              className="md:hidden w-11 h-11 flex items-center justify-center rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 focus:outline-none transition-colors"
              aria-label="القائمة"
              aria-expanded={mobileOpen}
              aria-controls="mobile-menu"
            >
              {mobileOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div
            ref={menuRef}
            id="mobile-menu"
            className="md:hidden pb-4 pt-2 border-t border-slate-800 text-sm font-semibold space-y-1"
          >
          <a
            href="#hero"
            onClick={() => setMobileOpen(false)}
            className="flex items-center py-3 px-3.5 min-h-[44px] rounded-xl bg-slate-800 text-white"
          >
            الرئيسية
          </a>
          <a
            href="#menu"
            onClick={() => setMobileOpen(false)}
            className="flex items-center py-3 px-3.5 min-h-[44px] rounded-xl text-slate-200 hover:bg-slate-800 hover:text-white"
          >
            المنيو والأسعار
          </a>
          <a
            href="#custom-cook"
            onClick={() => setMobileOpen(false)}
            className="flex items-center py-3 px-3.5 min-h-[44px] rounded-xl text-slate-200 hover:bg-slate-800 hover:text-white"
          >
            خدمات التسوية والطهي
          </a>
          <a
            href="#offers"
            onClick={() => setMobileOpen(false)}
            className="flex items-center py-3 px-3.5 min-h-[44px] rounded-xl text-slate-200 hover:bg-slate-800 hover:text-white"
          >
            العروض والصواني
          </a>
          <a
            href="#location"
            onClick={() => setMobileOpen(false)}
            className="flex items-center py-3 px-3.5 min-h-[44px] rounded-xl text-slate-200 hover:bg-slate-800 hover:text-white"
          >
            موقعنا على الخريطة
          </a>
          <a
            href="#faq"
            onClick={() => setMobileOpen(false)}
            className="flex items-center py-3 px-3.5 min-h-[44px] rounded-xl text-slate-200 hover:bg-slate-800 hover:text-white"
          >
            الأسئلة الشائعة
          </a>
          <a
            href="#footer"
            onClick={() => setMobileOpen(false)}
            className="flex items-center py-3 px-3.5 min-h-[44px] rounded-xl text-slate-200 hover:bg-slate-800 hover:text-white"
          >
            تواصل معنا
          </a>

          {isAdmin && (
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 py-3 px-3.5 min-h-[44px] rounded-xl bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30"
            >
              <Settings className="w-4 h-4" />
              <span>لوحة إدارة المنيو والأسعار</span>
            </Link>
          )}

          <div className="pt-2.5 mt-1 border-t border-slate-800 grid grid-cols-2 gap-2">
            <a
              href={`tel:${tel1}`}
              className="flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-orange-400 font-bold min-h-[44px] px-3 rounded-xl text-xs border border-slate-700 transition-colors"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>اتصال مباشر</span>
            </a>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold min-h-[44px] px-3 rounded-xl text-xs transition-colors"
            >
              <WhatsAppIcon className="w-4 h-4" />
              <span>طلب واتساب</span>
            </a>
          </div>
          </div>
        )}
      </div>
    </header>
  );
}
