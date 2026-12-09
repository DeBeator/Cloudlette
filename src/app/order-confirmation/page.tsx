"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { FadeInSection } from "@/components/animations/FadeInSection";
import { USE_MOCK } from "@/api/config";
import { useCartStore } from "@/store/useCartStore";
import { formatPrice } from "@/lib/format";
import {
  CheckCircle2,
  Clock,
  XCircle,
  ShoppingBag,
  MapPin,
  Loader2,
} from "lucide-react";

export const dynamic = "force-dynamic";

type VerificationState = "loading" | "success" | "pending" | "failed" | "missing";

function OrderConfirmationContent() {
  const shouldReduceMotion = useReducedMotion();
  const searchParams = useSearchParams();
  const clearCart = useCartStore((state) => state.clearCart);

  const reference =
    searchParams?.get("reference") || searchParams?.get("trxref") || "";

  const [state, setState] = useState<VerificationState>(
    USE_MOCK ? "pending" : reference ? "loading" : "missing"
  );
  const [orderId, setOrderId] = useState<string | null>(null);
  const [amount, setAmount] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (USE_MOCK) return;
    if (!reference) {
      setState("missing");
      return;
    }

    let cancelled = false;
    setState("loading");

    fetch(`/api/payment/verify/${encodeURIComponent(reference)}`)
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (cancelled) return;

        if (!res.ok) {
          setState("failed");
          setMessage(data?.error || "Payment verification failed.");
          return;
        }

        const verifiedStatus = data?.status;
        setOrderId(typeof data?.orderId === "string" ? data.orderId : null);
        setAmount(typeof data?.amount === "number" ? data.amount : null);
        setMessage(typeof data?.message === "string" ? data.message : null);

        if (verifiedStatus === "success") {
          setState("success");
          clearCart();
        } else if (verifiedStatus === "pending") {
          setState("pending");
        } else {
          setState("failed");
        }
      })
      .catch(() => {
        if (cancelled) return;
        setState("failed");
        setMessage("Unable to verify payment right now.");
      });

    return () => {
      cancelled = true;
    };
  }, [reference, clearCart]);

  if (USE_MOCK) {
    return (
      <FadeInSection className="bg-cream/30 min-h-[calc(100vh-140px)] py-12 sm:py-16 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
        <div className="max-w-2xl w-full mx-auto text-center space-y-8">
          <div className="flex justify-center">
            <motion.div
              initial={shouldReduceMotion ? { opacity: 0 } : { scale: 0, opacity: 0 }}
              animate={shouldReduceMotion ? { opacity: 1 } : { scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.1 }}
              className="w-20 h-20 rounded-full bg-gold/15 border-2 border-gold/40 flex items-center justify-center text-gold shadow-sm"
            >
              <CheckCircle2 className="w-12 h-12 stroke-[2]" />
            </motion.div>
          </div>

          <div className="space-y-3">
            <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-normal text-dark tracking-tight">
              Order confirmation pending
            </h1>
            <p className="text-dark-muted text-xs sm:text-sm font-light leading-relaxed max-w-lg mx-auto">
              A verified order confirmation will appear here only after the backend creates an order and confirms payment. This page does not treat URL values or browser cart data as proof of an order.
            </p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.25 }}
            className="bg-white rounded-3xl p-6 sm:p-8 border border-blush/60 shadow-sm text-left space-y-6"
          >
            <div className="flex items-center justify-between border-b border-blush/40 pb-3">
              <h2 className="font-heading text-xl font-normal text-dark">
                What happens next
              </h2>
              <span className="text-xs font-semibold text-dark-muted">
                Backend integration pending
              </span>
            </div>

            <p className="text-sm leading-relaxed text-dark-muted">
              Delivery fees vary by location. Lagos delivery is ₦2,000–₦7,000, interstate delivery is ₦5,000–₦7,000, and Berger Park pickup has a ₦1,000 handling fee paid directly to the storekeeper.
            </p>

            <div className="p-4 bg-cream-light rounded-2xl border border-blush/50 flex items-center space-x-3 text-xs">
              <MapPin className="h-5 w-5 text-gold flex-shrink-0" />
              <p className="text-dark-muted font-light">
                Final delivery and pickup details are confirmed before an order is completed.
              </p>
            </div>
          </motion.div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <Button
              asChild
              variant="goldOutline"
              className="w-full sm:w-auto rounded-full px-8 py-3.5 text-xs uppercase tracking-wider font-semibold"
            >
              <Link href="/orders">View My Orders</Link>
            </Button>

            <Button
              asChild
              className="w-full sm:w-auto rounded-full bg-gold hover:bg-gold-hover text-dark px-8 py-3.5 text-xs uppercase tracking-wider font-semibold shadow-md"
            >
              <Link href="/shop" className="inline-flex items-center space-x-2">
                <ShoppingBag className="h-4 w-4" />
                <span>Continue Shopping</span>
              </Link>
            </Button>
          </div>
        </div>
      </FadeInSection>
    );
  }

  return (
    <FadeInSection className="bg-cream/30 min-h-[calc(100vh-140px)] py-12 sm:py-16 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
      <div className="max-w-2xl w-full mx-auto text-center space-y-8">
        <div className="flex justify-center">
          {state === "loading" ? (
            <div className="w-20 h-20 rounded-full bg-gold/15 border-2 border-gold/40 flex items-center justify-center text-gold shadow-sm">
              <Loader2 className="w-10 h-10 animate-spin" />
            </div>
          ) : state === "success" ? (
            <motion.div
              initial={shouldReduceMotion ? { opacity: 0 } : { scale: 0, opacity: 0 }}
              animate={shouldReduceMotion ? { opacity: 1 } : { scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.1 }}
              className="w-20 h-20 rounded-full bg-emerald-50 border-2 border-emerald-200 flex items-center justify-center text-emerald-700 shadow-sm"
            >
              <CheckCircle2 className="w-12 h-12 stroke-[2]" />
            </motion.div>
          ) : state === "pending" ? (
            <div className="w-20 h-20 rounded-full bg-amber-50 border-2 border-amber-200 flex items-center justify-center text-amber-700 shadow-sm">
              <Clock className="w-12 h-12 stroke-[2]" />
            </div>
          ) : (
            <div className="w-20 h-20 rounded-full bg-rose-50 border-2 border-rose-200 flex items-center justify-center text-rose-700 shadow-sm">
              <XCircle className="w-12 h-12 stroke-[2]" />
            </div>
          )}
        </div>

        <div className="space-y-3">
          <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-normal text-dark tracking-tight">
            {state === "loading"
              ? "Verifying Payment..."
              : state === "success"
                ? "Payment Confirmed"
                : state === "pending"
                  ? "Payment Pending"
                  : state === "missing"
                    ? "No Payment Reference Found"
                    : "Payment Verification Failed"}
          </h1>
          <p className="text-dark-muted text-xs sm:text-sm font-light leading-relaxed max-w-lg mx-auto">
            {state === "loading"
              ? "Please wait while we confirm your transaction with the backend."
              : state === "success"
                ? "Thank you for your order. Your payment has been verified and your order is confirmed."
                : state === "pending"
                  ? "Your payment is still being processed. You can refresh this page in a moment to check again."
                  : state === "missing"
                    ? "We could not find a payment reference in the URL."
                    : message || "We could not verify this payment. Please contact support if you were debited."}
          </p>
        </div>

        {reference && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-blush/60 shadow-sm text-left space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-dark-muted uppercase tracking-wider font-semibold">
                Reference
              </span>
              <span className="font-mono font-bold text-dark">{reference}</span>
            </div>
            {orderId && (
              <div className="flex items-center justify-between text-xs">
                <span className="text-dark-muted uppercase tracking-wider font-semibold">
                  Order ID
                </span>
                <span className="font-mono font-bold text-dark">{orderId}</span>
              </div>
            )}
            {amount !== null && (
              <div className="flex items-center justify-between text-xs">
                <span className="text-dark-muted uppercase tracking-wider font-semibold">
                  Amount
                </span>
                <span className="font-mono font-bold text-dark">{formatPrice(amount)}</span>
              </div>
            )}
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
          {orderId && (
            <Button
              asChild
              variant="goldOutline"
              className="w-full sm:w-auto rounded-full px-8 py-3.5 text-xs uppercase tracking-wider font-semibold"
            >
              <Link href={`/orders/${orderId}`}>View Order</Link>
            </Button>
          )}
          <Button
            asChild
            variant="goldOutline"
            className="w-full sm:w-auto rounded-full px-8 py-3.5 text-xs uppercase tracking-wider font-semibold"
          >
            <Link href="/orders">View My Orders</Link>
          </Button>
          <Button
            asChild
            className="w-full sm:w-auto rounded-full bg-gold hover:bg-gold-hover text-dark px-8 py-3.5 text-xs uppercase tracking-wider font-semibold shadow-md"
          >
            <Link href="/shop" className="inline-flex items-center space-x-2">
              <ShoppingBag className="h-4 w-4" />
              <span>Continue Shopping</span>
            </Link>
          </Button>
        </div>
      </div>
    </FadeInSection>
  );
}

export default function OrderConfirmationPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="flex flex-col items-center space-y-3">
            <div className="w-8 h-8 border-2 border-gold border-t-transparent rounded-full animate-spin" />
            <p className="text-xs text-dark-muted font-medium">Loading confirmation...</p>
          </div>
        </div>
      }
    >
      <OrderConfirmationContent />
    </Suspense>
  );
}
