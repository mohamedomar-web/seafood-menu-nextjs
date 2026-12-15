import React from "react";
import { Bike, Fish, Flame } from "lucide-react";

export function WhyUsSection() {
  return (
    <section
      id="why-us"
      className="cv-auto py-12 sm:py-20 bg-white border-t border-slate-200"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-xl mx-auto mb-8 sm:mb-14">
          <span className="text-orange-600 font-bold text-xs tracking-wider uppercase block mb-1">
            لماذا نحن أفضل اختيار؟
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
            ليه تطلب من أسماك أبو عمار؟
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col items-center text-center group hover:bg-slate-100/80 transition-colors">
            <div className="w-14 h-14 rounded-2xl bg-sky-500/10 border border-sky-500/20 text-sky-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <Fish className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">
              صيد طازج وأسماك بلدي
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
              بنوفر لك يومياً أحسن سمك بلدي (بلطي سمين، بوري بطارخ بالضمان، دنيس وقار وقاروص) صيد طازة أول بأول.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col items-center text-center group hover:bg-slate-100/80 transition-colors">
            <div className="w-14 h-14 rounded-2xl bg-orange-500/10 border border-orange-500/20 text-orange-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <Flame className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">
              تسوية متقنة وتتبيلة مميزة
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
              تسوية على الفحم، شوي بالردة والحشو، صواني وطواجن وصوصات بترفلاي ووايت صوص موتزاريلا بأعلى جودة.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col items-center text-center group hover:bg-slate-100/80 transition-colors">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <Bike className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">
              توصيل سريع ودفع كاش
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
              الطلب عبر التليفون والواتساب، متوفر خدمة توصيل سريعة حسب المكان، وتسهيلات الدفع عبر فودافون كاش وأورانج كاش.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
