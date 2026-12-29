"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { FadeInSection } from "@/components/animations/FadeInSection";
import { useToast } from "@/components/ui/toast";
import { ArrowLeft, Printer, X } from "lucide-react";
import type { Order } from "@/types";

export const dynamic = "force-dynamic";

const ORDER_STATUS_OPTIONS: Array<{ value: Order["status"]; label: string }> = [
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Paid / Confirmed" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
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
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [paperSize, setPaperSize] = useState<"a4" | "80mm" | "58mm">("a4");

  const handlePrintReceipt = (size: "a4" | "80mm" | "58mm") => {
    if (!order) return;
    const widthCss =
      size === "a4" ? "210mm" : size === "80mm" ? "80mm" : "58mm";
    const fontSize = size === "58mm" ? "11px" : size === "80mm" ? "12px" : "13px";
    const padding = size === "a4" ? "24px" : "10px";

    const itemsRows = (order.items || [])
      .map(
        (item) => `
        <tr>
          <td style="padding:6px 0;border-bottom:1px dashed #ccc;">
            <strong>${item.name}</strong>
            ${[item.color, item.size].filter(Boolean).length ? `<br/><span style="font-size:0.85em;color:#555;">${[item.color, item.size].filter(Boolean).join(" · ")}</span>` : ""}
          </td>
          <td style="padding:6px 4px;border-bottom:1px dashed #ccc;text-align:center;">${item.qty}</td>
          <td style="padding:6px 0;border-bottom:1px dashed #ccc;text-align:right;">₦${(item.totalPrice ?? 0).toLocaleString()}</td>
        </tr>`
      )
      .join("");

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Receipt #${order.orderNumber || order.id.slice(0, 8)}</title>
  <style>
    @page { size: ${size === "a4" ? "A4" : `${widthCss} auto`}; margin: ${size === "a4" ? "12mm" : "4mm"}; }
    body { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; color: #1E1815; margin: 0; padding: ${padding}; max-width: ${widthCss}; font-size: ${fontSize}; line-height: 1.45; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 10px; }
    .brand { font-size: 1.25em; font-weight: 700; }
    .muted { color: #666; font-size: 0.9em; }
    .divider { border-top: 1px dashed #999; margin: 10px 0; }
    table { width: 100%; border-collapse: collapse; }
    th { text-align: left; border-bottom: 2px solid #1E1815; padding: 6px 0; font-size: 0.9em; }
    .totals { margin-top: 10px; }
    .totals-row { display: flex; justify-content: space-between; padding: 3px 0; }
    .total-final { border-top: 2px solid #1E1815; margin-top: 6px; padding-top: 6px; font-weight: 700; font-size: 1.15em; }
    .footer { text-align: center; margin-top: 16px; color: #666; font-size: 0.85em; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">Cloudlette</div>
      <div class="muted">Order #${order.orderNumber || order.id.slice(0, 8)} · ${order.status || "Pending"}</div>
    </div>
    <div class="muted" style="text-align:right;">
      ${order.date ? new Date(order.date).toLocaleString("en-NG", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : ""}
    </div>
  </div>
  <div class="divider"></div>
  <div style="margin-bottom:10px;">
    <div class="muted" style="font-weight:700;letter-spacing:0.05em;">DELIVER TO</div>
    <div><strong>${order.customer?.name || "—"}</strong></div>
    ${order.customer?.phone ? `<div>${order.customer.phone}</div>` : ""}
    ${order.customer?.email ? `<div class="muted">${order.customer.email}</div>` : ""}
    <div>${order.deliveryType === "pickup" ? order.shippingZoneName || order.address || "Pick up at Berger park in Lagos" : order.address || order.shippingZoneName || "—"}</div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Item</th>
        <th style="text-align:center;">Qty</th>
        <th style="text-align:right;">Amount</th>
      </tr>
    </thead>
    <tbody>${itemsRows}</tbody>
  </table>
  <div class="totals">
    <div class="totals-row"><span>Subtotal</span><span>₦${(order.subtotal ?? 0).toLocaleString()}</span></div>
    <div class="totals-row"><span>Delivery fee</span><span>₦${(order.shippingFee ?? 0).toLocaleString()}</span></div>
    <div class="totals-row total-final"><span>Total</span><span>₦${(order.total ?? 0).toLocaleString()}</span></div>
  </div>
  <div class="footer">Thank you for your order — Cloudlette</div>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`;

    const win = window.open("", "_blank", "width=800,height=900");
    if (!win) {
      showToast("Popup Blocked", "Please allow popups to print the receipt.");
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
    setPrintModalOpen(false);
  };

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(id)}`, {
        credentials: "include",
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.order) {
        setOrder(data.order as Order);
        return;
      }
      const listRes = await fetch("/api/admin/orders", {
        credentials: "include",
        cache: "no-store",
      });
      const listData = await listRes.json().catch(() => ({}));
      if (!listRes.ok) {
        throw new Error(
          typeof listData?.error === "string"
            ? listData.error
            : "Unable to load order."
        );
      }
      const list = Array.isArray(listData?.orders)
        ? (listData.orders as Order[])
        : [];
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

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setPrintModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-blush/60 bg-white px-3.5 py-2 text-xs font-semibold text-dark hover:border-gold transition-colors"
              >
                <Printer className="h-3.5 w-3.5" />
                Print Order
              </button>
              <label
                htmlFor="order-status"
                className="text-xs font-semibold uppercase tracking-wider text-dark-muted"
              >
                Status
              </label>
              <select
                id="order-status"
                value={order.status || "pending"}
                disabled={updatingStatus}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="rounded-xl border border-blush/60 bg-white px-3 py-2 text-xs font-medium text-dark focus:outline-none focus:border-gold"
              >
                {ORDER_STATUS_OPTIONS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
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
              <p className="text-sm text-dark">
                {order.deliveryType === "pickup"
                  ? order.shippingZoneName || order.address || "Pick up at Berger park in Lagos"
                  : order.address || order.shippingZoneName || "—"}
              </p>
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
                          <div className="flex items-center gap-3">
                            {item.image && (
                              <img
                                src={item.image}
                                alt={item.name}
                                className="w-10 h-10 rounded-lg object-cover border border-blush/60 shrink-0"
                              />
                            )}
                            <span>{item.name}</span>
                          </div>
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

      {printModalOpen && order && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 border border-blush/60 shadow-xl space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-xl text-dark">
                Print order #{order.orderNumber || order.id.slice(0, 8)}
              </h2>
              <button
                type="button"
                onClick={() => setPrintModalOpen(false)}
                aria-label="Close print dialog"
                className="p-1 text-dark-muted hover:text-dark"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {[
                { id: "a4" as const, title: "A4 / Letter", sub: "Office printer" },
                { id: "80mm" as const, title: "80mm receipt", sub: "POS printer" },
                { id: "58mm" as const, title: "58mm receipt", sub: "Small printer" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPaperSize(opt.id)}
                  className={`rounded-2xl border p-3 text-center transition-colors ${
                    paperSize === opt.id
                      ? "border-dark bg-cream-light text-dark"
                      : "border-blush/60 bg-white text-dark-muted hover:border-gold"
                  }`}
                >
                  <div className="text-xs font-bold text-dark">{opt.title}</div>
                  <div className="text-[11px] text-dark-muted mt-0.5">
                    {opt.sub}
                  </div>
                </button>
              ))}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPrintModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-blush/60 text-xs font-semibold text-dark"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handlePrintReceipt(paperSize)}
                className="px-4 py-2 rounded-xl bg-dark text-cream text-xs font-semibold"
              >
                Print Receipt
              </button>
            </div>
          </div>
        </div>
      )}
    </FadeInSection>
  );
}
