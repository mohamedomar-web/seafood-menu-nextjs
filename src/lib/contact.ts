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
