"use client";

import Link from "next/link";
import { FadeInSection } from "@/components/animations/FadeInSection";
import { Button } from "@/components/ui/button";
import {
  CONTACT_EMAIL,
  CONTACT_PHONE,
  CONTACT_WHATSAPP,
} from "@/lib/site-config";
import { Mail, MessageCircle, Phone, ArrowLeft } from "lucide-react";

export default function ContactPage() {
  const hasAnyContact = Boolean(
    CONTACT_EMAIL || CONTACT_WHATSAPP || CONTACT_PHONE
  );

  return (
    <div className="w-full px-4 sm:px-8 lg:px-16 py-10 sm:py-16">
      <FadeInSection className="max-w-2xl mx-auto space-y-8">
        <Link
          href="/"
          className="inline-flex items-center text-xs font-semibold uppercase tracking-wider text-dark-muted hover:text-gold transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1" />
          Back Home
        </Link>

        <div className="space-y-3 text-center">
          <span className="text-xs font-bold uppercase tracking-[0.25em] text-gold block">
            CLIENT CONCIERGE
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-bold text-dark">
            Contact Cloudlette
          </h1>
          <p className="text-xs sm:text-sm text-dark-muted font-light leading-relaxed max-w-md mx-auto">
            Reach our team directly using any of the channels below.
          </p>
        </div>

        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-blush/60 shadow-xs space-y-4">
          {hasAnyContact ? (
            <div className="space-y-3">
              {CONTACT_EMAIL && (
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="flex items-center justify-between p-4 rounded-2xl border border-blush/60 hover:border-gold transition-colors"
                >
                  <div className="flex items-center space-x-3">
                    <Mail className="w-5 h-5 text-gold" />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-dark-muted">
                        Email
                      </p>
                      <p className="text-sm font-semibold text-dark">{CONTACT_EMAIL}</p>
                    </div>
                  </div>
                </a>
              )}

              {CONTACT_WHATSAPP && (
                <a
                  href={CONTACT_WHATSAPP}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-4 rounded-2xl border border-blush/60 hover:border-gold transition-colors"
                >
                  <div className="flex items-center space-x-3">
                    <MessageCircle className="w-5 h-5 text-gold" />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-dark-muted">
                        WhatsApp
                      </p>
                      <p className="text-sm font-semibold text-dark">Chat on WhatsApp</p>
                    </div>
                  </div>
                </a>
              )}

              {CONTACT_PHONE && (
                <a
                  href={`tel:${CONTACT_PHONE}`}
                  className="flex items-center justify-between p-4 rounded-2xl border border-blush/60 hover:border-gold transition-colors"
                >
                  <div className="flex items-center space-x-3">
                    <Phone className="w-5 h-5 text-gold" />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-dark-muted">
                        Phone
                      </p>
                      <p className="text-sm font-semibold text-dark">{CONTACT_PHONE}</p>
                    </div>
                  </div>
                </a>
              )}
            </div>
          ) : (
            <div className="text-center py-6 space-y-4">
              <p className="text-sm text-dark-muted">
                Direct contact channels will be published here shortly.
              </p>
              <Button asChild variant="goldOutline" className="rounded-full px-6">
                <Link href="/shop">Continue Shopping</Link>
              </Button>
            </div>
          )}
        </div>
      </FadeInSection>
    </div>
  );
}
