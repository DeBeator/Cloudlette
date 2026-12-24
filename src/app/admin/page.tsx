"use client";

import { useCallback, useEffect, useState } from "react";
import { FadeInSection } from "@/components/animations/FadeInSection";

export const dynamic = "force-dynamic";

interface InventoryItem {
  productName?: string;
  name?: string;
  sku?: string;
  color?: string;
  size?: string | null;
  costPrice?: number;
  sellingPrice?: number;
  price?: number;
  profitPerItem?: number;
  quantityPurchased?: number;
  quantitySold?: number;
  remainingStock?: number;
  stock?: number;
  stockQty?: number;
  availableStock?: number;
  currentStock?: number;
  quantity?: number;
  totalSales?: number;
  grossProfit?: number;
}

interface InventorySummary {
  totalSales?: number;
  totalRevenue?: number;
  grossProfit?: number;
  totalGrossProfit?: number;
  totalQuantitySold?: number;
  totalRemainingStock?: number;
  items?: InventoryItem[];
  variants?: InventoryItem[];
  products?: InventoryItem[];
}

interface SystemOverview {
  totalSales: number;
  grossProfit: number;
  totalStock: number;
  totalOrders: number;
  paidOrders: number;
  pendingOrders: number;
}

export default function AdminOverviewPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [overview, setOverview] = useState<SystemOverview | null>(null);
  const [summary, setSummary] = useState<InventorySummary | null>(null);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [overviewRes, invRes] = await Promise.all([
        fetch("/api/admin/system-overview", {
          credentials: "include",
          cache: "no-store",
        }),
        fetch("/api/admin/inventory-summary", {
          credentials: "include",
          cache: "no-store",
        }),
      ]);
      const overviewData = await overviewRes.json().catch(() => ({}));
      const invData = await invRes.json().catch(() => ({}));
      if (!overviewRes.ok && !invRes.ok) {
        throw new Error(
          typeof overviewData?.error === "string"
            ? overviewData.error
            : "Unable to load system overview."
        );
      }
      if (overviewRes.ok) {
        setOverview(overviewData as SystemOverview);
      }
      if (invRes.ok) {
        setSummary((invData?.summary as InventorySummary) || null);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load system overview."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const items: InventoryItem[] = Array.isArray(summary)
    ? (summary as unknown as InventoryItem[])
    : summary?.items || summary?.variants || summary?.products || [];

  const totalSales =
    overview?.totalSales ??
    summary?.totalSales ??
    summary?.totalRevenue ??
    items.reduce((acc, i) => acc + (i.totalSales ?? 0), 0);
  const grossProfit =
    overview?.grossProfit ??
    summary?.grossProfit ??
    summary?.totalGrossProfit ??
    items.reduce((acc, i) => acc + (i.grossProfit ?? 0), 0);
  const totalSold =
    summary?.totalQuantitySold ??
    items.reduce((acc, i) => acc + (i.quantitySold ?? 0), 0);
  const totalRemaining =
    overview?.totalStock ??
    summary?.totalRemainingStock ??
    items.reduce((acc, i) => acc + (i.remainingStock ?? i.stock ?? 0), 0);

  return (
    <FadeInSection className="space-y-6">
      <div>
        <span className="text-[11px] font-bold uppercase tracking-[0.25em] text-gold-hover block">
          ADMIN DASHBOARD
        </span>
        <h1 className="font-heading text-3xl sm:text-4xl font-normal text-dark">
          System Overview
        </h1>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="bg-white rounded-3xl p-6 border border-blush/60 h-28 animate-pulse"
            />
          ))}
        </div>
      ) : error ? (
        <div className="bg-white rounded-3xl p-8 border border-blush/60 shadow-xs space-y-3">
          <p className="text-sm text-dark-muted">{error}</p>
          <button
            type="button"
            onClick={loadSummary}
            className="text-xs font-semibold uppercase tracking-wider text-gold-hover underline"
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-3xl p-6 border border-blush/60 shadow-xs space-y-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-dark-muted">
                Total Sales
              </span>
              <div className="font-heading text-3xl text-dark">
                ₦{totalSales.toLocaleString()}
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-blush/60 shadow-xs space-y-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-dark-muted">
                Gross Profit
              </span>
              <div className="font-heading text-3xl text-dark">
                ₦{grossProfit.toLocaleString()}
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-blush/60 shadow-xs space-y-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-dark-muted">
                Quantity Sold
              </span>
              <div className="font-heading text-3xl text-dark">
                {totalSold.toLocaleString()}
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-blush/60 shadow-xs space-y-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-dark-muted">
                Remaining Stock
              </span>
              <div className="font-heading text-3xl text-dark">
                {totalRemaining.toLocaleString()}
              </div>
            </div>
          </div>

          {overview && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white rounded-3xl p-6 border border-blush/60 shadow-xs space-y-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-dark-muted">
                  Total Orders
                </span>
                <div className="font-heading text-3xl text-dark">
                  {overview.totalOrders.toLocaleString()}
                </div>
              </div>
              <div className="bg-white rounded-3xl p-6 border border-blush/60 shadow-xs space-y-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-dark-muted">
                  Paid Orders
                </span>
                <div className="font-heading text-3xl text-dark">
                  {overview.paidOrders.toLocaleString()}
                </div>
              </div>
              <div className="bg-white rounded-3xl p-6 border border-blush/60 shadow-xs space-y-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-dark-muted">
                  Pending Orders
                </span>
                <div className="font-heading text-3xl text-dark">
                  {overview.pendingOrders.toLocaleString()}
                </div>
              </div>
            </div>
          )}

          {items.length > 0 && (
            <div className="bg-white rounded-3xl border border-blush/60 shadow-xs overflow-hidden">
              <div className="px-5 py-4 border-b border-blush/50">
                <h2 className="font-heading text-lg text-dark">
                  Inventory &amp; Profit Breakdown
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-blush/40 text-[11px] uppercase tracking-wider text-dark-muted">
                      <th className="py-3 px-4">Product</th>
                      <th className="py-3 px-4 text-right">Cost</th>
                      <th className="py-3 px-4 text-right">Selling</th>
                      <th className="py-3 px-4 text-right">Profit / Item</th>
                      <th className="py-3 px-4 text-right">Sold</th>
                      <th className="py-3 px-4 text-right">Stock</th>
                      <th className="py-3 px-4 text-right">Gross Profit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-blush/30">
                    {items.map((item, idx) => {
                      const selling = item.sellingPrice ?? item.price ?? 0;
                      const cost = item.costPrice ?? 0;
                      const profitPerItem =
                        item.profitPerItem ?? Math.max(0, selling - cost);
                      const sold = item.quantitySold ?? 0;
                      const stock =
                        item.remainingStock ??
                        item.stock ??
                        item.stockQty ??
                        item.availableStock ??
                        item.currentStock ??
                        item.quantity ??
                        0;
                      const itemGross =
                        item.grossProfit ?? profitPerItem * sold;
                      return (
                        <tr key={`${item.sku || item.name || idx}`}>
                          <td className="py-2.5 px-4 font-medium text-dark">
                            {item.productName || item.name || "—"}
                            {(item.color || item.size) && (
                              <span className="block text-xs text-dark-muted font-normal">
                                {[item.color, item.size]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-4 text-right text-dark-muted">
                            ₦{cost.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-4 text-right text-dark">
                            ₦{selling.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-4 text-right text-dark">
                            ₦{profitPerItem.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-4 text-right text-dark">
                            {sold.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-4 text-right text-dark">
                            {stock.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-4 text-right font-medium text-dark">
                            ₦{itemGross.toLocaleString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </FadeInSection>
  );
}
