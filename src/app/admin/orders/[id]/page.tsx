"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { FadeInSection } from "@/components/animations/FadeInSection";
import { useToast } from "@/components/ui/toast";
import { ArrowLeft } from "lucide-react";
import type { Order } from "@/types";

export const dynamic = "force-dynamic";

const ORDER_STATUSES = [
  "Pending",
  "Paid",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];

export default function AdminOrderDetailPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(props.params);
  const { showToast } = useToast();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/orders", { credentials: "include" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          typeof data?.error === "string" ? data.error : "Unable to load order."
        );
      }
      const list = Array.isArray(data?.orders) ? (data.orders as Order[]) : [];
      const found = list.find((o) => o.id === id) || null;
      if (!found) {
        throw new Error("Order not found.");
      }
      setOrder(found);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load order.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const handleStatusChange = async (nextStatus: string) => {
    if (!order) return;
    setUpdatingStatus(true);
    try {
      const res = await fetch(
        `/api/admin/orders/${encodeURIComponent(order.id)}/status`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ status: nextStatus }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          typeof data?.error === "string" ? data.error : "Failed to update status."
        );
      }
      showToast("Status Updated", `Order updated to ${nextStatus}.`);
      await loadOrder();
    } catch (err) {
      showToast(
        "Update Failed",
        err instanceof Error ? err.message : "Failed to update status."
      );
    } finally {
      setUpdatingStatus(false);
    }
  };

  return (
    <FadeInSection className="space-y-6">
      <div>
        <Link
          href="/admin/orders"
          className="inline-flex items-center text-xs font-semibold uppercase tracking-wider text-dark-muted hover:text-gold transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5 mr-1" />
          Back to Orders
        </Link>
      </div>

      {loading ? (
        <div className="bg-white rounded-3xl p-8 border border-blush/60 shadow-xs space-y-4">
          <div className="h-7 w-48 rounded-lg bg-cream/70 animate-pulse" />
          <div className="h-24 w-full rounded-xl bg-cream/70 animate-pulse" />
        </div>
      ) : error || !order ? (
        <div className="bg-white rounded-3xl p-8 border border-blush/60 shadow-xs space-y-3">
          <p className="text-sm text-dark-muted">{error || "Order not found."}</p>
          <button
            type="button"
            onClick={loadOrder}
            className="text-xs font-semibold uppercase tracking-wider text-gold-hover underline"
          >
            Try again
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-blush/60 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-gold-hover block">
                ORDER DETAILS
              </span>
              <h1 className="font-heading text-2xl sm:text-3xl text-dark">
                #{order.orderNumber || order.id.slice(0, 8)}
              </h1>
              <p className="text-xs text-dark-muted">
                {order.date
                  ? new Date(order.date).toLocaleString("en-NG", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : "—"}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <label
                htmlFor="order-status"
                className="text-xs font-semibold uppercase tracking-wider text-dark-muted"
              >
                Status
              </label>
              <select
                id="order-status"
                value={order.status || "Pending"}
                disabled={updatingStatus}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="rounded-xl border border-blush/60 bg-white px-3 py-2 text-xs font-medium text-dark focus:outline-none focus:border-gold"
              >
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-3xl p-6 border border-blush/60 shadow-xs space-y-2">
              <h2 className="font-heading text-lg text-dark">Customer</h2>
              <p className="text-sm font-medium text-dark">
                {order.customer?.name || "—"}
              </p>
              {order.customer?.email && (
                <p className="text-xs text-dark-muted">{order.customer.email}</p>
              )}
              {order.customer?.phone && (
                <p className="text-xs text-dark-muted">{order.customer.phone}</p>
              )}
            </div>

            <div className="bg-white rounded-3xl p-6 border border-blush/60 shadow-xs space-y-2">
              <h2 className="font-heading text-lg text-dark">Delivery</h2>
              <p className="text-xs uppercase tracking-wider text-dark-muted">
                {order.deliveryType === "pickup" ? "Pickup" : "Delivery"}
              </p>
              <p className="text-sm text-dark">{order.address || "—"}</p>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-blush/60 shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b border-blush/50">
              <h2 className="font-heading text-lg text-dark">
                Ordered Products ({order.items?.length ?? 0})
              </h2>
            </div>

            {!order.items || order.items.length === 0 ? (
              <div className="p-6 text-sm text-dark-muted">
                No product items returned for this order.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-blush/40 text-[11px] uppercase tracking-wider text-dark-muted">
                      <th className="py-3 px-4">Product</th>
                      <th className="py-3 px-4">Variant</th>
                      <th className="py-3 px-4">SKU</th>
                      <th className="py-3 px-4 text-right">Qty</th>
                      <th className="py-3 px-4 text-right">Unit Price</th>
                      <th className="py-3 px-4 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-blush/30">
                    {order.items.map((item, idx) => (
                      <tr key={`${item.sku || item.name}-${idx}`}>
                        <td className="py-3 px-4 font-medium text-dark">
                          {item.name}
                        </td>
                        <td className="py-3 px-4 text-xs text-dark-muted">
                          {[item.color, item.size].filter(Boolean).join(" · ") ||
                            "—"}
                        </td>
                        <td className="py-3 px-4 text-xs font-mono text-dark-muted">
                          {item.sku || "—"}
                        </td>
                        <td className="py-3 px-4 text-right text-dark">
                          {item.qty}
                        </td>
                        <td className="py-3 px-4 text-right text-dark">
                          ₦{(item.unitPrice ?? 0).toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right font-medium text-dark">
                          ₦{(item.totalPrice ?? 0).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="px-6 py-4 border-t border-blush/50 bg-cream-light/40 flex flex-col items-end space-y-1 text-sm">
              <div className="flex justify-between w-full max-w-xs text-dark-muted">
                <span>Subtotal</span>
                <span>₦{(order.subtotal ?? 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between w-full max-w-xs text-dark-muted">
                <span>Shipping</span>
                <span>₦{(order.shippingFee ?? 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between w-full max-w-xs font-bold text-dark pt-1 border-t border-blush/40">
                <span>Total</span>
                <span>₦{(order.total ?? 0).toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </FadeInSection>
  );
}
