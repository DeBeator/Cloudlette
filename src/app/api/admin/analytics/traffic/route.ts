import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/admin-auth";

export const dynamic = "force-dynamic";

type RangeOption = "today" | "7d" | "30d" | "90d" | "custom";
type IntervalOption = "day" | "week" | "month";

interface CfGroup {
  count?: number;
  sum?: { visits?: number };
  dimensions?: {
    date?: string;
    datetimeHour?: string;
    requestPath?: string;
    refererHost?: string;
    countryName?: string;
    deviceType?: string;
  };
}

interface CfGraphQLResponse {
  data?: {
    viewer?: {
      accounts?: Array<{
        rumPageloadEventsAdaptiveGroups?: CfGroup[];
      }>;
    };
  };
  errors?: Array<{ message?: string }>;
}

const VALID_RANGES = new Set<RangeOption>(["today", "7d", "30d", "90d", "custom"]);
const VALID_INTERVALS = new Set<IntervalOption>(["day", "week", "month"]);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function formatDateYmd(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function addDays(d: Date, days: number): Date {
  const next = new Date(d.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function getMondayKey(ymd: string): string {
  const d = new Date(`${ymd}T00:00:00Z`);
  const day = d.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setUTCDate(d.getUTCDate() + diff);
  return formatDateYmd(d);
}

function getMonthKey(ymd: string): string {
  return ymd.slice(0, 7);
}

function getBucketKey(ymd: string, interval: IntervalOption): string {
  if (interval === "week") return getMondayKey(ymd);
  if (interval === "month") return getMonthKey(ymd);
  return ymd;
}

function formatBucketLabel(key: string, interval: IntervalOption): string {
  if (interval === "month") {
    const [y, m] = key.split("-");
    const d = new Date(Date.UTC(Number(y), Number(m) - 1, 1));
    return d.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
  }
  const d = new Date(`${key}T00:00:00Z`);
  const formatted = d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  return interval === "week" ? `Wk ${formatted}` : formatted;
}

function generateBucketKeys(startYmd: string, endYmd: string, interval: IntervalOption): string[] {
  const keys: string[] = [];
  const seen = new Set<string>();
  let cursor = new Date(`${startYmd}T00:00:00Z`);
  const end = new Date(`${endYmd}T00:00:00Z`);
  while (cursor.getTime() <= end.getTime()) {
    const key = getBucketKey(formatDateYmd(cursor), interval);
    if (!seen.has(key)) {
      seen.add(key);
      keys.push(key);
    }
    cursor = addDays(cursor, 1);
  }
  return keys;
}

function shiftHourToLagosDate(datetimeHour: string): string {
  const d = new Date(datetimeHour);
  if (Number.isNaN(d.getTime())) return datetimeHour.slice(0, 10);
  d.setUTCHours(d.getUTCHours() + 1);
  return formatDateYmd(d);
}

function isExcludedPath(path: string | undefined): boolean {
  if (!path) return false;
  return path.startsWith("/admin") || path.startsWith("/api");
}

function prettifyProductSlug(path: string): string {
  const slug = path.replace(/^\/product\//, "").split(/[?#]/)[0] || "";
  return slug
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function normalizeSource(rawHost: string | undefined, siteHosts: Set<string>): string | null {
  if (!rawHost) return "Direct";
  let host = rawHost.trim().toLowerCase();
  host = host.replace(/^https?:\/\//, "").replace(/<[^>]*>/g, "");
  host = host.split("/")[0].split(":")[0];
  host = host.replace(/^www\./, "");

  if (!host) return "Direct";
  if (siteHosts.has(host)) return null;
  if (host === "checkout.paystack.com") return "Payment return";
  if (host.startsWith("google.") || host.includes(".google.")) return "Google";
  if (host === "bing.com" || host.endsWith(".bing.com")) return "Bing";
  if (host.includes("instagram.com") || host === "l.instagram.com") return "Instagram";
  if (host.includes("tiktok.com")) return "TikTok";
  if (host.includes("whatsapp.com") || host === "wa.me") return "WhatsApp";
  if (host.includes("facebook.com") || host === "fb.com" || host === "l.facebook.com" || host === "lm.facebook.com") {
    return "Facebook";
  }
  if (host === "x.com" || host === "t.co" || host === "twitter.com") return "X";
  return "Other";
}

function getCountryName(code: string, displayNames: Intl.DisplayNames | null): string {
  const upper = code.trim().toUpperCase();
  if (!upper || upper === "XX" || upper === "T1") return "Unknown";
  if (displayNames) {
    try {
      return displayNames.of(upper) || upper;
    } catch {
      return upper;
    }
  }
  return upper;
}

async function runCfQuery(token: string, query: string): Promise<CfGraphQLResponse> {
  const res = await fetch("https://api.cloudflare.com/client/v4/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query }),
  });

  const json = (await res.json().catch(() => null)) as CfGraphQLResponse | null;
  if (!res.ok || !json) {
    return {
      errors: [{ message: "Cloudflare limits history on this plan" }],
    };
  }
  return json;
}

function buildFilter(
  siteTag: string,
  startIso: string,
  endIso: string,
  useNotLike: boolean
): string {
  const base = `siteTag:"${siteTag}", datetime_geq:"${startIso}", datetime_leq:"${endIso}"`;
  if (!useNotLike) return base;
  return `${base}, requestPath_notlike:"/admin%", requestPath_notlike:"/api%"`;
}

export async function GET(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const token = process.env.CF_ANALYTICS_TOKEN?.trim();
  const accountId = process.env.CF_ACCOUNT_ID?.trim();
  const siteTag = process.env.CF_WEB_ANALYTICS_SITE_TAG?.trim();

  if (!token || !accountId || !siteTag) {
    const missing: string[] = [];
    if (!token) missing.push("CF_ANALYTICS_TOKEN");
    if (!accountId) missing.push("CF_ACCOUNT_ID");
    if (!siteTag) missing.push("CF_WEB_ANALYTICS_SITE_TAG");
    return NextResponse.json(
      {
        connected: false,
        message: `Traffic data isn't connected yet (missing: ${missing.join(", ")})`,
      },
      { status: 200 }
    );
  }

  const { searchParams } = new URL(req.url);
  const rangeParam = (searchParams.get("range") || "7d") as RangeOption;
  const intervalParam = (searchParams.get("interval") || "day") as IntervalOption;
  const fromParam = searchParams.get("from") || "";
  const toParam = searchParams.get("to") || "";

  if (!VALID_RANGES.has(rangeParam)) {
    return NextResponse.json({ error: "Invalid range parameter" }, { status: 400 });
  }
  if (!VALID_INTERVALS.has(intervalParam)) {
    return NextResponse.json({ error: "Invalid interval parameter" }, { status: 400 });
  }

  const now = new Date();
  const lagosNow = new Date(now.getTime() + 60 * 60 * 1000);
  const todayYmd = formatDateYmd(lagosNow);

  let startYmd: string;
  let endYmd: string;

  if (rangeParam === "custom") {
    if (!DATE_RE.test(fromParam) || !DATE_RE.test(toParam) || fromParam > toParam) {
      return NextResponse.json(
        { error: "Custom range requires valid from and to dates (YYYY-MM-DD)" },
        { status: 400 }
      );
    }
    startYmd = fromParam;
    endYmd = toParam;
  } else if (rangeParam === "today") {
    startYmd = todayYmd;
    endYmd = todayYmd;
  } else {
    const days = rangeParam === "7d" ? 6 : rangeParam === "30d" ? 29 : 89;
    endYmd = todayYmd;
    startYmd = formatDateYmd(addDays(new Date(`${todayYmd}T00:00:00Z`), -days));
  }

  const ANALYTICS_START_DATE = "2026-12-25";
  const ANALYTICS_START_ISO = "2026-12-25T08:55:00Z";
  if (endYmd < ANALYTICS_START_DATE) {
    return NextResponse.json(
      {
        connected: true,
        daysAreUtc: false,
        range: { start: startYmd, end: endYmd },
        totals: { visits: 0, pageViews: 0, pagesPerVisit: 0 },
        previousTotals: { visits: 0, pageViews: 0, pagesPerVisit: 0 },
        series: [],
        topPages: [],
        topProducts: [],
        sources: [],
        countries: [],
        devices: [],
      },
      { status: 200, headers: { "Cache-Control": "private, max-age=300" } }
    );
  }
  if (startYmd < ANALYTICS_START_DATE) {
    startYmd = ANALYTICS_START_DATE;
  }

  const startMs = new Date(`${startYmd}T00:00:00Z`).getTime();
  const endMs = new Date(`${endYmd}T00:00:00Z`).getTime();
  const spanDays = Math.max(1, Math.round((endMs - startMs) / 86400000) + 1);

  const prevEndYmd = formatDateYmd(addDays(new Date(`${startYmd}T00:00:00Z`), -1));
  const prevStartYmd = formatDateYmd(addDays(new Date(`${prevEndYmd}T00:00:00Z`), -(spanDays - 1)));

  const rawStartIso = `${startYmd}T00:00:00Z`;
  const startIso = rawStartIso < ANALYTICS_START_ISO ? ANALYTICS_START_ISO : rawStartIso;
  const endIso = `${endYmd}T23:59:59Z`;
  const prevStartIso = `${prevStartYmd}T00:00:00Z`;
  const prevEndIso = `${prevEndYmd}T23:59:59Z`;

  let daysAreUtc = false;
  let useNotLike = true;

  // 1. Time series query (try datetimeHour + requestPath_notlike, fallback gracefully)
  let timeDim: "datetimeHour" | "date" = "datetimeHour";
  const buildSeriesQuery = (dim: "datetimeHour" | "date", notLike: boolean, sIso: string, eIso: string) => `{
    viewer {
      accounts(filter:{accountTag:"${accountId}"}) {
        rumPageloadEventsAdaptiveGroups(limit:10000, filter:{${buildFilter(siteTag, sIso, eIso, notLike)}}, orderBy:[${dim}_ASC]) {
          count
          sum { visits }
          dimensions { ${dim}${notLike ? "" : " requestPath"} }
        }
      }
    }
  }`;

  let currentSeriesRes = await runCfQuery(token, buildSeriesQuery(timeDim, useNotLike, startIso, endIso));
  if (currentSeriesRes.errors?.length) {
    // Try without requestPath_notlike first
    const retryNoNotLike = await runCfQuery(token, buildSeriesQuery(timeDim, false, startIso, endIso));
    if (!retryNoNotLike.errors?.length) {
      useNotLike = false;
      currentSeriesRes = retryNoNotLike;
    } else {
      // Fallback to date dimension
      timeDim = "date";
      daysAreUtc = true;
      const retryDate = await runCfQuery(token, buildSeriesQuery("date", true, startIso, endIso));
      if (!retryDate.errors?.length) {
        currentSeriesRes = retryDate;
      } else {
        useNotLike = false;
        currentSeriesRes = await runCfQuery(token, buildSeriesQuery("date", false, startIso, endIso));
      }
    }
  }

  if (currentSeriesRes.errors?.length) {
    const msg = currentSeriesRes.errors[0]?.message || "Cloudflare limits history on this plan";
    return NextResponse.json(
      { connected: true, error: msg.includes("limit") || msg.includes("range") ? "Cloudflare limits history on this plan" : msg },
      { status: 200 }
    );
  }

  const prevSeriesRes =
    prevEndYmd < ANALYTICS_START_DATE
      ? { data: { viewer: { accounts: [{ rumPageloadEventsAdaptiveGroups: [] }] } } }
      : await runCfQuery(
          token,
          buildSeriesQuery(timeDim, useNotLike, prevStartIso, prevEndIso)
        );

  const currentGroups = currentSeriesRes.data?.viewer?.accounts?.[0]?.rumPageloadEventsAdaptiveGroups || [];
  const prevGroups = prevSeriesRes.data?.viewer?.accounts?.[0]?.rumPageloadEventsAdaptiveGroups || [];

  const bucketMap = new Map<string, { visits: number; pageViews: number }>();
  for (const key of generateBucketKeys(startYmd, endYmd, intervalParam)) {
    bucketMap.set(key, { visits: 0, pageViews: 0 });
  }

  let totalVisits = 0;
  let totalPageViews = 0;

  for (const g of currentGroups) {
    if (!useNotLike && isExcludedPath(g.dimensions?.requestPath)) continue;
    const views = g.count ?? 0;
    const visits = g.sum?.visits ?? 0;
    totalPageViews += views;
    totalVisits += visits;

    const rawDate =
      timeDim === "datetimeHour" && g.dimensions?.datetimeHour
        ? shiftHourToLagosDate(g.dimensions.datetimeHour)
        : g.dimensions?.date || startYmd;
    const key = getBucketKey(rawDate, intervalParam);
    const existing = bucketMap.get(key);
    if (existing) {
      existing.visits += visits;
      existing.pageViews += views;
    }
  }

  let prevVisits = 0;
  let prevPageViews = 0;
  for (const g of prevGroups) {
    if (!useNotLike && isExcludedPath(g.dimensions?.requestPath)) continue;
    prevPageViews += g.count ?? 0;
    prevVisits += g.sum?.visits ?? 0;
  }

  const series = Array.from(bucketMap.entries()).map(([key, val]) => ({
    key,
    label: formatBucketLabel(key, intervalParam),
    visits: val.visits,
    pageViews: val.pageViews,
  }));

  // 2. Breakdown queries (pages, sources, countries, devices)
  const buildDimQuery = (dim: string) => `{
    viewer {
      accounts(filter:{accountTag:"${accountId}"}) {
        rumPageloadEventsAdaptiveGroups(limit:10000, filter:{${buildFilter(siteTag, startIso, endIso, useNotLike)}}) {
          count
          sum { visits }
          dimensions { ${dim}${useNotLike || dim === "requestPath" ? "" : " requestPath"} }
        }
      }
    }
  }`;

  const [pagesRes, sourcesRes, countriesRes, devicesRes] = await Promise.all([
    runCfQuery(token, buildDimQuery("requestPath")),
    runCfQuery(token, buildDimQuery("refererHost")),
    runCfQuery(token, buildDimQuery("countryName")),
    runCfQuery(token, buildDimQuery("deviceType")),
  ]);

  const pageMap = new Map<string, { pageViews: number; visits: number }>();
  for (const g of pagesRes.data?.viewer?.accounts?.[0]?.rumPageloadEventsAdaptiveGroups || []) {
    const path = g.dimensions?.requestPath || "/";
    if (isExcludedPath(path)) continue;
    const cur = pageMap.get(path) || { pageViews: 0, visits: 0 };
    cur.pageViews += g.count ?? 0;
    cur.visits += g.sum?.visits ?? 0;
    pageMap.set(path, cur);
  }

  const allPages = Array.from(pageMap.entries())
    .map(([path, v]) => ({ path, pageViews: v.pageViews, visits: v.visits }))
    .sort((a, b) => b.pageViews - a.pageViews);

  const topPages = allPages.slice(0, 10);
  const topProducts = allPages
    .filter((p) => p.path.startsWith("/product/"))
    .slice(0, 10)
    .map((p) => ({
      path: p.path,
      name: prettifyProductSlug(p.path) || p.path,
      pageViews: p.pageViews,
      visits: p.visits,
    }));

  const siteHosts = new Set<string>(["cloudlette.com.ng", "localhost"]);
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (appUrl) {
    try {
      siteHosts.add(new URL(appUrl).hostname.toLowerCase().replace(/^www\./, ""));
    } catch {
      // ignore invalid URL
    }
  }

  const sourceMap = new Map<string, { pageViews: number; visits: number }>();
  for (const g of sourcesRes.data?.viewer?.accounts?.[0]?.rumPageloadEventsAdaptiveGroups || []) {
    if (!useNotLike && isExcludedPath(g.dimensions?.requestPath)) continue;
    const label = normalizeSource(g.dimensions?.refererHost, siteHosts);
    if (!label) continue;
    const cur = sourceMap.get(label) || { pageViews: 0, visits: 0 };
    cur.pageViews += g.count ?? 0;
    cur.visits += g.sum?.visits ?? 0;
    sourceMap.set(label, cur);
  }
  const sources = Array.from(sourceMap.entries())
    .map(([source, v]) => ({ source, pageViews: v.pageViews, visits: v.visits }))
    .sort((a, b) => b.visits - a.visits || b.pageViews - a.pageViews);

  let displayNames: Intl.DisplayNames | null = null;
  try {
    displayNames = new Intl.DisplayNames(["en"], { type: "region" });
  } catch {
    displayNames = null;
  }

  const countryMap = new Map<string, { pageViews: number; visits: number }>();
  for (const g of countriesRes.data?.viewer?.accounts?.[0]?.rumPageloadEventsAdaptiveGroups || []) {
    if (!useNotLike && isExcludedPath(g.dimensions?.requestPath)) continue;
    const code = (g.dimensions?.countryName || "XX").toUpperCase();
    const cur = countryMap.get(code) || { pageViews: 0, visits: 0 };
    cur.pageViews += g.count ?? 0;
    cur.visits += g.sum?.visits ?? 0;
    countryMap.set(code, cur);
  }
  const countries = Array.from(countryMap.entries())
    .map(([code, v]) => ({
      code,
      name: getCountryName(code, displayNames),
      pageViews: v.pageViews,
      visits: v.visits,
    }))
    .sort((a, b) => b.pageViews - a.pageViews)
    .slice(0, 10);

  const deviceMap = new Map<string, { pageViews: number; visits: number }>();
  for (const g of devicesRes.data?.viewer?.accounts?.[0]?.rumPageloadEventsAdaptiveGroups || []) {
    if (!useNotLike && isExcludedPath(g.dimensions?.requestPath)) continue;
    const device = g.dimensions?.deviceType || "unknown";
    const cur = deviceMap.get(device) || { pageViews: 0, visits: 0 };
    cur.pageViews += g.count ?? 0;
    cur.visits += g.sum?.visits ?? 0;
    deviceMap.set(device, cur);
  }
  const devices = Array.from(deviceMap.entries())
    .map(([device, v]) => ({
      device: device.charAt(0).toUpperCase() + device.slice(1),
      pageViews: v.pageViews,
      visits: v.visits,
    }))
    .sort((a, b) => b.pageViews - a.pageViews);

  const pagesPerVisit = totalVisits > 0 ? Number((totalPageViews / totalVisits).toFixed(2)) : 0;
  const prevPagesPerVisit = prevVisits > 0 ? Number((prevPageViews / prevVisits).toFixed(2)) : 0;

  return NextResponse.json(
    {
      connected: true,
      daysAreUtc,
      range: { start: startYmd, end: endYmd },
      totals: {
        visits: totalVisits,
        pageViews: totalPageViews,
        pagesPerVisit,
      },
      previousTotals: {
        visits: prevVisits,
        pageViews: prevPageViews,
        pagesPerVisit: prevPagesPerVisit,
      },
      series,
      topPages,
      topProducts,
      sources,
      countries,
      devices,
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "private, max-age=300",
      },
    }
  );
}
