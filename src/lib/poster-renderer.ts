import fs from "node:fs";
import path from "node:path";
import puppeteer from "puppeteer-core";
import { POSTER_WIDTH } from "@/components/MenuPosterView";
import type { PosterTheme } from "@/lib/types";

const CHROME_CANDIDATES = [
  process.env.CHROME_EXECUTABLE_PATH,
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  process.env.LOCALAPPDATA
    ? path.join(
        process.env.LOCALAPPDATA,
        "Google\\Chrome\\Application\\chrome.exe"
      )
    : undefined,
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  process.env.LOCALAPPDATA
    ? path.join(
        process.env.LOCALAPPDATA,
        "Microsoft\\Edge\\Application\\msedge.exe"
      )
    : undefined,
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/usr/bin/google-chrome",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
];

function findBrowserExecutable(): string | null {
  for (const candidate of CHROME_CANDIDATES) {
    if (candidate && fs.existsSync(/*turbopackIgnore: true*/ candidate)) {
      return candidate;
    }
  }
  return null;
}

export async function renderMenuPosterPng(options: {
  baseUrl: string;
  theme?: PosterTheme;
}): Promise<Buffer> {
  let executablePath = findBrowserExecutable();
  let usingServerlessChromium = false;
  let chromiumError: string | null = null;
  let launchArgs = [
    "--no-sandbox",
    "--disable-setuid-sandbox",
    "--disable-dev-shm-usage",
  ];

  if (!executablePath) {
    try {
      const chromium = (await import("@sparticuz/chromium")).default;
      chromium.setGraphicsMode = false;

      const cwdBinDir = path.join(
        process.cwd(),
        "node_modules",
        "@sparticuz",
        "chromium",
        "bin"
      );

      try {
        executablePath = await chromium.executablePath();
      } catch (primaryErr) {
        if (fs.existsSync(/*turbopackIgnore: true*/ cwdBinDir)) {
          executablePath = await chromium.executablePath(cwdBinDir);
        } else if (process.env.CHROMIUM_PACK_URL) {
          executablePath = await chromium.executablePath(
            process.env.CHROMIUM_PACK_URL
          );
        } else {
          throw primaryErr;
        }
      }

      usingServerlessChromium = true;
      launchArgs = await puppeteer.defaultArgs({
        args: [...chromium.args, "--hide-scrollbars"],
        headless: "shell",
      });
    } catch (err) {
      console.error("[poster-renderer] @sparticuz/chromium init failed:", err);
      chromiumError = err instanceof Error ? err.message : String(err);
      executablePath = null;
    }
  }

  if (!executablePath) {
    throw new Error(
      chromiumError
        ? `لم يتم العثور على متصفح Chrome/Edge على السيرفر لتوليد صورة المنيو (${chromiumError}).`
        : "لم يتم العثور على متصفح Chrome/Edge على السيرفر لتوليد صورة المنيو."
    );
  }

  const theme = options.theme === "solid" ? "solid" : "ocean";
  const targetUrl = `${options.baseUrl.replace(/\/+$/, "")}/poster-render?theme=${theme}&_t=${Date.now()}`;

  const viewport = {
    width: POSTER_WIDTH + 40,
    height: 1600,
    deviceScaleFactor: 2,
  };

  const browser = await puppeteer.launch({
    executablePath,
    headless: usingServerlessChromium ? "shell" : true,
    defaultViewport: viewport,
    args: launchArgs,
  });

  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    await page.setViewport(viewport);

    await page.goto(targetUrl, {
      waitUntil: "networkidle0",
      timeout: 25_000,
    });

    await page.evaluate(async () => {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
      const imgs = Array.from(document.querySelectorAll("img"));
      await Promise.all(
        imgs.map((img) =>
          img.complete
            ? Promise.resolve()
            : new Promise<void>((resolve) => {
                img.addEventListener("load", () => resolve(), { once: true });
                img.addEventListener("error", () => resolve(), { once: true });
              })
        )
      );
    });

    const el = await page.$("#abu-ammar-menu-poster");
    if (!el) {
      throw new Error("تعذر العثور على عنصر بوستر المنيو أثناء التصوير.");
    }

    const screenshot = await el.screenshot({ type: "png" });
    return Buffer.from(screenshot);
  } finally {
    await browser.close();
  }
}
