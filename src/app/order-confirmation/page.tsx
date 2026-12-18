"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { FadeInSection } from "@/components/animations/FadeInSection";
import { useCartStore } from "@/store/useCartStore";
import { formatPrice } from "@/lib/format";
import {
  CheckCircle2,
  Clock,
  XCircle,
  ShoppingBag,
  Loader2,
  RefreshCw,
} from "lucide-react";

export const dynamic = "force-dynamic";

type VerificationState = "loading" | "success" | "pending" | "failed" | "missing";

const POLL_INTERVAL_MS = 5000;
const POLL_TIMEOUT_MS = 60000;

function clearSavedCheckoutOrderIds() {
  if (typeof window === "undefined") return;
  try {
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const key = sessionStorage.key(i);
      if (key && key.startsWith("cl_pending_order:")) {
        sessionStorage.removeItem(key);
      }
    }
  } catch {
    // Ignore storage errors
  }
}

function OrderConfirmationContent() {
  const shouldReduceMotion = useReducedMotion();
  const searchParams = useSearchParams();
  const clearCart = useCartStore((state) => state.clearCart);

  const reference =
    searchParams?.get("reference") || searchParams?.get("trxref") || "";

  const [state, setState] = useState<VerificationState>(
    reference ? "loading" : "missing"
  );
  const [orderId, setOrderId] = useState<string | null>(null);
  const [amount, setAmount] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pollingTimedOut, setPollingTimedOut] = useState(false);
  const [checking, setChecking] = useState(false);
  const pollStartedAtRef = useRef<number | null>(null);

  const verifyOnce = useCallback(async (): Promise<VerificationState> => {
    if (!reference) {
      setState("missing");
      return "missing";
    }

    setChecking(true);
    try {
      const res = await fetch(
        `/api/payment/verify/${encodeURIComponent(reference)}`,
        { cache: "no-store" }
      );
      const data = await res.json().catch(() => null);

      if (!res.ok) {
        setState("failed");
        setMessage(data?.error || "Payment verification failed.");
        return "failed";
      }

      const verifiedStatus = data?.status;
      setOrderId(typeof data?.orderId === "string" ? data.orderId : null);
      setAmount(typeof data?.amount === "number" ? data.amount : null);
      setMessage(typeof data?.message === "string" ? data.message : null);

      if (verifiedStatus === "success") {
        setState("success");
        setPollingTimedOut(false);
        clearSavedCheckoutOrderIds();
        clearCart();
        return "success";
      }
      if (verifiedStatus === "pending") {
        setState("pending");
        return "pending";
      }

      setState("failed");
      return "failed";
    } catch {
      setState("failed");
      setMessage("Unable to verify payment right now.");
      return "failed";
    } finally {
      setChecking(false);
    }
  }, [reference, clearCart]);

  useEffect(() => {
    if (!reference) {
      setState("missing");
      return;
    }

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    pollStartedAtRef.current = Date.now();
    setPollingTimedOut(false);
    setState("loading");

    const run = async () => {
      const result = await verifyOnce();
      if (cancelled || result !== "pending") return;

      const elapsed = Date.now() - (pollStartedAtRef.current ?? Date.now());
      if (elapsed >= POLL_TIMEOUT_MS) {
        setPollingTimedOut(true);
        return;
      }

      timer = setTimeout(() => {
        if (!cancelled) void run();
      }, POLL_INTERVAL_MS);
    };

    void run();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [reference, verifyOnce]);

  return (
    <FadeInSection className="bg-cream/30 min-h-[calc(100dvh-140px)] py-12 sm:py-16 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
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
                  ? "Pending"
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
                  ? pollingTimedOut
                    ? `We haven't received confirmation yet. If you were charged, contact us with this reference: ${reference}`
                    : "Your payment is still pending confirmation. Checking again automatically..."
                  : state === "missing"
                    ? "We could not find a payment reference in the URL."
                    : message || "We could not verify this payment. Please contact support if you were debited."}
          </p>
        </div>

        {state === "pending" && (
          <div>
            <Button
              type="button"
              variant="goldOutline"
              disabled={checking}
              onClick={() => {
                pollStartedAtRef.current = Date.now();
                setPollingTimedOut(false);
                void verifyOnce();
              }}
              className="rounded-full px-6 py-3 text-xs uppercase tracking-wider font-semibold inline-flex items-center space-x-2"
            >
              {checking ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              <span>{checking ? "Checking..." : "Check again"}</span>
            </Button>
          </div>
        )}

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
            className="w-full sm:w-auto rounded-full bg-gold hover:bg-gold-hover text-cream px-8 py-3.5 text-xs uppercase tracking-wider font-semibold shadow-md"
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
