import fs from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

const isVercel = Boolean(process.env.VERCEL);
const rawUrl = (
  process.env.TURSO_DATABASE_URL ||
  process.env.DATABASE_URL ||
  ""
).trim();
const authToken =
  (
    process.env.TURSO_AUTH_TOKEN ||
    process.env.DATABASE_AUTH_TOKEN ||
    ""
  ).trim() || undefined;

const databaseUrl =
  rawUrl && !(isVercel && rawUrl.startsWith("file:"))
    ? rawUrl
    : isVercel
      ? "file:/tmp/abu-ammar.db"
      : "file:./data/abu-ammar.db";

if (databaseUrl.startsWith("file:") && !isVercel) {
  fs.mkdirSync(path.join(process.cwd(), "data"), { recursive: true });
}

export const client = createClient({
  url: databaseUrl,
  authToken,
});

export const db = drizzle(client, { schema });
