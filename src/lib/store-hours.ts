export interface CairoStoreStatus {
  isOpen: boolean;
  label: string;
  shortLabel: string;
}

const OPEN_STATUS: CairoStoreStatus = {
  isOpen: true,
  label: "مفتوح الآن · يغلق 6:00 م",
  shortLabel: "مفتوح الآن",
};

const CLOSED_STATUS: CairoStoreStatus = {
  isOpen: false,
  label: "مغلق الآن · يفتح 10:00 ص (احجز واتساب)",
  shortLabel: "مغلق · حجز مسبق",
};

export function getCairoStoreStatus(now: Date = new Date()): CairoStoreStatus {
  let hour = now.getHours();
  try {
    const formatted = new Intl.DateTimeFormat("en-US", {
      timeZone: "Africa/Cairo",
      hour: "numeric",
      hour12: false,
    }).format(now);
    const parsed = parseInt(formatted, 10);
    if (Number.isFinite(parsed)) {
      hour = parsed === 24 ? 0 : parsed;
    }
  } catch {
    // Fallback to local hour
  }

  return hour >= 10 && hour < 18 ? OPEN_STATUS : CLOSED_STATUS;
}
