"use client";;
import { use } from "react";

import Link from "next/link";
import Image from "next/image";
import { useRequireAuth } from "@/lib/withAuth";
import { formatDate, formatPrice } from "@/lib/format";
import { useOrder } from "@/hooks/useOrder";
import type { Order } from "@/types";
import { StatusBadge } from "@/components/account/StatusBadge";
import { FadeInSection } from "@/components/animations/FadeInSection";
import { Button } from "@/components/ui/button";
import { ArrowLeft, MapPin, Truck, Check, AlertTriangle, Loader2, ShoppingBag } from "lucide-react";

export const dynamic = "force-dynamic";

// 4-Step Visual Order Progress Stepper
function OrderTimelineStepper({ status }: { status: Order["status"] }) {
  const steps = [
    { key: "placed", label: "Order Placed" },
    { key: "confirmed", label: "Confirmed" },
    { key: "shipped", label: "Shipped" },
    { key: "delivered", label: "Delivered" },
  ];

  const getActiveStepIndex = (st: Order["status"]): number => {
    switch (st) {
      case "pending":
        return 0; // Order Placed
      case "confirmed":
        return 1; // Confirmed
      case "shipped":
        return 2; // Shipped
      case "delivered":
        return 3; // Delivered
      case "cancelled":
        return 0;
      default:
        return 0;
    }
  };

  const activeIndex = getActiveStepIndex(status);
  const isCancelled = status === "cancelled";

  return (
    <div className="space-y-4 pt-2">
      <p className="text-xs font-semibold uppercase tracking-wider text-dark block">
        Order Progress Tracker
      </p>

      {/* Horizontal Stepper */}
      <div className="relative flex items-center justify-between w-full">
        {/* Background Connecting Line */}
        <div className="absolute top-4 left-4 right-4 h-0.5 bg-blush/40 -z-0" />

        {/* Active Progress Line */}
        {!isCancelled && (
          <div
            className="absolute top-4 left-4 h-0.5 bg-gold transition-all duration-500 -z-0"
            style={{
              width: `${(activeIndex / (steps.length - 1)) * 90}%`,
            }}
          />
        )}

        {steps.map((step, idx) => {
          const isCompleted = !isCancelled && idx <= activeIndex;
          const isCurrent = !isCancelled && idx === activeIndex;

          return (
            <div key={step.key} className="relative z-10 flex flex-col items-center space-y-2">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                  isCompleted
                    ? "bg-gold text-cream ring-2 ring-gold/40 shadow-xs"
                    : "bg-white text-dark-muted border-2 border-blush/60"
                }`}
              >
                {isCompleted ? <Check className="h-4 w-4 stroke-[2.5]" /> : idx + 1}
              </div>
              <span
                className={`text-[10px] sm:text-xs font-medium text-center ${
                  isCurrent ? "font-bold text-dark" : "text-dark-muted"
                }`}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>

      {isCancelled && (
        <p className="text-xs text-rose-600 font-medium bg-rose-50 p-2.5 rounded-xl border border-rose-200 text-center">
          This order was cancelled.
        </p>
      )}
    </div>
  );
}

export default function OrderDetailPage(
  props: {
    params: Promise<{ id: string }>;
  }
) {
  const params = use(props.params);
  useRequireAuth();

  const { data: liveOrder, loading: liveLoading, error: liveError } = useOrder(params.id);

  const order = liveOrder
    ? {
        id: liveOrder.id,
        orderNumber: liveOrder.orderNumber || liveOrder.id,
        date: liveOrder.date,
        status: liveOrder.status,
        deliveryType: liveOrder.deliveryType,
        shippingZoneName: liveOrder.shippingZoneName,
        estimatedDelivery: liveOrder.estimatedDelivery,
        address: liveOrder.address || "",
        subtotal: liveOrder.subtotal,
        shippingFee: liveOrder.shippingFee,
        total: liveOrder.total,
        items: liveOrder.items.map((item, idx) => ({
          id: `${item.sku || item.name}-${idx}`,
          name: item.name,
          image: item.image || "",
          color: item.color,
          size: item.size,
          quantity: item.qty,
          price: item.unitPrice,
        })),
      }
    : undefined;

  if (liveLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-gold" />
      </div>
    );
  }

  if (liveError) {
    return (
      <FadeInSection className="max-w-4xl mx-auto px-4 py-20 text-center">
        <div className="bg-white rounded-3xl p-10 border border-blush/60 shadow-sm max-w-md mx-auto space-y-4">
          <AlertTriangle className="h-12 w-12 text-gold mx-auto" />
          <h1 className="font-heading text-2xl font-normal text-dark">Unable to Load Order</h1>
          <p className="text-xs text-dark-muted font-light">
            We&apos;re having trouble loading this. Please try again.
          </p>
          <Button asChild variant="goldOutline" className="rounded-full px-6 text-xs uppercase tracking-wider">
            <Link href="/orders" className="inline-flex items-center space-x-2">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to My Orders</span>
            </Link>
          </Button>
        </div>
      </FadeInSection>
    );
  }

  if (!order) {
    return (
      <FadeInSection className="max-w-4xl mx-auto px-4 py-20 text-center">
        <div className="bg-white rounded-3xl p-10 border border-blush/60 shadow-sm max-w-md mx-auto space-y-4">
          <AlertTriangle className="h-12 w-12 text-gold mx-auto" />
          <h1 className="font-heading text-2xl font-normal text-dark">Order Not Found</h1>
          <p className="text-xs text-dark-muted font-light">
            The requested order ID could not be located in your history.
          </p>
          <Button asChild variant="goldOutline" className="rounded-full px-6 text-xs uppercase tracking-wider">
            <Link href="/orders" className="inline-flex items-center space-x-2">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to My Orders</span>
            </Link>
          </Button>
        </div>
      </FadeInSection>
    );
  }

  return (
    <FadeInSection className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-14 space-y-6">
      {/* Back Link */}
      <div>
        <Link
          href="/orders"
          className="inline-flex items-center text-xs font-semibold uppercase tracking-wider text-dark-muted hover:text-gold transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5 mr-1" />
          Back to My Orders
        </Link>
      </div>

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-blush/40">
        <div className="space-y-1">
          <div className="flex items-center space-x-3">
            <span className="bg-gold/15 text-gold-hover font-mono px-3.5 py-1 rounded-full text-sm font-bold border border-gold/30">
              {order.id}
            </span>
            <StatusBadge status={order.status} />
          </div>
          <p className="text-xs text-dark-muted">
            Placed on {formatDate(order.date)}
          </p>
        </div>

        <div className="text-right">
          <span className="text-xs text-dark-muted block">Total Paid</span>
          <span className="font-heading text-2xl font-bold text-gold-hover font-mono">
            {formatPrice(order.total)}
          </span>
        </div>
      </div>

      {/* 2-Column Grid (Desktop: Items left, Info & Timeline right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Items Ordered */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-blush/60 shadow-xs space-y-6">
            <h2 className="font-heading text-xl font-normal text-dark border-b border-blush/40 pb-3">
              Items Ordered ({order.items.length})
            </h2>

            <div className="space-y-4">
              {order.items.map((item) => (
                <div key={item.id} className="flex items-center space-x-4">
                  <div className="relative w-16 h-20 bg-cream-light rounded-xl overflow-hidden flex-shrink-0 border border-blush/40">
                    {item.image ? (
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-dark-muted">
                        <ShoppingBag className="w-5 h-5 opacity-40" aria-hidden="true" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-heading text-sm font-semibold text-dark truncate">
                      {item.name}
                    </h3>
                    <p className="text-xs text-dark-muted">
                      {item.color} {item.size ? `• Size ${item.size}` : ""}
                    </p>
                    <p className="text-xs text-dark-muted font-mono mt-0.5">
                      Qty: {item.quantity} × {formatPrice(item.price)}
                    </p>
                  </div>
                  <p className="font-bold text-sm text-dark font-mono">
                    {formatPrice(item.price * item.quantity)}
                  </p>
                </div>
              ))}
            </div>

            {/* Price Calculations */}
            <div className="space-y-2.5 border-t border-blush/40 pt-4 text-xs">
              <div className="flex justify-between text-dark-muted">
                <span>Subtotal</span>
                <span className="font-semibold text-dark">{formatPrice(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-dark-muted">
                <span>
                  Shipping Fee (
                  {order.shippingZoneName ||
                    (order.deliveryType === "pickup" ? "Pickup" : "Delivery")}
                  )
                </span>
                <span className="font-semibold text-dark">{formatPrice(order.shippingFee)}</span>
              </div>
              <div className="flex justify-between items-baseline border-t border-blush/60 pt-3 text-sm">
                <span className="font-bold text-dark uppercase tracking-wider">
                  Total
                </span>
                <span className="font-heading text-xl font-bold text-gold-hover">
                  {formatPrice(order.total)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Order Info & Timeline Tracker */}
        <div className="lg:col-span-5 space-y-6">
          {/* Order Info & Delivery Notice */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-blush/60 shadow-xs space-y-6">
            <h2 className="font-heading text-xl font-normal text-dark border-b border-blush/40 pb-3">
              Delivery Information
            </h2>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-dark-muted block uppercase font-bold text-[10px] tracking-wider">
                  Method
                </span>
                <span className="font-semibold text-dark">
                  {order.shippingZoneName ||
                    (order.deliveryType === "pickup"
                      ? "Pickup"
                      : "Delivery")}
                </span>
              </div>

              {order.address && (
                <div>
                  <span className="text-dark-muted block uppercase font-bold text-[10px] tracking-wider">
                    Destination Address
                  </span>
                  <span className="text-dark leading-relaxed font-light block mt-0.5">
                    {order.address}
                  </span>
                </div>
              )}
            </div>

            {/* Delivery Estimate Banner */}
            {order.estimatedDelivery && (
              <div className="p-4 bg-cream-light rounded-2xl border border-blush/50 flex items-center space-x-3 text-xs">
                {order.deliveryType === "pickup" ? (
                  <MapPin className="h-5 w-5 text-gold flex-shrink-0" />
                ) : (
                  <Truck className="h-5 w-5 text-gold flex-shrink-0" />
                )}
                <div>
                  <p className="font-bold text-dark uppercase tracking-wider">
                    {order.deliveryType === "pickup"
                      ? `Estimated pickup: ${order.estimatedDelivery}`
                      : `Estimated delivery: ${order.estimatedDelivery}`}
                  </p>
                  {order.shippingZoneName && (
                    <p className="text-dark-muted font-light mt-0.5">
                      {order.shippingZoneName}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Visual Timeline Tracker */}
            <OrderTimelineStepper status={order.status} />
          </div>
        </div>
      </div>
    </FadeInSection>
  );
}
