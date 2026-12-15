import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const menuItems = sqliteTable("menu_items", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  price: text("price").notNull(),
  oldPrice: text("old_price").notNull().default(""),
  unit: text("unit").notNull().default("ج.م / كيلو"),
  desc: text("desc").notNull().default(""),
  badge: text("badge").notNull().default(""),
  category: text("category").notNull().default("fish"),
  image: text("image").notNull().default("shrimp.webp"),
  available: integer("available").notNull().default(1),
  sortOrder: integer("sort_order").notNull().default(0),
  updatedAt: text("updated_at").notNull().default(""),
});

export const cookingServices = sqliteTable("cooking_services", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  price: text("price").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const appSettings = sqliteTable("app_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});
