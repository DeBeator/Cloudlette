"use client";

import Link from "next/link";
import { FadeInSection } from "@/components/animations/FadeInSection";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default function AdminOrderDetailPage() {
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
      <div className="bg-white rounded-3xl p-8 sm:p-10 border border-blush/60 shadow-xs space-y-3">
        <h1 className="font-heading text-2xl font-bold text-dark">
          Admin Order Details Not Available Yet
        </h1>
        <p className="text-xs sm:text-sm text-dark-muted font-light leading-relaxed">
          Administrative order management endpoints are not available on the backend yet.
        </p>
        <Button asChild variant="goldOutline" className="rounded-full px-6 text-xs uppercase tracking-wider">
          <Link href="/admin/products">Manage Products</Link>
        </Button>
      </div>
    </FadeInSection>
  );
}
