"use client";

import { FadeInSection } from "@/components/animations/FadeInSection";

export const dynamic = "force-dynamic";

export default function AdminOverviewPage() {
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
      <div className="bg-white rounded-3xl p-8 sm:p-10 border border-blush/60 shadow-xs space-y-3">
        <h2 className="font-heading text-xl font-bold text-dark">
          Dashboard Stats Not Available Yet
        </h2>
        <p className="text-xs sm:text-sm text-dark-muted font-light leading-relaxed">
          Admin dashboard statistics and order summaries are not available on the backend yet. Use Products, Stock, and Shipping Zones in the sidebar to manage your catalog.
        </p>
      </div>
    </FadeInSection>
  );
}
