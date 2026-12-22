"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Flame, Sparkles, ShoppingBag, Footprints, Shirt } from "lucide-react";

const HERO_SLIDES = [
  {
    src: "/images/hero-1.jpg",
    alt: "Cloudlette New Arrivals — Mary Jane flats",
  },
  {
    src: "/images/hero-2.jpg",
    alt: "Cloudlette New Arrivals — Ballet sneakers",
  },
];

const QUICK_CATEGORIES = [
  { name: "Bags", href: "/shop/bags", icon: ShoppingBag },
  { name: "Shoes", href: "/shop/shoes", icon: Footprints },
  { name: "Tops", href: "/shop/tops", icon: Shirt },
  { name: "New Arrivals", href: "/shop/new-arrivals", icon: Sparkles },
  { name: "Best Selling", href: "/shop/fast-selling", icon: Flame },
];

export function HeroSection() {
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="w-full bg-brand-ivory border-b border-brand-beige/60">
      {/* Full-width Editorial Hero Banner */}
      <div className="relative w-full h-[320px] sm:h-[380px] md:h-[440px] overflow-hidden bg-brand-beige/40">
        {/* Mobile: full-bleed background image; Desktop: clean 2-col split so portrait photos aren't over-cropped */}
        <div className="h-full w-full max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-12">
          <div className="relative h-full md:col-span-7 overflow-hidden">
            {HERO_SLIDES.map((slide, idx) => (
              <div
                key={slide.src}
                className={`absolute inset-0 transition-opacity duration-700 ${
                  idx === activeSlide ? "opacity-100" : "opacity-0 pointer-events-none"
                }`}
              >
                <Image
                  src={slide.src}
                  alt={slide.alt}
                  fill
                  priority={idx === 0}
                  sizes="(max-width: 768px) 100vw, 58vw"
                  className="object-cover object-center"
                />
              </div>
            ))}
            <div className="absolute inset-0 bg-gradient-to-r from-black/15 via-black/10 to-brand-ivory/85 md:hidden" />
          </div>

          {/* Desktop right editorial panel */}
          <div className="hidden md:flex md:col-span-5 items-center justify-center px-10 bg-brand-ivory">
            <div className="text-left space-y-4 max-w-sm">
              <h1 className="font-handwriting italic font-bold text-5xl lg:text-6xl text-brand-black leading-none">
                New Arrivals
              </h1>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-brand-black/85">
                FRESH PICKS JUST IN
              </p>
              <div className="pt-1">
                <Link
                  href="/shop?category=new-arrivals"
                  className="inline-flex items-center justify-center border border-brand-black bg-brand-ivory hover:bg-brand-black text-brand-black hover:text-brand-ivory px-6 py-2.5 text-xs font-bold uppercase tracking-[0.18em] transition-colors"
                >
                  <span>SHOP NOW</span>
                  <ArrowRight className="w-3.5 h-3.5 ml-2" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile right-aligned New Arrivals Overlay */}
        <div className="md:hidden absolute inset-0 z-10 h-full w-full px-4 sm:px-8 flex items-center justify-end pointer-events-none">
          <div className="text-right space-y-3 max-w-xs pointer-events-auto">
            <h1 className="font-handwriting italic font-bold text-4xl sm:text-5xl text-brand-black leading-none">
              New Arrivals
            </h1>
            <p className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.22em] text-brand-black/85">
              FRESH PICKS JUST IN
            </p>
            <div className="pt-1">
              <Link
                href="/shop?category=new-arrivals"
                className="inline-flex items-center justify-center border border-brand-black bg-brand-ivory/85 hover:bg-brand-black text-brand-black hover:text-brand-ivory px-6 py-2.5 text-xs font-bold uppercase tracking-[0.18em] transition-colors"
              >
                <span>SHOP NOW</span>
                <ArrowRight className="w-3.5 h-3.5 ml-2" />
              </Link>
            </div>
          </div>
        </div>

        {/* Carousel Dots */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex items-center space-x-2">
          {HERO_SLIDES.map((slide, idx) => (
            <button
              key={slide.src}
              type="button"
              onClick={() => setActiveSlide(idx)}
              aria-label={`Show slide ${idx + 1}`}
              className={`w-2.5 h-2.5 rounded-full transition-all ${
                idx === activeSlide
                  ? "bg-brand-black scale-110"
                  : "bg-brand-black/30 hover:bg-brand-black/50"
              }`}
            />
          ))}
        </div>
      </div>

      {/* Circular Category Quick-Links */}
      <div className="w-full max-w-5xl mx-auto px-4 sm:px-8 py-7 sm:py-9">
        <div className="grid grid-cols-5 gap-2 sm:gap-6">
          {QUICK_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <Link
                key={cat.name}
                href={cat.href}
                className="group flex flex-col items-center text-center space-y-2"
              >
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-brand-beige/60 border border-brand-beige flex items-center justify-center text-brand-black group-hover:bg-brand-butter transition-colors">
                  <Icon className="w-6 h-6 stroke-[1.6]" />
                </div>
                <span className="text-[11px] sm:text-xs font-medium text-brand-black group-hover:underline">
                  {cat.name}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
