import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/shared/components/brand/Logo";
import { JsonLd } from "@/shared/components/seo/JsonLd";
import { LANDING_LANGUAGES } from "@/shared/lib/languageAlternates";

const title = "CareerPack — Everything you need to build your career";
const description =
  "CareerPack by Manef is a free career toolkit for Indonesian job seekers, with a CV builder, job tracker, document checklists, skill roadmaps, and interview practice.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/en", languages: LANDING_LANGUAGES },
  openGraph: {
    type: "website",
    locale: "en_US",
    alternateLocale: ["id_ID"],
    url: LANDING_LANGUAGES.en,
    siteName: "CareerPack",
    title,
    description,
    images: [{ url: "/og/og-card.jpg", width: 1200, height: 630, alt: "CareerPack career toolkit" }],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/og/og-card.jpg"],
  },
};

const features = [
  {
    title: "Build your CV",
    text: "Create an ATS-friendly CV in a structured editor and export it as a PDF.",
  },
  {
    title: "Track your applications",
    text: "Keep every job application on one board, from the first submission to an offer or rejection.",
  },
  {
    title: "Prepare your documents",
    text: "Use checklists for working in Indonesia or abroad, with required and optional documents.",
  },
  {
    title: "Plan your skills",
    text: "Follow step-by-step career roadmaps with estimated learning time and learning resources.",
  },
  {
    title: "Practice for interviews",
    text: "Prepare for interviews with mock interview practice and get help from an AI career assistant.",
  },
  {
    title: "Create a public portfolio",
    text: "Show your work on a public profile that you control.",
  },
];

const linkClass = "underline underline-offset-4 hover:text-foreground";

export default function EnglishLandingPage() {
  return (
    <div lang="en" className="notranslate min-h-screen flex flex-col bg-background text-foreground" translate="no">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: title,
          url: LANDING_LANGUAGES.en,
          description,
          inLanguage: "en",
          publisher: { "@type": "Organization", name: "Manef", url: "https://manef.dev" },
        }}
      />
      <header className="border-b border-border">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 min-h-14 py-3 flex flex-wrap items-center justify-between gap-3">
          <Link href="/en" aria-label="CareerPack English home">
            <Logo size={28} />
          </Link>
          <nav aria-label="Main" className="flex flex-wrap items-center gap-4 text-sm">
            <Link href="/" hrefLang="id" lang="id" className={linkClass}>
              Bahasa Indonesia
            </Link>
            <Link href="/login" className="rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground">
              Sign in
            </Link>
          </nav>
        </div>
      </header>
      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <p className="text-sm font-medium text-muted-foreground mb-4">CareerPack by Manef</p>
          <h1 className="font-display text-balance text-4xl sm:text-6xl font-extrabold tracking-tight max-w-3xl">
            Everything you need to build your career
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-muted-foreground">
            CareerPack is a free career toolkit for Indonesian job seekers looking for work at home or
            abroad. Prepare your CV, track applications, and plan your next steps in one place.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/login" className="rounded-md bg-primary px-5 py-3 font-medium text-primary-foreground">
              Get started for free
            </Link>
            <Link href="/roadmap" className="rounded-md border border-border px-5 py-3 font-medium">
              Explore career roadmaps
            </Link>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            The app is built in Bahasa Indonesia and includes a translation option.
          </p>
        </section>
        <section aria-labelledby="features" className="border-y border-border bg-muted/40">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16">
            <h2 id="features" className="font-display text-3xl font-bold tracking-tight mb-8">
              Tools for your job search
            </h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => (
                <article key={feature.title} className="rounded-xl border border-border bg-card p-6">
                  <h3 className="text-lg font-semibold">{feature.title}</h3>
                  <p className="mt-2 text-muted-foreground">{feature.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section aria-labelledby="guides" className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16">
          <h2 id="guides" className="font-display text-3xl font-bold tracking-tight">
            Browse public guides
          </h2>
          <p className="mt-3 text-muted-foreground">
            These guides are available without an account and are written in Indonesian.
          </p>
          <ul className="mt-6 flex flex-wrap gap-6">
            <li><Link href="/dokumen" className={linkClass}>Work documents by country</Link></li>
            <li><Link href="/roadmap" className={linkClass}>Skill roadmaps</Link></li>
          </ul>
        </section>
      </main>
      <footer className="border-t border-border bg-card/40">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 text-sm text-muted-foreground space-y-4">
          <nav aria-label="Support" className="flex flex-wrap gap-x-6 gap-y-3">
            <a href="mailto:support@careerpack.org" className={linkClass}>support@careerpack.org</a>
            <Link href="/privacy" className={linkClass}>Privacy Policy</Link>
            <Link href="/terms" className={linkClass}>Terms of Service</Link>
            <a href="https://manef.dev/en/about" className={linkClass}>About Manef</a>
          </nav>
          <p>
            CareerPack is a product by{" "}
            <a href="https://manef.dev" className="font-medium text-foreground underline underline-offset-4">
              Manef
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
