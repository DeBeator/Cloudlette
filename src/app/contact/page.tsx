"use client";

import Link from "next/link";
import { FadeInSection } from "@/components/animations/FadeInSection";
import {
  BUSINESS_LOCATION,
  CONTACT_EMAIL,
  CONTACT_PHONE,
  INSTAGRAM_URL,
  TIKTOK_URL,
  WHATSAPP_URL,
} from "@/lib/site-config";
import { Mail, MessageCircle, Phone, MapPin, ArrowLeft, ExternalLink } from "lucide-react";

export default function ContactPage() {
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

        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-blush/60 shadow-xs space-y-3">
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

          <a
            href={WHATSAPP_URL}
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
            <ExternalLink className="w-4 h-4 text-dark-muted" />
          </a>

          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between p-4 rounded-2xl border border-blush/60 hover:border-gold transition-colors"
          >
            <div className="flex items-center space-x-3">
              <ExternalLink className="w-5 h-5 text-gold" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-dark-muted">
                  Instagram
                </p>
                <p className="text-sm font-semibold text-dark">@bycloudlette</p>
              </div>
            </div>
          </a>

          <a
            href={TIKTOK_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between p-4 rounded-2xl border border-blush/60 hover:border-gold transition-colors"
          >
            <div className="flex items-center space-x-3">
              <ExternalLink className="w-5 h-5 text-gold" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-dark-muted">
                  TikTok
                </p>
                <p className="text-sm font-semibold text-dark">@bycloudlette</p>
              </div>
            </div>
          </a>

          <div className="flex items-center space-x-3 p-4 rounded-2xl bg-cream/30 border border-blush/40">
            <MapPin className="w-5 h-5 text-gold flex-shrink-0" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-dark-muted">
                Location
              </p>
              <p className="text-sm font-semibold text-dark">{BUSINESS_LOCATION}</p>
            </div>
          </div>
        </div>
      </FadeInSection>
    </div>
  );
}
