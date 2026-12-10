import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Users, Megaphone, Mail, ShieldCheck, CheckCircle2, Radar } from "lucide-react";

const FEATURES = [
  {
    icon: Users,
    title: "Passenger CRM",
    body: "Every inquiry, booking and touchpoint across Skyward's network, from first contact to repeat flyer, lives in one pipeline.",
  },
  {
    icon: Megaphone,
    title: "Social Lead Capture",
    body: "Comments and DMs on Skyward's social pages are triaged automatically and handed straight to the sales team as qualified leads.",
  },
  {
    icon: Mail,
    title: "Bulk Email",
    body: "Targeted campaigns to passengers by route, loyalty tier or travel history, sent from one place.",
  },
  {
    icon: ShieldCheck,
    title: "Role-Based Access",
    body: "A super admin brings staff on board and grants exactly the access each role needs, nothing more.",
  },
];

const ROUTES = [
  "Mombasa", "Dar es Salaam", "Garissa", "Malindi", "Lamu",
  "Eldoret", "Ukunda", "Migori", "Kitale", "Lodwar", "Vipingo Ridge",
];

const TRUST_POINTS = [
  "One record per passenger, end to end",
  "Social leads triaged the moment they land",
  "Granular, role-based staff access",
];

export default function MarketingHome() {
  return (
    <div className="min-h-screen overflow-x-hidden">
      {/* ---- nav ---- */}
      <header className="fixed inset-x-0 top-0 z-30 border-b border-white/10 bg-[color:var(--sw-navy)]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <Image src="/brand/skyward-logo.png" alt="Skyward Airlines" width={132} height={52} className="object-contain" priority />
            <span className="hidden border-l border-white/10 pl-3 text-[13px] font-medium tracking-wide text-[color:var(--sw-muted)] sm:inline">
              Ops Platform
            </span>
          </div>
          <Link href="/login" className="sw-btn-primary">
            Staff Login
          </Link>
        </div>
      </header>

      {/* ---- hero ---- */}
      <section className="relative flex h-screen max-h-[900px] min-h-[640px] items-center overflow-hidden">
        <Image
          src="/brand/hero-wing.jpg"
          alt=""
          fill
          priority
          className="object-cover"
          style={{ objectPosition: "65% 35%" }}
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[color:var(--sw-bg)]/55 via-[color:var(--sw-bg)]/25 to-[color:var(--sw-bg)]/90" />
        <div className="absolute inset-0 bg-gradient-to-r from-[color:var(--sw-bg)]/92 via-[color:var(--sw-bg)]/30 to-transparent" />
        <div className="absolute -right-32 top-1/3 h-[420px] w-[420px] rounded-full bg-[color:var(--sw-red)]/20 blur-[120px]" />

        <div className="relative mx-auto grid w-full max-w-7xl grid-cols-1 gap-10 px-6 pt-20 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div className="max-w-2xl">
            <h1 className="font-[family-name:var(--font-display)] text-[2.5rem] font-extrabold leading-[1.08] tracking-tight sm:text-[3.3rem]">
              Run passenger relationships,{" "}
              <span className="sw-gradient-text">social</span> and{" "}
              <span className="sw-gradient-text">email</span>
              <br className="hidden sm:block" /> from one platform.
            </h1>

            <p className="mt-5 max-w-xl text-[1.02rem] leading-relaxed text-[color:var(--sw-muted)]">
              Built for Skyward's routes across Nairobi, Mombasa, Dar es Salaam, Garissa, Malindi, Lamu and
              beyond. Every inquiry becomes a tracked passenger, and every social comment becomes a lead.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="/login" className="sw-btn-primary flex items-center gap-2 px-6! py-3! text-[0.95rem]">
                Sign in to the dashboard <ArrowRight size={16} />
              </Link>
              <a href="#platform" className="sw-btn-secondary px-6! py-3! text-[0.95rem]">
                Explore the platform
              </a>
            </div>

            <div className="mt-10 flex flex-wrap gap-x-10 gap-y-4 border-t border-white/10 pt-6">
              {[
                ["12", "destinations served"],
                ["24/7", "social lead capture"],
                ["1", "unified passenger record"],
              ].map(([n, label]) => (
                <div key={label}>
                  <div className="font-[family-name:var(--font-display)] text-2xl font-bold">{n}</div>
                  <div className="text-[12.5px] text-[color:var(--sw-muted)]">{label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* floating glass panel, balances the empty space beside the hero copy */}
          <div className="sw-glass hidden rounded-3xl p-6 lg:block">
            <div className="flex items-center gap-2.5">
              <span className="sw-icon-chip size-10">
                <Radar size={18} />
              </span>
              <div>
                <div className="text-[0.9rem] font-semibold">Built for the whole commercial team</div>
                <div className="text-[12px] text-[color:var(--sw-muted)]">Not a generic CRM, adapted after the fact</div>
              </div>
            </div>
            <div className="mt-5 space-y-3">
              {TRUST_POINTS.map((t) => (
                <div key={t} className="flex items-start gap-2.5 text-[13.5px]">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[color:var(--sw-red)]" />
                  <span className="text-white/90">{t}</span>
                </div>
              ))}
            </div>
            <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <p className="text-[12.5px] leading-relaxed text-[color:var(--sw-muted)]">
                "Every booking inquiry on Instagram should end up in front of a sales agent within minutes,
                not buried in a comments tab."
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ---- routes strip ---- */}
      <section className="border-y border-white/10 bg-white/[0.02] py-5">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-6">
          <span className="text-[12.5px] font-semibold uppercase tracking-wide text-[color:var(--sw-muted)]">
            Flying to
          </span>
          {ROUTES.map((r) => (
            <span key={r} className="sw-badge">{r}</span>
          ))}
        </div>
      </section>

      {/* ---- features ---- */}
      <section id="platform" className="py-24">
        <div className="mx-auto max-w-xl px-6">
          <h2 className="font-[family-name:var(--font-display)] text-[1.9rem] font-bold tracking-tight">
            Everything the team needs
          </h2>
          <p className="mt-3 text-[0.95rem] leading-relaxed text-[color:var(--sw-muted)]">
            Built for how an airline actually sells flights.
          </p>
        </div>

        <div className="sw-marquee mt-10">
          <div className="sw-marquee-track">
            {[...FEATURES, ...FEATURES].map((f, i) => (
              <div key={`${f.title}-${i}`} className="sw-feature-card" data-index={`0${(i % FEATURES.length) + 1}`}>
                <span className="sw-feature-icon">
                  <f.icon size={18} />
                </span>
                <h3 className="relative z-10 mt-3.5 text-[0.88rem] font-semibold leading-snug">{f.title}</h3>
                <p className="sw-feature-body relative z-10 mt-1.5 text-[0.74rem] leading-relaxed text-[color:var(--sw-muted)]">{f.body}</p>
                <div className="sw-feature-rule" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---- cta band ---- */}
      <section className="mx-auto max-w-7xl px-6 pb-24">
        <div className="sw-card relative overflow-hidden p-10 text-center sm:p-14">
          <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[color:var(--sw-red)]/18 blur-[100px]" />
          <div className="pointer-events-none absolute -right-24 -bottom-24 h-72 w-72 rounded-full bg-[color:var(--sw-red)]/14 blur-[100px]" />
          <div className="relative">
            <h2 className="font-[family-name:var(--font-display)] text-[1.75rem] font-bold tracking-tight sm:text-[2rem]">
              Ready to see Skyward's passenger pipeline?
            </h2>
            <p className="mx-auto mt-3 max-w-md text-[0.95rem] text-[color:var(--sw-muted)]">
              Sign in with your staff account to pick up where the team left off.
            </p>
            <Link href="/login" className="sw-btn-primary mt-7 inline-flex items-center gap-2 px-7! py-3.5! text-[0.95rem]">
              Sign in to the dashboard <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* ---- footer ---- */}
      <footer className="border-t border-white/10 px-6 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 sm:flex-row">
          <Image src="/brand/skyward-logo.png" alt="Skyward Airlines" width={100} height={40} className="object-contain opacity-80" />
          <p className="text-[12.5px] text-[color:var(--sw-muted)]">
            Copyright {new Date().getFullYear()} Skyward Airlines. Internal use only.
          </p>
        </div>
      </footer>
    </div>
  );
}
