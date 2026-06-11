import "server-only";
import * as cheerio from "cheerio";

// Lightweight site scanner: homepage + a handful of key internal pages.
// Output feeds every downstream analysis step.

export interface PageSnapshot {
  url: string;
  title: string;
  metaDescription: string;
  h1: string[];
  h2: string[];
  /** Main visible text, truncated. */
  text: string;
  ctaTexts: string[];
  imagesMissingAlt: number;
  internalLinkCount: number;
}

export interface WebsiteSnapshot {
  rootUrl: string;
  fetchedAt: string;
  ok: boolean;
  error?: string;
  pages: PageSnapshot[];
}

const PAGE_HINTS = [
  "about",
  "service",
  "product",
  "pricing",
  "solution",
  "blog",
  "contact",
  "feature",
  "work",
  "case",
];
const MAX_PAGES = 6;
const FETCH_TIMEOUT_MS = 12_000;
const TEXT_LIMIT = 2_500;

async function fetchHtml(url: string): Promise<string> {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; NeevBot/1.0; +https://neev.app)",
      Accept: "text/html,application/xhtml+xml",
    },
    redirect: "follow",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const type = res.headers.get("content-type") ?? "";
  if (!type.includes("html")) throw new Error(`Not HTML (${type}) at ${url}`);
  return res.text();
}

function snapshotPage(url: string, html: string): PageSnapshot {
  const $ = cheerio.load(html);
  $("script, style, noscript, svg, iframe").remove();

  const ctaTexts = $("a[class*='btn'], a[class*='button'], button, a[href*='signup'], a[href*='demo'], a[href*='contact']")
    .map((_, el) => $(el).text().trim())
    .get()
    .filter((t) => t.length > 0 && t.length < 60)
    .slice(0, 12);

  const text = $("body").text().replace(/\s+/g, " ").trim().slice(0, TEXT_LIMIT);

  return {
    url,
    title: $("title").first().text().trim(),
    metaDescription: $('meta[name="description"]').attr("content")?.trim() ?? "",
    h1: $("h1").map((_, el) => $(el).text().replace(/\s+/g, " ").trim()).get().slice(0, 5),
    h2: $("h2").map((_, el) => $(el).text().replace(/\s+/g, " ").trim()).get().slice(0, 12),
    text,
    ctaTexts: [...new Set(ctaTexts)],
    imagesMissingAlt: $("img:not([alt]), img[alt='']").length,
    internalLinkCount: $("a[href^='/'], a[href*='" + safeHost(url) + "']").length,
  };
}

function safeHost(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

function discoverLinks(rootUrl: string, html: string): string[] {
  const $ = cheerio.load(html);
  const root = new URL(rootUrl);
  const found = new Map<string, number>();

  $("a[href]").each((_, el) => {
    const href = $(el).attr("href");
    if (!href) return;
    let resolved: URL;
    try {
      resolved = new URL(href, root);
    } catch {
      return;
    }
    if (resolved.hostname !== root.hostname) return;
    if (/\.(pdf|jpg|jpeg|png|gif|webp|zip|mp4)$/i.test(resolved.pathname)) return;
    resolved.hash = "";
    resolved.search = "";
    const url = resolved.toString();
    if (url === rootUrl || url === `${rootUrl}/`) return;
    const path = resolved.pathname.toLowerCase();
    const score = PAGE_HINTS.reduce((acc, hint) => (path.includes(hint) ? acc + 1 : acc), 0);
    if (score > 0 && !found.has(url)) found.set(url, score);
  });

  return [...found.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([url]) => url)
    .slice(0, MAX_PAGES - 1);
}

export async function scrapeWebsite(rootUrl: string): Promise<WebsiteSnapshot> {
  const fetchedAt = new Date().toISOString();
  try {
    const homeHtml = await fetchHtml(rootUrl);
    const pages: PageSnapshot[] = [snapshotPage(rootUrl, homeHtml)];

    const links = discoverLinks(rootUrl, homeHtml);
    const results = await Promise.allSettled(
      links.map(async (url) => snapshotPage(url, await fetchHtml(url)))
    );
    for (const result of results) {
      if (result.status === "fulfilled") pages.push(result.value);
    }

    return { rootUrl, fetchedAt, ok: true, pages };
  } catch (error) {
    return {
      rootUrl,
      fetchedAt,
      ok: false,
      error: error instanceof Error ? error.message : String(error),
      pages: [],
    };
  }
}

/** Compact, prompt-friendly rendering of the snapshot. */
export function snapshotToPrompt(snapshot: WebsiteSnapshot): string {
  if (!snapshot.ok || snapshot.pages.length === 0) {
    return `Website ${snapshot.rootUrl} could not be fetched (${snapshot.error ?? "no pages"}). Work from the business profile alone.`;
  }
  return snapshot.pages
    .map((p) =>
      [
        `PAGE: ${p.url}`,
        `Title: ${p.title}`,
        p.metaDescription && `Meta description: ${p.metaDescription}`,
        p.h1.length > 0 && `H1: ${p.h1.join(" | ")}`,
        p.h2.length > 0 && `H2: ${p.h2.join(" | ")}`,
        p.ctaTexts.length > 0 && `CTAs: ${p.ctaTexts.join(" | ")}`,
        `Content: ${p.text.slice(0, 1200)}`,
      ]
        .filter(Boolean)
        .join("\n")
    )
    .join("\n\n---\n\n");
}
