import React from "react";
import {
  ChevronDown,
  Clock,
  Flame,
  HelpCircle,
  MapPin,
  Phone,
  Wallet,
} from "lucide-react";
import { WhatsAppIcon } from "@/components/BrandIcons";
import { buildWhatsAppUrl, stripPhoneToTel } from "@/lib/contact";
import { DEFAULT_POSTER_SETTINGS } from "@/lib/defaults";
import type { PosterSettings } from "@/lib/types";

export function FaqSection({
  posterSettings = DEFAULT_POSTER_SETTINGS,
}: {
  posterSettings?: PosterSettings;
}) {
  const phone1 = posterSettings.phone1 || DEFAULT_POSTER_SETTINGS.phone1;
  const phone2 = posterSettings.phone2 || DEFAULT_POSTER_SETTINGS.phone2;
  const tel1 = stripPhoneToTel(phone1);
  const tel2 = stripPhoneToTel(phone2);
  return (
    <section
      id="faq"
      className="cv-auto py-12 sm:py-20 bg-slate-900 text-white border-t border-slate-800"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400 text-xs font-bold mb-3">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>إجابات سريعة · دليل الاستفسارات</span>
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight mb-3">
            الأسئلة الأكثر شيوعاً عن أسماك أبو عمار
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            كل ما تريد معرفته عن المنيو، مواعيد العمل، خدمات الطهي والتسوية، وطرق التوصيل والدفع بالورديان والإسكندرية.
          </p>
        </div>

        <div className="space-y-4">
          <details className="group bg-slate-800/80 rounded-2xl border border-slate-700/80 overflow-hidden transition-all duration-300 open:bg-slate-800 open:border-orange-500/40 open:shadow-lg">
            <summary className="flex items-center justify-between p-5 cursor-pointer list-none select-none text-right font-bold text-sm sm:text-base text-white group-hover:text-orange-400 transition-colors">
              <span className="flex items-center gap-3">
                <MapPin className="w-4 h-4 text-orange-400 shrink-0" />
                <span>أين يقع محل أسماك أبو عمار في الإسكندرية؟</span>
              </span>
              <ChevronDown className="w-4 h-4 text-slate-400 transition-transform duration-300 group-open:rotate-180 group-open:text-orange-400 shrink-0 mr-2" />
            </summary>
            <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-slate-300 leading-relaxed border-t border-slate-700/40">
              <p className="mb-2">
                يقع محل أسماك أبو عمار في <strong>الورديان، الإسكندرية</strong>: شارع عبد الكريم، متفرع من شارع القفال، بجوار فرن السعادة وخلف بيتزا مكاني.
              </p>
              <p>
                يمكنكم الوصول إلينا مباشرة بالسيارة أو سيراً على الأقدام عبر{" "}
                <a
                  href="https://maps.app.goo.gl/egyiJYxzKgPN2BZZ6"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-orange-400 hover:underline font-bold inline-flex items-center gap-1"
                >
                  خرائط Google ↗
                </a>
              </p>
            </div>
          </details>

          <details className="group bg-slate-800/80 rounded-2xl border border-slate-700/80 overflow-hidden transition-all duration-300 open:bg-slate-800 open:border-orange-500/40 open:shadow-lg">
            <summary className="flex items-center justify-between p-5 cursor-pointer list-none select-none text-right font-bold text-sm sm:text-base text-white group-hover:text-orange-400 transition-colors">
              <span className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-orange-400 shrink-0" />
                <span>ما هي أرقام طلب الدليفري والتوصيل لأسماك أبو عمار؟</span>
              </span>
              <ChevronDown className="w-4 h-4 text-slate-400 transition-transform duration-300 group-open:rotate-180 group-open:text-orange-400 shrink-0 mr-2" />
            </summary>
            <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-slate-300 leading-relaxed border-t border-slate-700/40 space-y-2">
              <p>
                يمكنكم التواصل والطلب مباشرة عبر الهاتف أو الواتساب على الأرقام الرسمية:
              </p>
              <ul className="space-y-1 mr-4 list-disc text-slate-300 font-medium">
                <li>
                  فودافون كاش / اتصال:{" "}
                  <a
                    href={`tel:${tel1}`}
                    className="text-orange-400 font-bold font-mono"
                  >
                    <bdi dir="ltr">{phone1}</bdi>
                  </a>
                </li>
                <li>
                  أورانج كاش / اتصال:{" "}
                  <a
                    href={`tel:${tel2}`}
                    className="text-orange-400 font-bold font-mono"
                  >
                    <bdi dir="ltr">{phone2}</bdi>
                  </a>
                </li>
              </ul>
              <p className="text-xs text-amber-300/90 pt-1">
                • التوصيل متاح لمختلف مناطق الإسكندرية (حساب خدمة التوصيل حسب المكان).
              </p>
            </div>
          </details>

          <details className="group bg-slate-800/80 rounded-2xl border border-slate-700/80 overflow-hidden transition-all duration-300 open:bg-slate-800 open:border-orange-500/40 open:shadow-lg">
            <summary className="flex items-center justify-between p-5 cursor-pointer list-none select-none text-right font-bold text-sm sm:text-base text-white group-hover:text-orange-400 transition-colors">
              <span className="flex items-center gap-3">
                <Clock className="w-4 h-4 text-orange-400 shrink-0" />
                <span>ما هي مواعيد العمل واستقبال طلبات الأسماك؟</span>
              </span>
              <ChevronDown className="w-4 h-4 text-slate-400 transition-transform duration-300 group-open:rotate-180 group-open:text-orange-400 shrink-0 mr-2" />
            </summary>
            <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-slate-300 leading-relaxed border-t border-slate-700/40">
              <p>
                المحل يستقبل طلباتكم <strong>يومياً طوال أيام الأسبوع</strong> من الساعة{" "}
                <strong className="text-white">10:00 صباحاً</strong> وحتى{" "}
                <strong className="text-white">6:00 مساءً</strong> لشراء الأسماك الطازجة، تجهيز خدمات التسوية والطهي، واستلام طلبات الدليفري.
              </p>
            </div>
          </details>

          <details className="group bg-slate-800/80 rounded-2xl border border-slate-700/80 overflow-hidden transition-all duration-300 open:bg-slate-800 open:border-orange-500/40 open:shadow-lg">
            <summary className="flex items-center justify-between p-5 cursor-pointer list-none select-none text-right font-bold text-sm sm:text-base text-white group-hover:text-orange-400 transition-colors">
              <span className="flex items-center gap-3">
                <Flame className="w-4 h-4 text-orange-400 shrink-0" />
                <span>ما هي خدمات وطرق تسوية وطهي الأسماك المتاحة؟</span>
              </span>
              <ChevronDown className="w-4 h-4 text-slate-400 transition-transform duration-300 group-open:rotate-180 group-open:text-orange-400 shrink-0 mr-2" />
            </summary>
            <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-slate-300 leading-relaxed border-t border-slate-700/40">
              <p className="mb-2">
                نوفر خدمات تسوية وطهي كاملة حسب رغبة العميل:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-300 pt-1">
                <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-700/50">
                  <strong className="text-orange-400 block mb-0.5">
                    مشويات ومقليات:
                  </strong>
                  <span>قلي، سنجاري إسكندراني، شوي فحم، شوي بالردة وحشو بالخلطة.</span>
                </div>
                <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-700/50">
                  <strong className="text-orange-400 block mb-0.5">
                    صواني وطواجن:
                  </strong>
                  <span>صواني صلصة مسبكة، صواني بطاطس بالسمك، طواجن سبيط وكاليماري.</span>
                </div>
                <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-700/50 sm:col-span-2">
                  <strong className="text-orange-400 block mb-0.5">
                    تسوية الجمبري والكابوريا:
                  </strong>
                  <span>
                    تسوية جمبري بجميع أنواعه وكابوريا بخلطات مميزة (بترفلاي، وايت صوص موتزاريلا، ريد صوص).
                  </span>
                </div>
              </div>
            </div>
          </details>

          <details className="group bg-slate-800/80 rounded-2xl border border-slate-700/80 overflow-hidden transition-all duration-300 open:bg-slate-800 open:border-orange-500/40 open:shadow-lg">
            <summary className="flex items-center justify-between p-5 cursor-pointer list-none select-none text-right font-bold text-sm sm:text-base text-white group-hover:text-orange-400 transition-colors">
              <span className="flex items-center gap-3">
                <Wallet className="w-4 h-4 text-orange-400 shrink-0" />
                <span>ما هي طرق الدفع المتاحة لدى أسماك أبو عمار؟</span>
              </span>
              <ChevronDown className="w-4 h-4 text-slate-400 transition-transform duration-300 group-open:rotate-180 group-open:text-orange-400 shrink-0 mr-2" />
            </summary>
            <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-slate-300 leading-relaxed border-t border-slate-700/40">
              <p className="mb-2">
                لتسهيل المعاملات على عملائنا الكرام نوفر خيارات دفع متعددة:
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <span className="px-3 py-1.5 rounded-xl bg-slate-900/80 border border-slate-700 text-slate-200 text-xs font-semibold">
                  💵 دفع نقدي (كاش) عند الاستلام
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-red-950/60 border border-red-800/60 text-red-300 text-xs font-semibold">
                  📱 فودافون كاش: <bdi dir="ltr">{phone1}</bdi>
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-amber-950/60 border border-amber-800/60 text-amber-300 text-xs font-semibold">
                  📱 أورانج كاش: <bdi dir="ltr">{phone2}</bdi>
                </span>
              </div>
            </div>
          </details>

          <details className="group bg-slate-800/80 rounded-2xl border border-slate-700/80 overflow-hidden transition-all duration-300 open:bg-slate-800 open:border-orange-500/40 open:shadow-lg">
            <summary className="flex items-center justify-between p-5 cursor-pointer list-none select-none text-right font-bold text-sm sm:text-base text-white group-hover:text-orange-400 transition-colors">
              <span className="flex items-center gap-3">
                <MapPin className="w-4 h-4 text-orange-400 shrink-0" />
                <span>ما هي المناطق القريبة التي يخدمها ويوصل إليها محل أسماك أبو عمار؟</span>
              </span>
              <ChevronDown className="w-4 h-4 text-slate-400 transition-transform duration-300 group-open:rotate-180 group-open:text-orange-400 shrink-0 mr-2" />
            </summary>
            <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-slate-300 leading-relaxed border-t border-slate-700/40">
              <p>
                يقع محل ومطعم أسماك أبو عمار في قلب <strong>الورديان</strong> ليخدم الباحثين عن أقرب محل سمك أو مطعم أسماك قريب في <strong>غرب الإسكندرية</strong>، بما في ذلك الورديان، القباري، مينا البصل، المكس، كرموز، الدخيلة، العجمي، ومحطة الرمل، مع خدمة توصيل سريعة لجميع مناطق الإسكندرية حسب المكان.
              </p>
            </div>
          </details>

          <details className="group bg-slate-800/80 rounded-2xl border border-slate-700/80 overflow-hidden transition-all duration-300 open:bg-slate-800 open:border-orange-500/40 open:shadow-lg">
            <summary className="flex items-center justify-between p-5 cursor-pointer list-none select-none text-right font-bold text-sm sm:text-base text-white group-hover:text-orange-400 transition-colors">
              <span className="flex items-center gap-3">
                <HelpCircle className="w-4 h-4 text-orange-400 shrink-0" />
                <span>هل أسعار السمك والجمبري في منيو أسماك أبو عمار محدثة يومياً؟</span>
              </span>
              <ChevronDown className="w-4 h-4 text-slate-400 transition-transform duration-300 group-open:rotate-180 group-open:text-orange-400 shrink-0 mr-2" />
            </summary>
            <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-slate-300 leading-relaxed border-t border-slate-700/40">
              <p>
                نعم، يتم تحديث <strong>منيو وأسعار أسماك أبو عمار يومياً</strong> على الموقع حسب صيد اليوم وسعر السوق في الورديان والإسكندرية، وتشمل أسعار البلطي والبوري والدنيس والجمبري والسبيط وطرق التسوية المختلفة، ويمكنك الطلب مباشرة عبر واتساب أو الهاتف.
              </p>
            </div>
          </details>
        </div>

        <div className="mt-10 p-6 rounded-2xl bg-gradient-to-r from-slate-800 via-slate-900 to-slate-800 border border-slate-700 text-center sm:flex sm:items-center sm:justify-between gap-4">
          <div className="text-right mb-4 sm:mb-0">
            <p className="text-base font-bold text-white mb-1">
              عندك سؤال تاني أو استفسار عن صنف معين؟
            </p>
            <p className="text-xs text-slate-400">
              فريق أسماك أبو عمار جاهز للرد على كل استفساراتك وطلباتك فوراً.
            </p>
          </div>
          <a
            href={buildWhatsAppUrl(
              phone1,
              "مرحباً أسماك أبو عمار، عندي استفسار بخصوص الأسماك المتاحة اليوم"
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm shadow-lg shadow-emerald-600/30 transition-all shrink-0"
          >
            <WhatsAppIcon className="w-4 h-4" />
            <span>تواصل معنا عبر واتساب</span>
          </a>
        </div>
      </div>
    </section>
  );
}
