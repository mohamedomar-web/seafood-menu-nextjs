"use client";

import React, { useEffect, useState } from "react";
import { Bot, CheckCircle2, Globe, Send, Trash2, Wifi } from "lucide-react";
import type { PosterTheme, TelegramTokenSource } from "@/lib/types";

export function TelegramSettingsCard() {
  const [hasToken, setHasToken] = useState(false);
  const [tokenSource, setTokenSource] = useState<TelegramTokenSource>("none");
  const [botTokenInput, setBotTokenInput] = useState("");
  const [chatIdsInput, setChatIdsInput] = useState("");
  const [defaultTheme, setDefaultTheme] = useState<PosterTheme>("ocean");
  const [webhookUrl, setWebhookUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{
    msg: string;
    type: "success" | "error";
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/telegram")
      .then((r) => r.json())
      .then((data) => {
        if (!active || !data?.success || !data.config) return;
        setHasToken(Boolean(data.config.hasToken));
        setTokenSource(data.config.tokenSource || "none");
        setChatIdsInput((data.config.allowedChatIds || []).join(", "));
        setDefaultTheme(
          data.config.defaultPosterTheme === "solid" ? "solid" : "ocean"
        );
        if (data.config.suggestedWebhookUrl) {
          setWebhookUrl(data.config.suggestedWebhookUrl);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  async function callTelegramAdmin(
    payload: Record<string, unknown>,
    method: "POST" | "DELETE" = "POST"
  ) {
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch("/api/admin/telegram", {
        method,
        headers:
          method === "POST" ? { "Content-Type": "application/json" } : undefined,
        body: method === "POST" ? JSON.stringify(payload) : undefined,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        setStatus({
          msg: data?.message || "حدث خطأ أثناء تنفيذ العملية.",
          type: "error",
        });
        return;
      }
      if (data.config) {
        setHasToken(Boolean(data.config.hasToken));
        setTokenSource(data.config.tokenSource || "none");
      }
      if (method === "DELETE") {
        setHasToken(false);
        setTokenSource("none");
      }
      setBotTokenInput("");
      setStatus({ msg: data.message, type: "success" });
    } catch {
      setStatus({ msg: "تعذر الاتصال بالسيرفر.", type: "error" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-black text-slate-900">
              بوت تليجرام لإدارة المنيو عن بُعد
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              ابعت صورة مكتوبة بخط اليد أو رسالة نصية لتعديل الأسعار واطلب /menu لصورة المنيو المحدثة
            </p>
          </div>
        </div>
        {hasToken && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>
              {tokenSource === "env" ? "مربوط عبر ENV" : "مربوط ومحفوظ"}
            </span>
          </span>
        )}
      </div>

      <div className="p-4 sm:p-5 space-y-4 text-xs">
        {status && (
          <div
            className={`p-3 rounded-xl font-bold border ${
              status.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-red-50 border-red-200 text-red-800"
            }`}
          >
            {status.msg}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              توكن البوت (Bot Token من @BotFather):
            </label>
            <input
              type="password"
              dir="ltr"
              value={botTokenInput}
              onChange={(e) => setBotTokenInput(e.target.value)}
              placeholder={
                hasToken
                  ? "•••••••••••• (محفوظ — اكتب للتغيير)"
                  : "123456789:AAH..."
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              أرقام الشات المصرح لها (Chat IDs — مفصولة بفاصلة):
            </label>
            <input
              type="text"
              dir="ltr"
              value={chatIdsInput}
              onChange={(e) => setChatIdsInput(e.target.value)}
              placeholder="مثال: 123456789, 987654321"
              className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              شكل بوستر /menu الافتراضي:
            </label>
            <select
              value={defaultTheme}
              onChange={(e) =>
                setDefaultTheme(
                  e.target.value === "solid" ? "solid" : "ocean"
                )
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-xl font-bold bg-white focus:border-sky-500 focus:outline-none"
            >
              <option value="ocean">🌊 خلفية بحرية</option>
              <option value="solid">🎨 كحلي فخم هادئ</option>
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              رابط Webhook للإنتاج (HTTPS فقط):
            </label>
            <input
              type="url"
              dir="ltr"
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              placeholder="https://your-domain.com/api/telegram/webhook"
              className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono focus:border-sky-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              callTelegramAdmin({
                action: "save",
                botToken: botTokenInput,
                allowedChatIds: chatIdsInput,
                defaultPosterTheme: defaultTheme,
              })
            }
            className="bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-bold px-4 py-2 rounded-xl cursor-pointer"
          >
            💾 حفظ إعدادات البوت
          </button>

          <button
            type="button"
            disabled={busy || !hasToken}
            onClick={() => callTelegramAdmin({ action: "test" })}
            className="bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-bold px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Wifi className="w-3.5 h-3.5" />
            <span>اختبار الاتصال وتسجيل الأوامر</span>
          </button>

          <button
            type="button"
            disabled={busy || !hasToken}
            onClick={() =>
              callTelegramAdmin({ action: "setWebhook", webhookUrl })
            }
            className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>تفعيل Webhook</span>
          </button>

          <button
            type="button"
            disabled={busy || !hasToken}
            onClick={() => callTelegramAdmin({ action: "sendTestMenu" })}
            className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>إرسال صورة المنيو الآن</span>
          </button>

          {tokenSource === "db" && (
            <button
              type="button"
              disabled={busy}
              onClick={() => callTelegramAdmin({}, "DELETE")}
              className="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold px-3 py-2 rounded-xl inline-flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>حذف التوكن</span>
            </button>
          )}
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1.5 text-slate-600 leading-relaxed">
          <p className="font-black text-slate-800">
            خطوات التشغيل السريع على جهازك (Local):
          </p>
          <p>
            1. أنشئ بوت من <span dir="ltr" className="font-mono font-bold">@BotFather</span> وانسخ التوكن في الخانة بالأعلى ثم اضغط حفظ.
          </p>
          <p>
            2. شغّل البوت محلياً بالأمر:{" "}
            <code dir="ltr" className="bg-white border border-slate-300 px-1.5 py-0.5 rounded font-mono text-slate-900">
              npm run bot
            </code>
          </p>
          <p>
            3. ابعت للبوت <span dir="ltr" className="font-mono font-bold">/myid</span> هيرد برقمك، ضيفه في خانة Chat IDs واحفظ. بعدها تقدر تبعتله صور بخط اليد أو رسائل مثل «البلطي بقى 100» أو «/menu».
          </p>
        </div>
      </div>
    </div>
  );
}
