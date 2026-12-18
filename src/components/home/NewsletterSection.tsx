"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { NEWSLETTER_ENABLED } from "@/lib/site-config";
import { validateEmail } from "@/lib/validation";
import {
  BowIllustration,
  SparkleDoodle,
  HeartDoodle,
} from "@/components/ui/decorative-icons";

export function NewsletterSection() {
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isInvalid, setIsInvalid] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverEnabled, setServerEnabled] = useState(false);

  useEffect(() => {
    if (!NEWSLETTER_ENABLED) return;
    let active = true;
    fetch("/api/newsletter/status", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (active && data?.enabled === true) {
          setServerEnabled(true);
        }
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, []);

  if (!NEWSLETTER_ENABLED || !serverEnabled) {
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const emailRes = validateEmail(email);
    if (!emailRes.ok) {
      setIsInvalid(true);
      setStatusMessage(emailRes.error);
      return;
    }

    setIsInvalid(false);
    setStatusMessage(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailRes.value, website }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setIsInvalid(true);
        setStatusMessage(
          data?.error || "Unable to subscribe right now. Please try again."
        );
        return;
      }
      setIsInvalid(false);
      setStatusMessage(data?.message || "You're subscribed!");
      setEmail("");
    } catch {
      setIsInvalid(true);
      setStatusMessage("Unable to subscribe right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="w-full bg-brand-butter/50 p-6 sm:py-16 lg:py-20 text-center relative">
      <div className="absolute top-10 left-10 text-brand-taupe/30 hidden sm:block pointer-events-none">
        <SparkleDoodle className="w-5 h-5" />
      </div>
      <div className="absolute bottom-10 right-10 text-brand-taupe/30 hidden sm:block pointer-events-none">
        <HeartDoodle className="w-5 h-5 text-brand-taupe" />
      </div>

      <div className="w-full max-w-2xl mx-auto relative z-10 space-y-5">
        <div className="inline-flex items-center justify-center space-x-2 text-brand-black">
          <BowIllustration className="w-7 h-7 text-brand-black" />
        </div>

        <div className="space-y-2.5">
          <h2 className="font-handwriting font-bold text-3xl sm:text-4xl lg:text-5xl leading-normal text-brand-black">
            A little note from Cloudlette{" "}
            <span className="inline-block text-brand-black transform rotate-6 ml-1">
              ✦
            </span>
          </h2>

          <p className="text-sm md:text-base font-normal text-brand-black/80 max-w-lg mx-auto leading-relaxed">
            Be the first to know about new arrivals, restocks, exclusive offers and more cute finds.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="w-full max-w-md mx-auto space-y-3 text-left">
          <input
            type="text"
            name="website"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="hidden"
          />
          <label htmlFor="newsletter-email" className="sr-only">
            Email address
          </label>
          <div className="flex flex-col sm:flex-row items-stretch gap-3">
            <input
              id="newsletter-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              enterKeyHint="send"
              maxLength={254}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setIsInvalid(false);
                if (statusMessage) setStatusMessage(null);
              }}
              placeholder="Enter your email address"
              required
              aria-invalid={isInvalid}
              aria-describedby="newsletter-feedback newsletter-privacy"
              className="w-full sm:flex-1 min-h-[48px] px-4 rounded-2xl border-2 border-brand-black bg-brand-ivory text-base text-brand-black placeholder:text-brand-taupe-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-black focus-visible:ring-offset-2"
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto min-h-[48px] px-7 rounded-2xl bg-brand-black text-brand-ivory hover:bg-brand-black-light active:bg-brand-black/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-black focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all shrink-0 shadow-xs cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Joining...</span>
                </>
              ) : (
                "JOIN US"
              )}
            </button>
          </div>

          {statusMessage && (
            <p
              id="newsletter-feedback"
              role={isInvalid ? "alert" : "status"}
              aria-live="polite"
              className={`text-xs font-medium px-3 py-2 rounded-xl border ${
                isInvalid
                  ? "text-rose-700 bg-rose-50 border-rose-200"
                  : "text-brand-black bg-brand-ivory border-brand-beige"
              }`}
            >
              {statusMessage}
            </p>
          )}

          <p
            id="newsletter-privacy"
            className="text-xs text-brand-taupe-dark font-normal leading-normal text-center pt-1"
          >
            By joining, you agree to receive Cloudlette emails. Unsubscribe any time.
          </p>
        </form>
      </div>
    </section>
  );
}
