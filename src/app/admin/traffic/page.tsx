"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { FadeInSection } from "@/components/animations/FadeInSection";

export const dynamic = "force-dynamic";

type RangeOption = "today" | "7d" | "30d" | "90d" | "custom";
type IntervalOption = "day" | "week" | "month";

interface TrafficSeriesPoint {
  key: string;
  label: string;
  visits: number;
  pageViews: number;
}

interface TrafficResponse {
  connected?: boolean;
  message?: string;
  error?: string;
  daysAreUtc?: boolean;
  totals?: {
    visits: number;
    pageViews: number;
    pagesPerVisit: number;
  };
  previousTotals?: {
    visits: number;
    pageViews: number;
    pagesPerVisit: number;
  };
  series?: TrafficSeriesPoint[];
  topPages?: Array<{ path: string; pageViews: number; visits: number }>;
  topProducts?: Array<{ path: string; name: string; pageViews: number; visits: number }>;
  sources?: Array<{ source: string; pageViews: number; visits: number }>;
  countries?: Array<{ code: string; name: string; pageViews: number; visits: number }>;
  devices?: Array<{ device: string; pageViews: number; visits: number }>;
}

const RANGE_OPTIONS: Array<{ value: RangeOption; label: string }> = [
  { value: "today", label: "Today" },
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
  { value: "custom", label: "Custom" },
];

const INTERVAL_OPTIONS: Array<{ value: IntervalOption; label: string }> = [
  { value: "day", label: "Daily" },
  { value: "week", label: "Weekly" },
  { value: "month", label: "Monthly" },
];

function DeltaBadge({ current, previous }: { current: number; previous: number }) {
  if (previous === 0) {
    return <span className="text-xs text-dark-muted">no data</span>;
  }
  const pct = ((current - previous) / previous) * 100;
  const rounded = Math.abs(pct).toFixed(1);
  if (pct > 0) {
    return <span className="text-xs font-semibold text-emerald-700">↑ {rounded}%</span>;
  }
  if (pct < 0) {
    return <span className="text-xs font-semibold text-red-600">↓ {rounded}%</span>;
  }
  return <span className="text-xs text-dark-muted">0.0%</span>;
}

