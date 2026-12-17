export interface CairoStoreStatus {
  isOpen: boolean;
  label: string;
  shortLabel: string;
}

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
    // Fallback to device hour
  }

  const isOpen = hour >= 10 && hour < 18;
  return isOpen
    ? {
        isOpen: true,
        label: "مفتوح الآن · يغلق 6:00 م",
        shortLabel: "مفتوح الآن",
      }
    : {
        isOpen: false,
        label: "مغلق الآن · يفتح 10:00 ص",
        shortLabel: "مغلق · حجز مسبق",
      };
}
