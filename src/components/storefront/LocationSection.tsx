import React from "react";
import {
  Bike,
  Clock,
  ExternalLink,
  MapPin,
  Navigation,
  Phone,
} from "lucide-react";
import { GoogleIcon } from "@/components/BrandIcons";
import { cleanAddressText, stripPhoneToTel } from "@/lib/contact";
import { DEFAULT_POSTER_SETTINGS } from "@/lib/defaults";
import type { PosterSettings } from "@/lib/types";

export function LocationSection({
  posterSettings = DEFAULT_POSTER_SETTINGS,
}: {
  posterSettings?: PosterSettings;
}) {
  const phone1 = posterSettings.phone1 || DEFAULT_POSTER_SETTINGS.phone1;
  const tel1 = stripPhoneToTel(phone1);
  const addressText = cleanAddressText(
    posterSettings.address || DEFAULT_POSTER_SETTINGS.address
  );
  return (
    <section
      id="location"
      className="cv-auto py-12 sm:py-16 bg-slate-100 border-t border-slate-200"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-3xl p-4 sm:p-8 lg:p-10 border border-slate-200 shadow-xl overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
            <div className="lg:col-span-5 space-y-5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-50 border border-orange-200 text-orange-700 text-xs font-bold">
                <MapPin className="w-3.5 h-3.5" />
                <span>تشرفنا بزيارتكم في المحل</span>
              </div>

              <div>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  موقع أسماك أبو عمار
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1 font-medium">
                  الورديان — غرب الإسكندرية · أقرب محل ومطعم سمك طازج
                </p>
              </div>

              <div className="space-y-3.5 text-xs sm:text-sm text-slate-600">
                <div className="flex items-start gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200/70">
                  <div className="w-8 h-8 rounded-xl bg-orange-500/10 text-orange-600 flex items-center justify-center shrink-0 mt-0.5">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <strong className="text-slate-900 block font-bold text-sm">
                      العنوان بالتفصيل:
                    </strong>
                    <p className="leading-relaxed text-slate-600 mt-0.5">
                      {addressText}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200/70">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <strong className="text-slate-900 block font-bold text-sm">
                      مواعيد العمل واستقبال الطلبات:
                    </strong>
                    <p className="leading-relaxed text-slate-600 mt-0.5">
                      يومياً من الساعة{" "}
                      <span className="font-bold text-emerald-600">
                        10:00 صباحاً
                      </span>{" "}
                      إلى{" "}
                      <span className="font-bold text-emerald-600">
                        6:00 مساءً
                      </span>
                      .
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200/70">
                  <div className="w-8 h-8 rounded-xl bg-sky-500/10 text-sky-600 flex items-center justify-center shrink-0 mt-0.5">
                    <Bike className="w-4 h-4" />
                  </div>
                  <div>
                    <strong className="text-slate-900 block font-bold text-sm">
                      خدمة الدليفري والتوصيل:
                    </strong>
                    <p className="leading-relaxed text-slate-600 mt-0.5">
                      توصيل سريع للورديان والمناطق القريبة (القباري، مينا البصل، المكس، كرموز، الدخيلة، العجمي) ولجميع مناطق الإسكندرية (حساب التوصيل حسب المكان).
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3 pt-2">
                <a
                  href="https://maps.app.goo.gl/egyiJYxzKgPN2BZZ6"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-orange-600 hover:bg-orange-500 text-white font-bold px-5 py-3 min-h-[46px] rounded-xl shadow-lg shadow-orange-600/25 flex items-center justify-center gap-2 text-xs sm:text-sm transition-all transform hover:-translate-y-0.5"
                >
                  <Navigation className="w-4 h-4" />
                  <span>فتح الموقع على خرائط Google</span>
                </a>
                <a
                  href={`tel:${tel1}`}
                  className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-4 py-3 min-h-[46px] rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <Phone className="w-4 h-4 text-orange-400" />
                  <span>
                    اتصل:{" "}
                    <bdi dir="ltr" className="font-mono phone-num">
                      {phone1}
                    </bdi>
                  </span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="relative w-full h-[300px] min-h-[300px] sm:h-[380px] lg:h-full lg:min-h-[440px] rounded-2xl overflow-hidden border border-slate-200 shadow-md group bg-slate-200">
                <iframe
                  src="https://maps.google.com/maps?q=31.1647759,29.8717646&hl=ar&z=17&output=embed"
                  className="absolute inset-0 w-full h-full border-0 block"
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title="موقع أسماك أبو عمار على خرائط جوجل"
                />

                <div className="absolute bottom-4 right-4 z-10">
                  <a
                    href="https://maps.app.goo.gl/egyiJYxzKgPN2BZZ6"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-white/95 hover:bg-white text-slate-900 text-xs font-bold px-3.5 py-2 rounded-xl shadow-lg border border-slate-200 flex items-center gap-2 transition-transform hover:scale-105"
                  >
                    <GoogleIcon className="w-3.5 h-3.5 text-blue-600" />
                    <span>الاتجاهات على خرائط Google</span>
                    <ExternalLink className="w-3 h-3 text-slate-400" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
