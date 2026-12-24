"use client";

import { useState } from "react";
import Link from "next/link";
import { FadeInSection } from "@/components/animations/FadeInSection";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthStore } from "@/store/useAuthStore";
import type { Order } from "@/types";

export const dynamic = "force-dynamic";

const STEPS: Array<{ key: Order["status"]; label: string }> = [
  { key: "pending", label: "Pending" },
  { key: "confirmed", label: "Paid / Confirmed" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
];

export default function TrackOrderPage() {
  const { user } = useAuthStore();
  const [orderQuery, setOrderQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<Order | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = orderQuery.trim().replace(/^#/, "").toLowerCase();
    if (!cleaned) {
      setError("Enter your order number (e.g. CLD-1007).");
      return;
    }

    setLoading(true);
    setError(null);
    setOrder(null);

    try {
      const res = await fetch("/api/orders", {
        credentials: "include",
        cache: "no-store",
      });
      const data = await res.json().catch(() => []);
      if (!res.ok) {
        throw new Error(
          typeof data?.error === "string" ? data.error : "Unable to look up order."
        );
      }

      const list = Array.isArray(data) ? (data as Order[]) : [];
      const found = list.find(
        (o) =>
          (o.orderNumber || "").replace(/^#/, "").toLowerCase() === cleaned ||
          o.id.toLowerCase() === cleaned
      );

      if (!found) {
        setError("No order found with that number on your account.");
        return;
      }

      setOrder(found);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to look up order.");
    } finally {
      setLoading(false);
    }
  };

  const activeStepIdx = order
    ? Math.max(
        0,
        STEPS.findIndex((s) => s.key === order.status)
      )
    : 0;

  return (
    <FadeInSection className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
      <div className="space-y-2 text-center">
        <span className="text-[11px] font-bold uppercase tracking-[0.25em] text-gold-hover block">
          ORDER STATUS
        </span>
        <h1 className="font-heading text-3xl sm:text-4xl font-normal text-dark">
          Track Your Order
        </h1>
        <p className="text-sm text-dark-muted max-w-md mx-auto">
          Enter your order number to check the current status of your delivery.
        </p>
      </div>

      {!user ? (
        <div className="bg-white rounded-3xl p-8 border border-blush/60 shadow-xs text-center space-y-4">
          <p className="text-sm text-dark-muted">
            Please sign in to track your orders.
          </p>
          <Button asChild className="rounded-full px-8">
            <Link href="/login?next=/track-order">Sign In to Track Order</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          <form
            onSubmit={handleTrack}
            className="bg-white rounded-3xl p-6 sm:p-8 border border-blush/60 shadow-xs flex flex-col sm:flex-row gap-3"
          >
            <Input
              type="text"
              value={orderQuery}
              onChange={(e) => setOrderQuery(e.target.value)}
              placeholder="Order number (e.g. CLD-1007)"
              aria-label="Order number"
              className="flex-1 bg-white border-blush/60 focus:border-gold rounded-xl py-3 px-4 text-base sm:text-sm"
            />
            <Button
              type="submit"
              disabled={loading}
              className="rounded-xl px-6 py-3 shrink-0"
            >
              {loading ? "Checking..." : "Track Order"}
            </Button>
          </form>

          {error && (
            <div className="bg-white rounded-2xl p-4 border border-blush/60 text-sm text-dark-muted">
              {error}
            </div>
          )}

          {order && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-blush/60 shadow-xs space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-gold-hover block">
                    ORDER #{order.orderNumber || order.id.slice(0, 8)}
                  </span>
                  <p className="text-xs text-dark-muted mt-1">
                    Placed on{" "}
                    {order.date
                      ? new Date(order.date).toLocaleDateString("en-NG", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })
                      : "—"}
                  </p>
                </div>
                <Link
                  href={`/orders/${encodeURIComponent(order.id)}`}
                  className="text-xs font-semibold uppercase tracking-wider text-gold-hover underline"
                >
                  View Full Details
                </Link>
              </div>

              {order.status === "cancelled" ? (
                <div className="rounded-2xl bg-cream-light p-4 text-sm text-dark">
                  This order was cancelled.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {STEPS.map((step, idx) => {
                    const reached = idx <= activeStepIdx;
                    return (
                      <div
                        key={step.key}
                        className={`rounded-2xl border p-3 text-center ${
                          reached
                            ? "border-dark bg-cream-light text-dark"
                            : "border-blush/50 bg-white text-dark-muted"
                        }`}
                      >
                        <div className="text-xs font-bold">{step.label}</div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="border-t border-blush/40 pt-4 flex items-center justify-between text-sm">
                <span className="text-dark-muted">
                  {order.items?.length ?? 0} item(s)
                </span>
                <span className="font-bold text-dark">
                  Total: ₦{(order.total ?? 0).toLocaleString()}
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </FadeInSection>
  );
}
