export type MenuCategory =
  | "fish"
  | "fish offers"
  | "shrimp"
  | "shrimp offers"
  | "frozen"
  | "frozen offers"
  | "sides";

export interface MenuItem {
  id: string;
  title: string;
  price: string;
  oldPrice: string;
  unit: string;
  desc: string;
  badge: string;
  category: MenuCategory;
  image: string;
  available: boolean;
}

export interface CookingService {
  id?: number;
  title: string;
  price: string;
}

export interface PosterSettings {
  order_banner: string;
  phone1_label: string;
  phone1: string;
  phone2_label: string;
  phone2: string;
  address: string;
  footer_note: string;
  cooking_note: string;
}

export interface SmartImageCatalogItem {
  file: string;
  title: string;
  cat: string;
  cat_label: string;
  keywords: string[];
}

export interface StorefrontData {
  items: MenuItem[];
  cookingServices: CookingService[];
  heroDealId: string;
  heroDeal: MenuItem | null;
  posterSettings: PosterSettings;
}

export interface StorefrontResponse extends StorefrontData {
  updatedAt?: string;
}

export type GeminiKeySource = "env" | "db" | "none";

export type PosterTheme = "ocean" | "solid";

export type TelegramTokenSource = "env" | "db" | "none";

export interface TelegramConfig {
  hasToken: boolean;
  tokenSource: TelegramTokenSource;
  allowedChatIds: string[];
  defaultPosterTheme: PosterTheme;
  suggestedWebhookUrl?: string;
}

export interface AdminData extends StorefrontData {
  geminiKeySource: GeminiKeySource;
}

export interface ParsedImportItem {
  title: string;
  price: string;
  old_price: string;
  unit: string;
  category: MenuCategory;
  badge: string;
  desc: string;
  image?: string;
  catalogMatched?: boolean;
}

export interface ParsedMenuResult {
  items: ParsedImportItem[];
  cookingServices: CookingService[];
  posterPatch: Partial<PosterSettings>;
}

export interface CartItem {
  cartKey: string;
  item: MenuItem;
  quantity: number;
  cookingService?: string;
  cookingPrice?: string;
  notes?: string;
}
