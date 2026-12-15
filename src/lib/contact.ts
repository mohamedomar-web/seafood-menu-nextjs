export function stripPhoneToTel(phone: string | null | undefined): string {
  const digits = String(phone || "").replace(/[^\d+]/g, "");
  return digits || "01061777570";
}

export function toEgyptWhatsAppNumber(
  phone: string | null | undefined
): string {
  const digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return "201061777570";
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
