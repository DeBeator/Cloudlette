"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { FadeInSection } from "@/components/animations/FadeInSection";
import { useToast } from "@/components/ui/toast";
import type { Order } from "@/types";

export const dynamic = "force-dynamic";

const ORDER_STATUS_OPTIONS: Array<{ value: Order["status"]; label: string }> = [
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Paid / Confirmed" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

export default function AdminOrdersPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/orders", {
        credentials: "include",
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          typeof data?.error === "string" ? data.error : "Unable to load orders."
        );
      }
      setOrders(Array.isArray(data?.orders) ? data.orders : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleStatusChange = async (orderId: string, nextStatus: string) => {
    setUpdatingId(orderId);
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          typeof data?.error === "string" ? data.error : "Failed to update status."
        );
      }
      showToast("Status Updated", `Order updated to ${nextStatus}.`);
      await loadOrders();
    } catch (err) {
      showToast(
        "Update Failed",
        err instanceof Error ? err.message : "Failed to update status."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredOrders = orders.filter((o) => {
    if (statusFilter !== "all" && (o.status || "pending").toLowerCase() !== statusFilter) {
      return false;
    }
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      (o.orderNumber || o.id).toLowerCase().includes(q) ||
      (o.customer?.name || "").toLowerCase().includes(q) ||
      (o.customer?.email || "").toLowerCase().includes(q)
    );
  });

  return (
    <FadeInSection className="space-y-6">
      <div>
        <span className="text-[11px] font-bold uppercase tracking-[0.25em] text-gold-hover block">
          ORDER FULFILLMENT
        </span>
        <h1 className="font-heading text-3xl font-normal text-dark">
          Orders Management
        </h1>
      </div>

      {!loading && !error && orders.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: "all", label: "All Orders" },
              { id: "pending", label: "Pending" },
              { id: "confirmed", label: "Confirmed" },
              { id: "shipped", label: "Shipped" },
              { id: "delivered", label: "Delivered" },
              { id: "cancelled", label: "Cancelled" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  statusFilter === tab.id
                    ? "bg-dark text-cream border-dark"
                    : "bg-white text-dark border-blush/60 hover:border-gold"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by order ID, customer, or email..."
            aria-label="Search orders"
            className="w-full sm:w-72 rounded-xl border border-blush/60 bg-white px-3.5 py-2 text-base sm:text-xs text-dark focus:outline-none focus:border-gold"
          />
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-3xl p-8 border border-blush/60 shadow-xs space-y-3">
          <div className="h-6 w-48 rounded-lg bg-cream/70 animate-pulse" />
          <div className="h-12 w-full rounded-xl bg-cream/70 animate-pulse" />
          <div className="h-12 w-full rounded-xl bg-cream/70 animate-pulse" />
        </div>
      ) : error ? (
        <div className="bg-white rounded-3xl p-8 border border-blush/60 shadow-xs space-y-3">
          <p className="text-sm text-dark-muted">{error}</p>
          <button
            type="button"
            onClick={loadOrders}
            className="text-xs font-semibold uppercase tracking-wider text-gold-hover underline"
          >
            Try again
          </button>
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-3xl p-8 sm:p-10 border border-blush/60 shadow-xs space-y-2">
          <h2 className="font-heading text-xl font-bold text-dark">
            No Orders Yet
          </h2>
          <p className="text-xs sm:text-sm text-dark-muted font-light">
            Customer orders will appear here once placed.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-blush/60 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-blush/60 bg-cream-light/60 text-[11px] font-bold uppercase tracking-wider text-dark-muted">
                  <th className="py-3.5 px-4">Order</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4">Items</th>
                  <th className="py-3.5 px-4">Total</th>
                  <th className="py-3.5 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blush/40 text-sm">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-cream-light/30">
                    <td className="py-3.5 px-4 font-medium text-dark">
                      <Link
                        href={`/admin/orders/${encodeURIComponent(order.id)}`}
                        className="hover:underline"
                      >
                        #{order.orderNumber || order.id.slice(0, 8)}
                      </Link>
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <div className="font-medium text-dark">
                        {order.customer?.name || "—"}
                      </div>
                      {order.customer?.email && (
                        <div className="text-dark-muted">{order.customer.email}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-dark-muted text-xs">
                      {order.date
                        ? new Date(order.date).toLocaleDateString("en-NG", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })
                        : "—"}
                    </td>
                    <td className="py-3.5 px-4 text-dark-muted">
                      {order.items?.length ?? 0}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-dark">
                      ₦{(order.total ?? 0).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        aria-label={`Status for order ${order.orderNumber || order.id}`}
                        value={order.status || "pending"}
                        disabled={updatingId === order.id}
                        onChange={(e) =>
                          handleStatusChange(order.id, e.target.value)
                        }
                        className="rounded-xl border border-blush/60 bg-white px-3 py-1.5 text-xs font-medium text-dark focus:outline-none focus:border-gold"
                      >
                        {ORDER_STATUS_OPTIONS.map((s) => (
                          <option key={s.value} value={s.value}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </FadeInSection>
  );
}
