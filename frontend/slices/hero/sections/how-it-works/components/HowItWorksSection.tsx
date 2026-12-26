import Link from "next/link";
import {
  ArrowRight, BriefcaseBusiness, ChevronDown, FileText, ListChecks, LockKeyhole, Map, Wallet,
} from "lucide-react";
import { ROUTES, isDashboardRoute, loginRedirect } from "@/shared/lib/routes";
import { Button } from "@/shared/components/ui/button";

const { cv, roadmap, matcher, applications, interview, calculator, checklist } = ROUTES.dashboard;

const steps = [
  {
    id: "cv",
    Icon: FileText,
    title: "Susun CV untuk posisi tujuan",
    body: "Tuliskan pengalaman yang relevan, periksa pratinjau, lalu unduh CV dalam format PDF.",
    actions: [{ label: "Buat CV", href: cv }],
  },
  {
    id: "skills",
    Icon: Map,
    title: "Pilih keterampilan untuk dipelajari",
    body: "Bandingkan isi CV dengan kebutuhan posisi. Pilih satu keterampilan yang masih perlu dilatih.",
    actions: [
      { label: "Lihat jalur belajar", href: "/roadmap" },
      { label: "Buka rencana saya", href: roadmap },
    ],
  },
  {
    id: "applications",
    Icon: BriefcaseBusiness,
    title: "Cari lowongan dan kelola lamaran",
    body: "Cocokkan lowongan dengan CV. Setelah melamar, catat statusnya dan latih jawaban wawancara.",
    actions: [
      { label: "Cari lowongan", href: matcher },
      { label: "Lacak lamaran", href: applications },
      { label: "Latihan wawancara", href: interview },
    ],
  },
  {
    id: "budget",
    Icon: Wallet,
    title: "Hitung sisa gaji di kota tujuan",
    body: "Bandingkan kisaran gaji dan biaya hidup antarkota. Masukkan pengeluaran Anda untuk menyusun anggaran dan menentukan target tabungan.",
    actions: [{ label: "Buka kalkulator", href: calculator }],
  },
  {
    id: "documents",
    Icon: ListChecks,
    title: "Siapkan dokumen sesuai negara",
    body: "Baca panduan negara tujuan. Periksa syarat izin di sumber resmi sebelum menyusun ceklis pribadi.",
    actions: [
      { label: "Pilih negara", href: "/dokumen" },
      { label: "Buka ceklis saya", href: checklist },
    ],
  },
] as const;

// Native disclosure keeps this example usable before hydration. No personal
// inputs or market rates. The calculator itself stays behind the existing login.
function BudgetExample() {
  return (
    <details className="group mt-2 max-w-md rounded-xl border border-border bg-muted/40">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-2 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
        Contoh anggaran bulanan
        <ChevronDown aria-hidden className="size-4 shrink-0 group-open:rotate-180" />
      </summary>
      <div className="px-4 pb-4 text-sm">
        <p className="mb-3 text-muted-foreground">Angka ilustrasi. Gunakan gaji bersih dan pengeluaran Anda sendiri saat menghitung.</p>
        <dl className="space-y-2 tabular-nums">
          <div className="flex flex-wrap justify-between gap-x-3">
            <dt>Gaji bersih</dt><dd>Rp8.000.000</dd>
          </div>
          <div className="flex flex-wrap justify-between gap-x-3">
            <dt>Biaya hidup</dt><dd>− Rp6.000.000</dd>
          </div>
          <div className="flex flex-wrap justify-between gap-x-3 border-t border-border pt-2 font-semibold">
            <dt>Sisa untuk ditabung</dt><dd>Rp2.000.000</dd>
          </div>
        </dl>
      </div>
    </details>
  );
}

function StepLink({ href, label }: { href: string; label: string }) {
  const needsAccount = isDashboardRoute(href);
  const primary = href === cv;
  const link = (
    <Link
      href={needsAccount ? loginRedirect(href) : href}
      prefetch={false}
      className={primary ? undefined : "inline-flex min-h-11 max-w-full items-center gap-2 rounded-md text-sm font-semibold text-primary underline underline-offset-4 hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"}
    >
      <span className="min-w-0">{label}</span>
      {needsAccount ? (
        <>
          <LockKeyhole className="size-4 shrink-0" aria-hidden />
          <span className="sr-only"> (perlu masuk)</span>
        </>
      ) : <ArrowRight className="size-4 shrink-0" aria-hidden />}
    </Link>
  );
  if (!primary) return link;
  return (
    <Button asChild className="min-h-11 max-w-full motion-reduce:transform-none lg:h-auto lg:min-h-11 lg:whitespace-normal">
      {link}
    </Button>
  );
}

export function HowItWorksSection() {
  return (
    <section
      id="cara-kerja"
      aria-labelledby="judul-cara-kerja"
      tabIndex={-1}
      className="scroll-mt-24 border-t border-border bg-background py-10 [overflow-wrap:anywhere] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:py-16"
    >
      <div className="mx-auto grid max-w-7xl items-start gap-8 px-4 sm:px-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16 lg:px-8">
        <div className="min-w-0 lg:sticky lg:top-28">
          <h2 id="judul-cara-kerja" className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Mulai dari mana?
          </h2>
          <p className="mt-3 max-w-md leading-relaxed text-muted-foreground">
            Baru mencari kerja? Mulai dengan CV. Jika sudah punya CV, pilih langkah yang Anda perlukan.
          </p>
          <p className="mt-4 flex items-start gap-2 text-sm text-muted-foreground">
            <LockKeyhole className="mt-0.5 size-4 shrink-0" aria-hidden />
            Fitur bertanda gembok memerlukan akun.
          </p>
        </div>
        <ol className="min-w-0 divide-y divide-border" role="list">
          {steps.map(({ id, Icon, title, body, actions }, index) => (
            <li key={id} className="flex items-start gap-3 py-5 first:pt-0 last:pb-0 sm:gap-5">
              <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-muted text-brand-muted-foreground">
                <Icon className="size-5" />
              </span>
              <div className="min-w-0">
                <h3 className="font-display text-xl font-semibold leading-snug tracking-tight">
                  <span className="mr-2 font-sans text-sm font-medium tabular-nums text-muted-foreground">
                    {index + 1}.
                  </span>
                  {title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground sm:text-base">{body}</p>
                {id === "budget" && <BudgetExample />}
                <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
                  {actions.map((action) => <StepLink key={action.href} {...action} />)}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