function TrafficChart({ series }: { series: TrafficSeriesPoint[] }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 760;
  const height = 240;
  const padL = 44;
  const padR = 16;
  const padT = 16;
  const padB = 32;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const maxVal = useMemo(() => {
    let m = 1;
    for (const p of series) {
      if (p.pageViews > m) m = p.pageViews;
      if (p.visits > m) m = p.visits;
    }
    return m;
  }, [series]);

  const coords = useMemo(() => {
    const n = series.length;
    return series.map((p, idx) => {
      const x = n <= 1 ? padL + innerW / 2 : padL + (idx / (n - 1)) * innerW;
      const yViews = padT + innerH - (p.pageViews / maxVal) * innerH;
      const yVisits = padT + innerH - (p.visits / maxVal) * innerH;
      return { x, yViews, yVisits, point: p };
    });
  }, [series, innerW, innerH, maxVal]);

  const viewsPath = coords
    .map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.yViews.toFixed(1)}`)
    .join(" ");
  const visitsPath = coords
    .map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.yVisits.toFixed(1)}`)
    .join(" ");

  const viewsAreaPath =
    coords.length > 0
      ? `${viewsPath} L${coords[coords.length - 1].x.toFixed(1)},${(padT + innerH).toFixed(1)} L${coords[0].x.toFixed(1)},${(padT + innerH).toFixed(1)} Z`
      : "";

  const active = hoverIdx !== null ? coords[hoverIdx] : null;

  return (
    <div className="bg-white rounded-3xl p-5 sm:p-6 border border-blush/60 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-lg text-dark">Visits &amp; Page views</h2>
        <div className="flex items-center gap-4 text-xs text-dark-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-dark inline-block" />
            Page views
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-gold inline-block" />
            Visits
          </span>
        </div>
      </div>

      {active && (
        <div className="text-xs text-dark bg-cream-light/80 border border-blush/60 rounded-xl px-3 py-2 flex flex-wrap gap-4">
          <span className="font-semibold">{active.point.label}</span>
          <span>Page views: {active.point.pageViews.toLocaleString()}</span>
          <span>Visits: {active.point.visits.toLocaleString()}</span>
        </div>
      )}

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[460px] h-auto select-none"
          role="img"
          aria-label="Visits and page views over time"
        >
          {[0, 0.5, 1].map((t) => {
            const y = padT + innerH - t * innerH;
            const val = Math.round(maxVal * t);
            return (
              <g key={t}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="#EFE6DD"
                  strokeDasharray="3 3"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-dark-muted text-[10px]"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {viewsAreaPath && (
            <path d={viewsAreaPath} fill="#1E1815" fillOpacity={0.06} />
          )}
          {viewsPath && (
            <path d={viewsPath} fill="none" stroke="#1E1815" strokeWidth={2.25} />
          )}
          {visitsPath && (
            <path d={visitsPath} fill="none" stroke="#C59B5F" strokeWidth={2.25} />
          )}
          {active && (
            <line
              x1={active.x}
              y1={padT}
              x2={active.x}
              y2={padT + innerH}
              stroke="#C59B5F"
              strokeWidth={1}
              strokeDasharray="3 3"
            />
          )}

          {coords.map((c, idx) => (
            <g
              key={c.point.key}
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
              className="cursor-pointer"
            >
              <circle cx={c.x} cy={c.yViews} r={hoverIdx === idx ? 4.5 : 2.5} fill="#1E1815" />
              <circle cx={c.x} cy={c.yVisits} r={hoverIdx === idx ? 4.5 : 2.5} fill="#C59B5F" />
              <rect
                x={c.x - 10}
                y={padT}
                width={20}
                height={innerH}
                fill="transparent"
              />
            </g>
          ))}

          {coords.length > 0 && (
            <>
              <text
                x={coords[0].x}
                y={height - 8}
                textAnchor="start"
                className="fill-dark-muted text-[10px]"
              >
                {coords[0].point.label}
              </text>
              {coords.length > 1 && (
                <text
                  x={coords[coords.length - 1].x}
                  y={height - 8}
                  textAnchor="end"
                  className="fill-dark-muted text-[10px]"
                >
                  {coords[coords.length - 1].point.label}
                </text>
              )}
            </>
          )}
        </svg>
      </div>
    </div>
  );
}

function DeviceDonutChart({
  devices,
}: {
  devices: Array<{ device: string; pageViews: number; visits: number }>;
}) {
  const total = devices.reduce((acc, d) => acc + d.pageViews, 0);
  if (total === 0) return null;

  const colors = ["#1E1815", "#C59B5F", "#8C7A6B", "#D6C5B3"];
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="bg-white rounded-3xl p-5 sm:p-6 border border-blush/60 shadow-xs flex flex-col sm:flex-row items-center gap-6">
      <svg
        viewBox="0 0 100 100"
        className="w-28 h-28 shrink-0 -rotate-90"
        role="img"
        aria-label="Device breakdown"
      >
        {devices.map((d, idx) => {
          const frac = d.pageViews / total;
          const dash = frac * circumference;
          const el = (
            <circle
              key={d.device}
              cx="50"
              cy="50"
              r={radius}
              fill="transparent"
              stroke={colors[idx % colors.length]}
              strokeWidth="14"
              strokeDasharray={`${dash} ${circumference - dash}`}
              strokeDashoffset={-offset}
            />
          );
          offset += dash;
          return el;
        })}
      </svg>

      <div className="flex-1 w-full space-y-2.5">
        <h2 className="font-heading text-lg text-dark">Device Share</h2>
        <div className="space-y-1.5">
          {devices.map((d, idx) => {
            const pct = ((d.pageViews / total) * 100).toFixed(1);
            return (
              <div
                key={d.device}
                className="flex items-center justify-between text-xs"
              >
                <span className="inline-flex items-center gap-2 text-dark font-medium">
                  <span
                    className="w-2.5 h-2.5 rounded-full inline-block"
                    style={{ backgroundColor: colors[idx % colors.length] }}
                  />
                  {d.device}
                </span>
                <span className="text-dark-muted">
                  {pct}% ({d.pageViews.toLocaleString()})
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function SourcesBarCard({
  sources,
}: {
  sources: Array<{ source: string; pageViews: number; visits: number }>;
}) {
  const maxVisits = Math.max(1, ...sources.map((s) => s.visits));
  const totalVisits = sources.reduce((acc, s) => acc + s.visits, 0);

  return (
    <div className="bg-white rounded-3xl p-5 sm:p-6 border border-blush/60 shadow-xs space-y-4">
      <h2 className="font-heading text-lg text-dark">Traffic Sources</h2>
      {sources.length === 0 ? (
        <p className="text-xs text-dark-muted">No source data yet.</p>
      ) : (
        <div className="space-y-3">
          {sources.slice(0, 6).map((s) => {
            const widthPct = Math.max(4, Math.round((s.visits / maxVisits) * 100));
            const sharePct =
              totalVisits > 0 ? ((s.visits / totalVisits) * 100).toFixed(1) : "0";
            return (
              <div key={s.source} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-dark">{s.source}</span>
                  <span className="text-dark-muted">
                    {s.visits.toLocaleString()} visits ({sharePct}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-cream-light overflow-hidden">
                  <div
                    className="h-full rounded-full bg-dark"
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function TrafficPageInner() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const range = (searchParams.get("range") as RangeOption) || "7d";
  const interval = (searchParams.get("interval") as IntervalOption) || "day";
  const fromParam = searchParams.get("from") || "";
  const toParam = searchParams.get("to") || "";

  const [customFrom, setCustomFrom] = useState(fromParam);
  const [customTo, setCustomTo] = useState(toParam);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<TrafficResponse | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const updateParams = useCallback(
    (next: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [k, v] of Object.entries(next)) {
        if (!v) params.delete(k);
        else params.set(k, v);
      }
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  const loadTraffic = useCallback(async () => {
    if (range === "custom" && (!fromParam || !toParam)) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setFetchError(null);
    try {
      const qs = new URLSearchParams({ range, interval });
      if (range === "custom") {
        qs.set("from", fromParam);
        qs.set("to", toParam);
      }
      const res = await fetch(`/api/admin/analytics/traffic?${qs.toString()}`, {
        credentials: "include",
      });
      const json = (await res.json().catch(() => ({}))) as TrafficResponse;
      if (!res.ok) {
        throw new Error(json.error || json.message || "Unable to load traffic data.");
      }
      setData(json);
    } catch (err) {
      setFetchError(err instanceof Error ? err.message : "Unable to load traffic data.");
    } finally {
      setLoading(false);
    }
  }, [range, interval, fromParam, toParam]);

  useEffect(() => {
    loadTraffic();
  }, [loadTraffic]);

  const hasData =
    data?.connected !== false &&
    !data?.error &&
    ((data?.totals?.pageViews ?? 0) > 0 || (data?.totals?.visits ?? 0) > 0);

  return (
    <FadeInSection className="space-y-6 pt-2 sm:pt-0">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.25em] text-gold-hover block">
            ANALYTICS
          </span>
          <h1 className="font-heading text-3xl font-normal text-dark">Traffic</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() =>
                updateParams({
                  range: opt.value,
                  from: opt.value === "custom" ? customFrom || null : null,
                  to: opt.value === "custom" ? customTo || null : null,
                })
              }
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                range === opt.value
                  ? "bg-dark text-cream border-dark"
                  : "bg-white text-dark border-blush/60 hover:border-gold"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {INTERVAL_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => updateParams({ interval: opt.value })}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                interval === opt.value
                  ? "bg-cream-dark text-dark border-gold"
                  : "bg-white text-dark-muted border-blush/60 hover:border-gold"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {range === "custom" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (customFrom && customTo) {
                updateParams({ range: "custom", from: customFrom, to: customTo });
              }
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <input
              type="date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              className="rounded-xl border border-blush/60 bg-white px-3 py-1.5 text-base sm:text-xs text-dark"
              aria-label="From date"
            />
            <span className="text-xs text-dark-muted">to</span>
            <input
              type="date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              className="rounded-xl border border-blush/60 bg-white px-3 py-1.5 text-base sm:text-xs text-dark"
              aria-label="To date"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-xl bg-dark text-cream text-xs font-medium"
            >
              Apply
            </button>
          </form>
        )}
      </div>

      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-white rounded-3xl p-6 border border-blush/60 h-28 animate-pulse"
              />
            ))}
          </div>
          <div className="bg-white rounded-3xl p-6 border border-blush/60 h-64 animate-pulse" />
        </div>
      ) : fetchError ? (
        <div className="bg-white rounded-3xl p-8 border border-blush/60 shadow-xs space-y-3">
          <p className="text-sm text-dark-muted">{fetchError}</p>
          <button
            type="button"
            onClick={loadTraffic}
            className="text-xs font-semibold uppercase tracking-wider text-gold-hover underline"
          >
            Try again
          </button>
        </div>
      ) : data?.connected === false ? (
        <div className="bg-white rounded-3xl p-8 border border-blush/60 shadow-xs">
          <p className="text-sm text-dark-muted">
            {data.message || "Traffic data isn't connected yet"}
          </p>
        </div>
      ) : data?.error ? (
        <div className="bg-white rounded-3xl p-8 border border-blush/60 shadow-xs">
          <p className="text-sm text-dark-muted">{data.error}</p>
        </div>
      ) : !hasData ? (
        <div className="bg-white rounded-3xl p-8 border border-blush/60 shadow-xs">
          <p className="text-sm text-dark-muted">No data yet</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-3xl p-6 border border-blush/60 shadow-xs space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-dark-muted">
                Visits
              </span>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-heading text-3xl text-dark">
                  {(data?.totals?.visits ?? 0).toLocaleString()}
                </span>
                <DeltaBadge
                  current={data?.totals?.visits ?? 0}
                  previous={data?.previousTotals?.visits ?? 0}
                />
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-blush/60 shadow-xs space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-dark-muted">
                Page views
              </span>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-heading text-3xl text-dark">
                  {(data?.totals?.pageViews ?? 0).toLocaleString()}
                </span>
                <DeltaBadge
                  current={data?.totals?.pageViews ?? 0}
                  previous={data?.previousTotals?.pageViews ?? 0}
                />
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-blush/60 shadow-xs space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-dark-muted">
                Pages per visit
              </span>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-heading text-3xl text-dark">
                  {data?.totals?.pagesPerVisit ?? 0}
                </span>
                <DeltaBadge
                  current={data?.totals?.pagesPerVisit ?? 0}
                  previous={data?.previousTotals?.pagesPerVisit ?? 0}
                />
              </div>
            </div>
          </div>

          <TrafficChart series={data?.series || []} />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <SourcesBarCard sources={data?.sources || []} />
            <DeviceDonutChart devices={data?.devices || []} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-3xl border border-blush/60 shadow-xs overflow-hidden">
              <div className="px-5 py-4 border-b border-blush/50">
                <h2 className="font-heading text-lg text-dark">Top Pages</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-blush/40 text-[11px] uppercase tracking-wider text-dark-muted">
                      <th className="py-3 px-4">Path</th>
                      <th className="py-3 px-4 text-right">Page views</th>
                      <th className="py-3 px-4 text-right">Visits</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-blush/30">
                    {(data?.topPages || []).map((row) => (
                      <tr key={row.path}>
                        <td className="py-2.5 px-4 text-dark font-medium truncate max-w-[200px]">
                          {row.path}
                        </td>
                        <td className="py-2.5 px-4 text-right text-dark">
                          {row.pageViews.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-4 text-right text-dark-muted">
                          {row.visits.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-blush/60 shadow-xs overflow-hidden">
              <div className="px-5 py-4 border-b border-blush/50">
                <h2 className="font-heading text-lg text-dark">Top Products</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-blush/40 text-[11px] uppercase tracking-wider text-dark-muted">
                      <th className="py-3 px-4">Product</th>
                      <th className="py-3 px-4 text-right">Page views</th>
                      <th className="py-3 px-4 text-right">Visits</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-blush/30">
                    {(data?.topProducts || []).length === 0 ? (
                      <tr>
                        <td colSpan={3} className="py-4 px-4 text-xs text-dark-muted">
                          No product views yet.
                        </td>
                      </tr>
                    ) : (
                      (data?.topProducts || []).map((row) => (
                        <tr key={row.path}>
                          <td className="py-2.5 px-4 text-dark font-medium truncate max-w-[200px]">
                            {row.name}
                          </td>
                          <td className="py-2.5 px-4 text-right text-dark">
                            {row.pageViews.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-4 text-right text-dark-muted">
                            {row.visits.toLocaleString()}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-blush/60 shadow-xs overflow-hidden">
              <div className="px-5 py-4 border-b border-blush/50">
                <h2 className="font-heading text-lg text-dark">Sources</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-blush/40 text-[11px] uppercase tracking-wider text-dark-muted">
                      <th className="py-3 px-4">Source</th>
                      <th className="py-3 px-4 text-right">Visits</th>
                      <th className="py-3 px-4 text-right">Page views</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-blush/30">
                    {(data?.sources || []).map((row) => (
                      <tr key={row.source}>
                        <td className="py-2.5 px-4 text-dark font-medium">{row.source}</td>
                        <td className="py-2.5 px-4 text-right text-dark">
                          {row.visits.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-4 text-right text-dark-muted">
                          {row.pageViews.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-blush/60 shadow-xs overflow-hidden">
              <div className="px-5 py-4 border-b border-blush/50">
                <h2 className="font-heading text-lg text-dark">Countries</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-blush/40 text-[11px] uppercase tracking-wider text-dark-muted">
                      <th className="py-3 px-4">Country</th>
                      <th className="py-3 px-4 text-right">Page views</th>
                      <th className="py-3 px-4 text-right">Visits</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-blush/30">
                    {(data?.countries || []).map((row) => (
                      <tr key={row.code}>
                        <td className="py-2.5 px-4 text-dark font-medium">{row.name}</td>
                        <td className="py-2.5 px-4 text-right text-dark">
                          {row.pageViews.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-4 text-right text-dark-muted">
                          {row.visits.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-blush/60 shadow-xs overflow-hidden lg:col-span-2">
              <div className="px-5 py-4 border-b border-blush/50">
                <h2 className="font-heading text-lg text-dark">Devices</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-blush/40 text-[11px] uppercase tracking-wider text-dark-muted">
                      <th className="py-3 px-4">Device</th>
                      <th className="py-3 px-4 text-right">Page views</th>
                      <th className="py-3 px-4 text-right">Visits</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-blush/30">
                    {(data?.devices || []).map((row) => (
                      <tr key={row.device}>
                        <td className="py-2.5 px-4 text-dark font-medium">{row.device}</td>
                        <td className="py-2.5 px-4 text-right text-dark">
                          {row.pageViews.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-4 text-right text-dark-muted">
                          {row.visits.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}

      <div className="text-xs text-dark-muted space-y-1">
        {data?.daysAreUtc && <p>Days are UTC.</p>}
        <p>
          Cookie-free and anonymous. Visits from the site&apos;s own team during
          testing are included.
        </p>
      </div>
    </FadeInSection>
  );
}

export default function AdminTrafficPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-8 w-40 rounded-xl bg-cream/70 animate-pulse" />
          <div className="h-64 w-full rounded-3xl bg-white border border-blush/60 animate-pulse" />
        </div>
      }
    >
      <TrafficPageInner />
    </Suspense>
  );
}
