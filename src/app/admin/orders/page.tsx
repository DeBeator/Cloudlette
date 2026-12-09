"use client";

import { FadeInSection } from "@/components/animations/FadeInSection";

export const dynamic = "force-dynamic";

export default function AdminOrdersPage() {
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
      <div className="bg-white rounded-3xl p-8 sm:p-10 border border-blush/60 shadow-xs space-y-3">
        <h2 className="font-heading text-xl font-bold text-dark">
          Admin Orders Not Available Yet
        </h2>
        <p className="text-xs sm:text-sm text-dark-muted font-light leading-relaxed">
          The admin orders list endpoint is not available on the backend yet.
        </p>
      </div>
    </FadeInSection>
  );
}
