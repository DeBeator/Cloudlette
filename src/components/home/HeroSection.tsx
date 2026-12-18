"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import {
  HeartDoodle,
  SparkleDoodle,
  BowIllustration,
  UnderlineSquiggle,
} from "@/components/ui/decorative-icons";
import { useProducts } from "@/hooks/useProducts";

export function HeroSection() {
  const { data: products } = useProducts();
  const bagImg = products.find((p) => p.category === "bag" && p.images[0])?.images[0];
  const shoeImg = products.find((p) => p.category === "shoe" && p.images[0])?.images[0];
  const topImg = products.find((p) => p.category === "top" && p.images[0])?.images[0];
  return (
    <section className="relative w-full bg-hero-pattern overflow-hidden border-b border-brand-beige/60 py-10 sm:py-14 lg:py-20">
      {/* Decorative floating doodles */}
      <div className="absolute top-8 left-8 text-brand-taupe/40 hidden sm:block animate-pulse pointer-events-none">
        <SparkleDoodle className="w-5 h-5" />
      </div>
      <div className="absolute top-1/3 right-10 text-brand-butter-dark hidden lg:block pointer-events-none">
        <SparkleDoodle className="w-6 h-6" />
      </div>
      <div className="absolute bottom-10 left-1/4 text-brand-taupe/30 hidden md:block pointer-events-none">
        <HeartDoodle className="w-5 h-5 text-brand-taupe" />
      </div>

      <div className="w-full max-w-7xl mx-auto px-4 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">

          {/* Left Column: Editorial Headline & Copy (7 cols on lg) */}
          <div className="lg:col-span-7 flex flex-col justify-center text-center lg:text-left relative z-10 space-y-5">
            {/* Playful Bold Hand-lettered Main Headline */}
            <div className="relative inline-block">
              <h1 className="font-handwriting font-bold text-4xl sm:text-5xl md:text-6xl lg:text-[68px] leading-[1.08] tracking-tight text-brand-black">
                Your daily dose of chic.
              </h1>
            </div>

            {/* Supporting Text */}
            <p className="text-sm sm:text-base md:text-lg font-normal text-brand-black/80 leading-relaxed max-w-xl mx-auto lg:mx-0">
              Cute finds, lovely details and everyday favourites.
            </p>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 sm:gap-4 pt-1">
              <Link
                href="/shop"
                className="inline-flex items-center justify-center bg-brand-black text-brand-ivory hover:bg-brand-black-light px-7 sm:px-8 py-3.5 sm:py-4 rounded-full text-xs sm:text-sm font-bold uppercase tracking-wider transition-all duration-200 shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
              >
                <span>SHOP THE COLLECTION</span>
                <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
            </div>

            {/* Micro-trust line */}
            <div className="pt-2 flex items-center justify-center lg:justify-start space-x-3 text-xs text-brand-taupe-dark font-medium">
              <div className="flex items-center space-x-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                <span>Doorstep delivery in Lagos</span>
              </div>
              <span className="text-brand-beige-dark">·</span>
              <span>Swift nationwide dispatch</span>
            </div>
          </div>

          {/* Right Column: Editorial Fashion Composition (5 cols on lg) */}
          <div className="lg:col-span-5 relative flex items-center justify-center mt-4 lg:mt-0">

            {/* Background soft butter pill decorative backdrop */}
            <div className="absolute inset-0 bg-brand-butter/60 rounded-4xl transform rotate-1 -z-0 scale-95 border border-brand-beige/80" />

            {/* Composite Fashion Visuals Grid */}
            <div className="relative z-10 w-full max-w-md sm:max-w-lg lg:max-w-none grid grid-cols-12 gap-3 sm:gap-4 p-3 sm:p-4">

              {/* Primary Visual: Cream Structured Handbag (7 cols) */}
              <div className="col-span-7 relative aspect-[4/5] rounded-3xl overflow-hidden shadow-md border-2 border-brand-ivory bg-brand-beige/40 group">
                {bagImg && (
                  <Image
                    src={bagImg}
                    alt="Cloudlette Bags"
                    fill
                    priority
                    sizes="(max-width: 768px) 60vw, 30vw"
                    className="object-cover object-center group-hover:scale-105 transition-transform duration-700"
                  />
                )}
                <div className="absolute bottom-3 left-3 bg-brand-ivory/90 backdrop-blur-xs px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider text-brand-black shadow-xs">
                  Bags
                </div>
              </div>

              {/* Right Stack: Black Mary Jane Shoes + Soft Cream Knitwear (5 cols) */}
              <div className="col-span-5 flex flex-col gap-3 sm:gap-4">

                {/* Secondary Visual: Black Mary Jane Shoes */}
                <div className="relative aspect-square rounded-2xl sm:rounded-3xl overflow-hidden shadow-md border-2 border-brand-ivory bg-brand-beige/40 group">
                  {shoeImg && (
                    <Image
                      src={shoeImg}
                      alt="Cloudlette Shoes"
                      fill
                      sizes="(max-width: 768px) 35vw, 20vw"
                      className="object-cover object-center group-hover:scale-105 transition-transform duration-700"
                    />
                  )}
                  <div className="absolute top-2 right-2 bg-brand-butter text-brand-black px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider shadow-2xs">
                    Shoes
                  </div>
                </div>

                {/* Tertiary Visual: Soft Cream Knitwear Top */}
                <div className="relative aspect-square rounded-2xl sm:rounded-3xl overflow-hidden shadow-md border-2 border-brand-ivory bg-brand-beige/40 group">
                  {topImg && (
                    <Image
                      src={topImg}
                      alt="Cloudlette Cute Tops"
                      fill
                      sizes="(max-width: 768px) 35vw, 20vw"
                      className="object-cover object-center group-hover:scale-105 transition-transform duration-700"
                    />
                  )}
                  <div className="absolute top-2 right-2 bg-brand-beige text-brand-black px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider shadow-2xs">
                    Cute Tops
                  </div>
                </div>
              </div>

              {/* Boutique floating stamp badge */}
              <div className="absolute -bottom-3 -left-2 sm:-left-4 bg-brand-ivory text-brand-black px-3.5 py-2 rounded-2xl shadow-md border border-brand-beige flex items-center space-x-2 animate-float">
                <span className="w-7 h-7 rounded-full bg-brand-butter flex items-center justify-center text-xs font-bold">
                  ✦
                </span>
                <div className="text-left pr-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider">THE CLOUDLETTE EXPERIENCE</p>
                  <p className="text-[11px] text-brand-taupe-dark">Thoughtfully picked</p>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </section>
  );
}
