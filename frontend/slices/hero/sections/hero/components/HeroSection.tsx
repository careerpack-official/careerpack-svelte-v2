"use client";

import { ArrowDown, ArrowRight, Play } from "lucide-react";

import { ParangPattern } from "@/shared/components/decor/ParangPattern";
import { HoverBorderGradient, Spotlight } from "@/shared/components/ui/aceternity";
import { Button } from "@/shared/components/ui/button";

import { useScrollReveal } from "@/slices/hero/hooks/useScrollReveal";

import {
  CTA_DEMO_LABEL,
  CTA_DEMO_LOADING_LABEL,
  CTA_PRIMARY_LABEL,
  ENGLISH_TAGLINE,
  HEADLINE_HIGHLIGHT,
  HEADLINE_PREFIX,
  LEAD_PARAGRAPH,
} from "../constants/hero.constants";
import { useHeroActions } from "../hooks/useHeroActions";
import { HeroCardDeck } from "./HeroCardDeck";

interface HeroSectionProps {
  onGetStarted: () => void;
}

/**
 * Radial fade for the batik texture so it only reads behind the card deck and
 * never sits under body copy, where it would eat contrast. Inline (like
 * Marquee's edge fade) because the two prefixed properties must stay in sync.
 */
const TEXTURE_MASK =
  "radial-gradient(60% 55% at 78% 42%, black, transparent 72%)";

export function HeroSection({ onGetStarted }: HeroSectionProps) {
  const sectionRef = useScrollReveal<HTMLElement>();
  const { isDemoLoading, handleDemo } = useHeroActions();

  return (
    // `isolate` is load-bearing, not decoration: the deck's cards are z-30, and
    // so is the sticky MarketingHeader. Without a stacking context here both
    // resolve in the ROOT context, tree order breaks the tie, and the card
    // paints over the header while the hero scrolls past it. Isolating scopes
    // the deck's z-indices to this section (CtaSection does the same).
    <section ref={sectionRef} className="relative isolate overflow-hidden bg-background">
      {/* Atmosphere — batik-parang texture + one Aceternity spotlight sweep,
          all decorative. The content wrapper below is `relative` so it paints
          on top of these absolutely-positioned layers.

          The two hand-rolled blurred circles that used to live here are gone:
          Spotlight is the same idea done properly (one diagonal blurred ellipse
          instead of two symmetric blobs), and stacking both just muddied the
          upper-left corner. The section's `overflow-hidden` crops the sweep. */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div
          className="absolute inset-0"
          style={{ maskImage: TEXTURE_MASK, WebkitMaskImage: TEXTURE_MASK }}
        >
          <ParangPattern className="text-brand/20" />
        </div>
        {/* Sweeps down-right, i.e. toward the card deck — the texture mask is
            already anchored at 78%/42% for the same reason. */}
        <Spotlight className="-top-40 left-0 md:-top-24 md:left-52" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8 lg:py-24">
        <div className="grid items-center gap-6 lg:grid-cols-2 lg:gap-16">
          {/* Left column.
              Deliberately NOT `.animate-on-scroll opacity-0`, unlike Showcase /
              Toolkit / Cta below. This block is above the fold by construction,
              so there is nothing to reveal — and the only thing that ever
              removed that `opacity-0` was a client IntersectionObserver
              (useScrollReveal), which meant the headline, the lead and BOTH CTAs
              stayed invisible until the whole route bundle hydrated. The page
              painted a header, a batik wash and an illustration next to an empty
              column. Scroll-reveal is for content the user scrolls to. */}
          <div className="min-w-0 space-y-5 [overflow-wrap:anywhere]">
            <h1 className="font-display text-balance text-4xl font-extrabold leading-[1.08] tracking-tight text-foreground sm:text-6xl lg:text-7xl">
              {HEADLINE_PREFIX}
              <span className="relative inline-block max-w-full">
                <span className="relative z-10">{HEADLINE_HIGHLIGHT}</span>
                <span aria-hidden className="absolute inset-x-0 bottom-1 -z-0 h-[0.3em] -rotate-1 bg-primary/25" />
              </span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              {LEAD_PARAGRAPH}
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <HoverBorderGradient
                as="button"
                type="button"
                onClick={onGetStarted}
                containerClassName="min-h-11 max-w-full rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                // `text-primary-foreground`, not `text-white`: several tweakcn
                // presets ship a pale `--primary` (pastel/mono families), and
                // white-on-pale made the page's ONE primary CTA unreadable.
                className="min-h-11 min-w-0 rounded-xl bg-primary px-5 py-2 text-sm text-primary-foreground group-hover/hbg:bg-primary/90"
              >
                {CTA_PRIMARY_LABEL}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </HoverBorderGradient>
              <Button
                size="lg"
                variant="outline"
                className="min-h-11 max-w-full px-5 aria-disabled:cursor-wait aria-disabled:opacity-70 motion-reduce:transform-none lg:h-auto lg:min-h-11 lg:whitespace-normal"
                // Native disabled drops keyboard focus on a failed demo. Keep
                // the trigger focusable while preventing duplicate calls.
                onClick={isDemoLoading ? undefined : handleDemo}
                aria-disabled={isDemoLoading}
                aria-busy={isDemoLoading}
              >
                <Play className="mr-1 h-5 w-5" aria-hidden />
                {isDemoLoading ? CTA_DEMO_LOADING_LABEL : CTA_DEMO_LABEL}
              </Button>
              <a
                href="#cara-kerja"
                className="inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-semibold text-foreground underline underline-offset-4 hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
              >
                Lihat 5 langkah
                <ArrowDown className="h-4 w-4 shrink-0" aria-hidden />
              </a>
            </div>

            <p lang="en" translate="no" className="notranslate text-sm leading-relaxed text-muted-foreground">
              {ENGLISH_TAGLINE}
            </p>
          </div>

          {/* Right column — the interactive product deck. No
              `.animate-on-scroll opacity-0` here on purpose: the front card is
              the largest thing above the fold and must not wait on an
              IntersectionObserver. Its art is inline SVG now, so it costs zero
              network requests and paints with the document. */}
          <figure className="min-w-0">
            <HeroCardDeck onDemo={handleDemo} isDemoLoading={isDemoLoading} />
            <figcaption className="mx-auto max-w-sm text-center text-sm leading-relaxed text-muted-foreground">
              Ilustrasi fitur. Pilih kartu untuk mencoba demo dengan data contoh.
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
