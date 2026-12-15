import Link from "next/link";
import Image from "next/image";
import { Compass, Home, Phone } from "lucide-react";
import { WhatsAppIcon } from "@/components/BrandIcons";
import { Header } from "@/components/storefront/Header";
import { Footer } from "@/components/storefront/Footer";

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="min-h-[75vh] flex items-center justify-center bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white py-16 px-4 relative overflow-hidden">
        <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-orange-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/4 left-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-2xl mx-auto text-center relative z-10 space-y-8">
          <div className="relative inline-flex items-center justify-center">
            <span className="text-8xl sm:text-9xl lg:text-[170px] font-black text-slate-800/80 tracking-tighter select-none font-mono">
              404
            </span>

            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-3xl bg-slate-900/90 border-2 border-orange-500/50 shadow-2xl shadow-orange-500/20 p-4 flex items-center justify-center backdrop-blur-md transform hover:rotate-6 transition-transform duration-300">
                <Image
                  src="/images/abu-ammar-logo.webp"
                  alt="أسماك أبو عمار"
                  width={128}
                  height={128}
                  className="w-full h-full object-contain filter drop-shadow"
                />
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-orange-500/15 border border-orange-500/30 text-orange-400 text-xs sm:text-sm font-bold">
              <Compass
                className="w-4 h-4 text-amber-400 animate-spin"
                style={{ animationDuration: "8s" }}
              />
              <span>عفواً.. هذه الصفحة تائهة في أعماق البحر!</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
              الصفحة التي تبحث عنها غير موجودة
            </h1>

            <p className="text-xs sm:text-base text-slate-300 max-w-lg mx-auto leading-relaxed">
              يبدو أن الرابط الذي اتبعته غير صحيح أو تم نقل الصفحة.. لكن لا تقلق، ألذ وأطزج صيد سمك ومأكولات بحرية في الإسكندرية بانتظارك في المنيو!
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/"
              className="px-6 py-3.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-sm sm:text-base shadow-lg shadow-orange-600/30 flex items-center gap-2 transition-all transform hover:-translate-y-0.5 active:scale-95"
            >
              <Home className="w-4 h-4" />
              <span>العودة للرئيسية والمنيو</span>
            </Link>

            <a
              href={`https://wa.me/201061777570?text=${encodeURIComponent(
                "مرحباً أسماك أبو عمار، أود الاستفسار والطلب"
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm sm:text-base shadow-lg shadow-emerald-600/20 flex items-center gap-2 transition-all transform hover:-translate-y-0.5 active:scale-95"
            >
              <WhatsAppIcon className="w-5 h-5" />
              <span>طلب واتساب مباشر</span>
            </a>

            <a
              href="tel:01061777570"
              className="px-5 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white font-bold text-sm sm:text-base border border-slate-700 flex items-center gap-2 transition-colors"
            >
              <Phone className="w-4 h-4 text-orange-400" />
              <bdi dir="ltr" className="font-mono phone-num">
                0106 177 7570
              </bdi>
            </a>
          </div>

          <div className="pt-6 border-t border-slate-800/80 max-w-lg mx-auto">
            <span className="text-xs font-semibold text-slate-400 block mb-3">
              أو تصفح أقسام الموقع السريعة:
            </span>
            <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-bold text-slate-300">
              <Link
                href="/#menu"
                className="px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 hover:text-orange-400 transition-colors border border-slate-700/60"
              >
                🐟 قائمة الأسعار والمنيو
              </Link>
              <Link
                href="/#custom-cook"
                className="px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 hover:text-orange-400 transition-colors border border-slate-700/60"
              >
                🔥 خدمات التسوية والطهي
              </Link>
              <Link
                href="/#offers"
                className="px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 hover:text-orange-400 transition-colors border border-slate-700/60"
              >
                ⭐ عروض اليوم والصواني
              </Link>
              <Link
                href="/#location"
                className="px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 hover:text-orange-400 transition-colors border border-slate-700/60"
              >
                📍 عنوان المحل بالورديان
              </Link>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
