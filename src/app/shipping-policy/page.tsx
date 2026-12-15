import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Truck, MapPin, Globe, RotateCcw } from "lucide-react";
import {
  DELIVERY_AREAS_AND_RATES_NOTE,
  RETURN_WINDOW,
  SHIPPING_PROCESSING_TIME,
} from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Shipping & Delivery Policy",
  description:
    "Delivery timelines for Lagos, interstate Nigeria, Berger Park pickup, and international destinations at Cloudlette.",
};

export default function ShippingPolicyPage() {
  return (
    <div className="w-full px-4 sm:px-8 lg:px-16 py-10 sm:py-16">
      <div className="max-w-3xl mx-auto space-y-8">
        <Link
          href="/"
          className="inline-flex items-center text-xs font-semibold uppercase tracking-wider text-dark-muted hover:text-gold transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1" />
          Back Home
        </Link>

        <div className="space-y-3">
          <span className="text-xs font-bold uppercase tracking-[0.25em] text-gold block">
            DELIVERY INFORMATION
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-bold text-dark">
            Shipping &amp; Delivery Policy
          </h1>
        </div>

        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-blush/60 shadow-xs space-y-6 text-sm text-dark-muted leading-relaxed">
          {SHIPPING_PROCESSING_TIME && (
            <section className="space-y-2">
              <h2 className="font-heading text-xl font-bold text-dark flex items-center space-x-2">
                <Truck className="w-5 h-5 text-gold" />
                <span>Delivery Timelines</span>
              </h2>
              <p>{SHIPPING_PROCESSING_TIME}</p>
            </section>
          )}

          {DELIVERY_AREAS_AND_RATES_NOTE && (
            <section className="space-y-2 border-t border-blush/40 pt-5">
              <h2 className="font-heading text-xl font-bold text-dark flex items-center space-x-2">
                <MapPin className="w-5 h-5 text-gold" />
                <span>Delivery Areas, Pickup &amp; Fees</span>
              </h2>
              <p>{DELIVERY_AREAS_AND_RATES_NOTE}</p>
            </section>
          )}

          <section className="space-y-2 border-t border-blush/40 pt-5">
            <h2 className="font-heading text-xl font-bold text-dark flex items-center space-x-2">
              <Globe className="w-5 h-5 text-gold" />
              <span>International Delivery</span>
            </h2>
            <p>
              International delivery is available to Ghana, Benin Republic, Cotonou, and Abidjan, with timelines varying by destination.
            </p>
          </section>

          {RETURN_WINDOW && (
            <section className="space-y-2 border-t border-blush/40 pt-5">
              <h2 className="font-heading text-xl font-bold text-dark flex items-center space-x-2">
                <RotateCcw className="w-5 h-5 text-gold" />
                <span>Returns &amp; Exchanges</span>
              </h2>
              <p>
                {RETURN_WINDOW}{" "}
                <Link href="/refund-policy" className="font-semibold text-dark underline">
                  View Refund Policy
                </Link>
                .
              </p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
