import { Alert, Linking } from "react-native";
import type { CartItem, MenuItem } from "@/types";
import { parseNumericPrice } from "./arabic";
import { parseCookingPrice } from "./cooking";

export function isValidEgyptMobile(phone: string | null | undefined): boolean {
  const digits = String(phone || "").replace(/\D/g, "");
  return /^01[0125]\d{8}$/.test(digits) || /^201[0125]\d{8}$/.test(digits);
}

export function stripPhoneToTel(phone: string | null | undefined): string {
  const digits = String(phone || "").replace(/[^\d+]/g, "");
  if (!digits || !isValidEgyptMobile(digits)) {
    return "01061777570";
  }
  return digits;
}

export function toEgyptWhatsAppNumber(
  phone: string | null | undefined
): string {
  if (!isValidEgyptMobile(phone)) {
    return "201061777570";
  }
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.startsWith("20")) return digits;
  if (digits.startsWith("0")) return `2${digits}`;
  return `20${digits}`;
}

export function buildWhatsAppUrl(
  phone: string | null | undefined,
  message?: string
): string {
  const waNum = toEgyptWhatsAppNumber(phone);
  if (!message) return `https://wa.me/${waNum}`;
  return `https://wa.me/${waNum}?text=${encodeURIComponent(message)}`;
}

export function cleanAddressText(address: string | null | undefined): string {
  return String(address || "")
    .replace(/^📍\s*/, "")
    .trim();
}

export async function openWhatsApp(
  phone: string | null | undefined,
  message?: string
): Promise<void> {
  const url = buildWhatsAppUrl(phone, message);
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert("تعذر فتح واتساب", "تأكد من تثبيت تطبيق واتساب على جهازك.");
  }
}

export async function openPhoneCall(
  phone: string | null | undefined
): Promise<void> {
  const tel = stripPhoneToTel(phone);
  try {
    await Linking.openURL(`tel:${tel}`);
  } catch {
    Alert.alert("تعذر إجراء الاتصال", `يمكنك الاتصال بالرقم: ${tel}`);
  }
}

export function formatSingleItemWhatsAppMessage(
  item: MenuItem,
  options?: {
    orderNumber?: string;
    quantity?: number;
    cookingService?: string;
    cookingPrice?: string;
    notes?: string;
  }
): string {
  const unit = item.unit || "ج.م / كيلو";
  const qty = options?.quantity ?? 1;
  let message = "مرحباً أسماك أبو عمار 🐟،\n";
  if (options?.orderNumber) {
    message += `رقم الطلب: ${options.orderNumber}\n`;
  }
  message += "أود الاستفسار والطلب:\n";
  message += `• الصنف: ${item.title}\n`;
  message += `• الكمية: ${qty}\n`;
  message += `• السعر: ${item.price} ${unit}\n`;
  if (options?.cookingService) {
    message += `• التسوية: ${options.cookingService}${
      options.cookingPrice ? ` (${options.cookingPrice})` : ""
    }\n`;
  }
  if (options?.notes?.trim()) {
    message += `• ملاحظات: ${options.notes.trim()}\n`;
  }
  message += "\nمن فضلك تأكيد توفر الطلب ووقت التوصيل.";
  return message;
}

export function formatCartWhatsAppMessage(
  cartItems: CartItem[],
  deliveryInfo: {
    orderNumber?: string;
    mode: "delivery" | "pickup";
    name?: string;
    phone?: string;
    address?: string;
    paymentMethod?: string;
  }
): string {
  let message = deliveryInfo.orderNumber
    ? `مرحباً أسماك أبو عمار 🐟،\nطلب جديد من التطبيق (${deliveryInfo.orderNumber}):\n\n`
    : "مرحباً أسماك أبو عمار 🐟،\nطلب جديد من التطبيق:\n\n";
  let fishSubtotal = 0;
  let cookingTotal = 0;
  let hasRange = false;
  let hasUnpricedCooking = false;

  cartItems.forEach((entry, idx) => {
    const numPrice = parseNumericPrice(entry.item.price);
    const lineTotal = numPrice !== null ? numPrice * entry.quantity : null;
    if (lineTotal !== null) {
      fishSubtotal += lineTotal;
    } else {
      hasRange = true;
    }

    if (entry.cookingService) {
      const cookFee = parseCookingPrice(entry.cookingPrice);
      if (cookFee !== null) {
        cookingTotal += cookFee * entry.quantity;
      } else {
        hasUnpricedCooking = true;
      }
    }

    message += `${idx + 1}. ${entry.item.title} × ${entry.quantity} (${entry.item.price} ${entry.item.unit || "ج.م"})`;
    if (entry.cookingService) {
      message += `\n   🔥 التسوية: ${entry.cookingService}${
        entry.cookingPrice ? ` (${entry.cookingPrice})` : ""
      }`;
    }
    if (entry.notes?.trim()) {
      message += `\n   📝 ملاحظات: ${entry.notes.trim()}`;
    }
    message += "\n";
  });

  message += `\n💰 إجمالي الأسماك التقديري: ${fishSubtotal.toFixed(0)} ج.م${
    hasRange ? " (+ أصناف حسب الحجم)" : ""
  }\n`;
  if (cookingTotal > 0 || hasUnpricedCooking) {
    message += `🔥 إجمالي التسوية التقديري: ${cookingTotal.toFixed(0)} ج.م${
      hasUnpricedCooking ? " (+ تسوية متغيرة)" : ""
    }\n`;
  }
  message += `🧾 الإجمالي التقديري: ${(fishSubtotal + cookingTotal).toFixed(0)} ج.م\n`;
  message += `🚚 الاستلام: ${
    deliveryInfo.mode === "delivery" ? "توصيل للمنزل (دليفري)" : "استلام من المحل"
  }\n`;
  if (deliveryInfo.name?.trim()) {
    message += `👤 الاسم: ${deliveryInfo.name.trim()}\n`;
  }
  if (deliveryInfo.phone?.trim()) {
    message += `📞 الموبايل: ${deliveryInfo.phone.trim()}\n`;
  }
  if (deliveryInfo.mode === "delivery" && deliveryInfo.address?.trim()) {
    message += `📍 العنوان: ${deliveryInfo.address.trim()}\n`;
  }
  if (deliveryInfo.paymentMethod) {
    message += `💳 الدفع: ${deliveryInfo.paymentMethod}\n`;
  }
  message += "\nمن فضلك تأكيد الطلب وإجمالي التسوية والتوصيل.";
  return message;
}

export function formatOrderFollowUpWhatsAppMessage(
  orderNumber: string,
  summary: string
): string {
  return `مرحباً أسماك أبو عمار 🐟،\nأود المتابعة بخصوص طلب ${orderNumber}:\n${summary}\n\nمن فضلك إفادتي بحالة الطلب.`;
}
