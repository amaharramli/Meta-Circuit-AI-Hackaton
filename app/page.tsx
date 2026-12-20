import Link from "next/link";
import { LogoMark } from "@/components/Logo";
import { HeroVisual } from "@/components/landing/HeroVisual";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { WaitlistForm } from "@/components/landing/WaitlistForm";
import { getSiteContent } from "@/lib/data/site";

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-signal">
      {children}
    </p>
  );
}

export default async function Home() {
  const c = await getSiteContent();
  const mailto = `mailto:${c.contact.email}?subject=${encodeURIComponent("Scheme AI — sponsorship")}`;

  return (
    <div className="blueprint-grid min-h-screen">
      <SiteHeader />

      <main>
        {/* HERO */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-14 md:pt-20 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <p className="inline-flex items-center gap-2 rounded-sm border border-line/25 bg-ink/40 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-line/70">
              <span className="h-1.5 w-1.5 rounded-full bg-signal" />
              Free beta for electronics students
            </p>
            <h1 className="mt-6 text-4xl font-semibold leading-[1.05] tracking-tight text-line sm:text-5xl lg:text-6xl">
              Find the bug in your circuit{" "}
              <span className="text-signal">from one photo.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-line/75">
              One wrong wire can cost a student a whole evening. Snap your
              breadboard — Scheme AI shows what is wrong, why it breaks the
              circuit, and how to fix it.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href="/app"
                className="rounded-sm bg-signal px-6 py-3.5 text-base font-semibold text-ink shadow-[0_0_30px_rgba(251,191,36,0.25)] transition hover:bg-amber-300"
              >
                Try the demo — free
              </Link>
              <a
                href="#sponsors"
                className="rounded-sm border border-line/40 px-6 py-3.5 text-base text-line transition hover:border-signal hover:text-signal"
              >
                I want to support this
              </a>
            </div>
            <p className="mt-4 font-mono text-xs text-line/50">
              No account · Works with a phone photo · Sample circuit included
            </p>
          </div>
          <HeroVisual />
        </section>

        {/* STATS */}
        <section aria-label="Scheme AI in numbers" className="border-y border-line/15 bg-ink/50">
          <dl className="mx-auto grid max-w-6xl grid-cols-2 divide-line/15 px-5 md:grid-cols-4 md:divide-x">
            {c.stats.map((stat) => (
              <div key={stat.label} className="px-2 py-8 md:px-6">
                <dt className="sr-only">{stat.label}</dt>
                <dd>
                  <span className="block text-3xl font-semibold text-line sm:text-4xl">
                    {stat.value}
                  </span>
                  <span className="mt-1 block text-sm text-line/60">{stat.label}</span>
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* PROBLEM */}
        <section className="mx-auto max-w-6xl px-5 py-24">
          <div className="grid gap-10 md:grid-cols-[0.9fr_1.1fr]">
            <div>
              <Eyebrow>The problem</Eyebrow>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                The circuit is “right”. It still does not work.
              </h2>
            </div>
            <div className="space-y-5 text-lg leading-relaxed text-line/75">
              <p>
                Every electronics student knows this moment. The code compiles,
                the diagram looks correct, but the LED stays dark. Somewhere on
                the breadboard, one jumper is one row off.
              </p>
              <p>
                In a lab there is one teacher for many students. At home there
                is nobody. Most students search, guess and rewire — and many
                give up on hardware before they learn to love it.
              </p>
              <p className="border-l-2 border-signal pl-4 text-line">
                Scheme AI is the lab assistant that looks at <em>your</em>{" "}
                circuit, any time, and explains the mistake like a patient
                teacher.
              </p>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section id="how" className="blueprint-deep scroll-mt-16 border-y border-line/15">
          <div className="mx-auto max-w-6xl px-5 py-24">
            <Eyebrow>How it works</Eyebrow>
            <h2 className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
              Three steps. No setup.
            </h2>
            <ol className="mt-12 grid gap-6 md:grid-cols-3">
              {c.steps.map((step) => (
                <li key={step.n} className="drawing-frame bg-navy/60 p-6">
                  <span className="font-mono text-sm text-signal">{step.n}</span>
                  <h3 className="mt-3 text-xl font-semibold">{step.title}</h3>
                  <p className="mt-2 leading-relaxed text-line/70">{step.text}</p>
                </li>
              ))}
            </ol>
            <div className="mt-10">
              <Link
                href="/app"
                className="inline-flex items-center gap-2 font-semibold text-signal underline-offset-4 hover:underline"
              >
                Try it with our sample breadboard →
              </Link>
            </div>
          </div>
        </section>

        {/* FEATURES */}
        <section id="features" className="mx-auto max-w-6xl scroll-mt-16 px-5 py-24">
          <Eyebrow>What you get</Eyebrow>
          <h2 className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
            Not just “it’s wrong”. What, why, and how to fix it.
          </h2>
          <div className="mt-12 grid gap-px overflow-hidden rounded-sm border border-line/20 bg-line/20 sm:grid-cols-2">
            {c.features.map((feature) => (
              <article key={feature.title} className="bg-navy p-7">
                <span className="font-mono text-[10px] tracking-[0.24em] text-line/50">
                  {feature.tag}
                </span>
                <h3 className="mt-2 text-xl font-semibold">{feature.title}</h3>
                <p className="mt-2 leading-relaxed text-line/70">{feature.text}</p>
              </article>
            ))}
          </div>
        </section>

        {/* ROADMAP */}
        <section className="blueprint-deep border-y border-line/15">
          <div className="mx-auto max-w-6xl px-5 py-24">
            <Eyebrow>Roadmap</Eyebrow>
            <h2 className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
              Where Scheme AI goes next
            </h2>
            <div className="relative mt-12">
            <div className="absolute left-0 right-0 top-[7px] hidden h-px bg-line/25 md:block" aria-hidden="true" />
            <ol className="relative grid gap-8 md:grid-cols-4">
              {c.roadmap.map((item) => (
                <li key={item.title} className="relative">
                  <span
                    className={`relative block h-3.5 w-3.5 rounded-full border-2 ${
                      item.done ? "border-signal bg-signal" : "border-line/60 bg-ink"
                    }`}
                    aria-hidden="true"
                  />
                  <p className="mt-4 font-mono text-xs uppercase tracking-[0.2em] text-signal">
                    {item.when}
                  </p>
                  <h3 className="mt-1 text-lg font-semibold">{item.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-line/65">{item.text}</p>
                </li>
              ))}
            </ol>
            </div>
          </div>
        </section>

        {/* FOUNDER */}
        <section className="mx-auto max-w-6xl px-5 py-24">
          <div className="drawing-frame grid gap-8 bg-ink/50 p-8 md:grid-cols-[auto_1fr] md:p-10">
            <div className="flex h-24 w-24 items-center justify-center rounded-sm border border-line/40 bg-navy font-mono text-3xl text-signal">
              AM
            </div>
            <div>
              <Eyebrow>Who builds it</Eyebrow>
              <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">Ali Maharramli, founder</h2>
              <p className="mt-3 max-w-2xl leading-relaxed text-line/75">
                IT student at ADA University in Baku, training in AI and
                offensive cybersecurity. Scheme AI started as a hackathon project in
                2026 — because I saw how
                much time students lose hunting one bad wire.
              </p>
              <div className="mt-5 flex flex-wrap gap-4 text-sm">
                <a href={c.contact.linkedin} target="_blank" rel="noopener noreferrer" className="text-line underline decoration-line/40 underline-offset-4 hover:text-signal">
                  LinkedIn
                </a>
                <a href={c.contact.github} target="_blank" rel="noopener noreferrer" className="text-line underline decoration-line/40 underline-offset-4 hover:text-signal">
                  GitHub
                </a>
                <a href={`mailto:${c.contact.email}`} className="text-line underline decoration-line/40 underline-offset-4 hover:text-signal">
                  {c.contact.email}
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* SPONSORS */}
        <section id="sponsors" className="scroll-mt-16 border-y border-signal/30 bg-ink">
          <div className="mx-auto max-w-6xl px-5 py-24">
            <Eyebrow>For sponsors & partners</Eyebrow>
            <h2 className="mt-3 max-w-3xl text-3xl font-semibold tracking-tight sm:text-4xl">
              Help keep Scheme AI free for every student who is stuck on a
              circuit tonight.
            </h2>
            <p className="mt-4 max-w-2xl text-lg text-line/70">
              The product already works and students already use it. Support
              now turns a hackathon project into a tool for whole
              universities.
            </p>

            <div className="mt-12 grid gap-10 lg:grid-cols-[1.2fr_1fr]">
              <div>
                <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-line/50">
                  What helps right now
                </h3>
                <ul className="mt-4 space-y-4">
                  {c.sponsorAsks.map((ask, index) => (
                    <li key={ask.title} className="flex gap-4 border-b border-line/10 pb-4">
                      <span className="font-mono text-signal">0{index + 1}</span>
                      <div>
                        <p className="font-semibold">{ask.title}</p>
                        <p className="text-sm leading-relaxed text-line/65">{ask.text}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="drawing-frame bg-navy/70 p-7">
                <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-line/50">
                  What you get
                </h3>
                <ul className="mt-4 space-y-3">
                  {c.sponsorGets.map((item) => (
                    <li key={item} className="flex gap-3 text-line/85">
                      <span className="text-signal" aria-hidden="true">✓</span>
                      {item}
                    </li>
                  ))}
                </ul>
                <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                  <a
                    href={mailto}
                    className="rounded-sm bg-signal px-5 py-3 text-center font-semibold text-ink transition hover:bg-amber-300"
                  >
                    Email the founder
                  </a>
                  <a
                    href={c.contact.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-sm border border-line/40 px-5 py-3 text-center text-line transition hover:border-signal hover:text-signal"
                  >
                    Connect on LinkedIn
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* WAITLIST */}
        <section className="mx-auto max-w-6xl px-5 py-24">
          <div className="grid items-center gap-8 md:grid-cols-2">
            <div>
              <Eyebrow>Early access</Eyebrow>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight">
                Be first to try code checking and Azerbaijani explanations.
              </h2>
            </div>
            <WaitlistForm />
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="blueprint-deep scroll-mt-16 border-t border-line/15">
          <div className="mx-auto max-w-3xl px-5 py-24">
            <Eyebrow>FAQ</Eyebrow>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight">Questions</h2>
            <div className="mt-8 divide-y divide-line/15 border-y border-line/15">
              {c.faq.map((item) => (
                <details key={item.q} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-medium">
                    {item.q}
                    <span className="font-mono text-signal transition group-open:rotate-45" aria-hidden="true">
                      +
                    </span>
                  </summary>
                  <p className="mt-3 leading-relaxed text-line/70">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="mx-auto max-w-6xl px-5 py-24 text-center">
          <h2 className="mx-auto max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
            Stuck on a circuit right now?
          </h2>
          <Link
            href="/app"
            className="mt-8 inline-block rounded-sm bg-signal px-8 py-4 text-lg font-semibold text-ink transition hover:bg-amber-300"
          >
            Try the demo — free
          </Link>
        </section>
      </main>

      <footer className="border-t border-line/15 bg-ink">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <LogoMark className="h-7 w-7" />
            <p className="text-sm text-line/60">
              © 2026 Scheme AI · Baku, Azerbaijan · Powered by Gemini Vision
            </p>
          </div>
          <div className="flex gap-5 text-sm text-line/60">
            <Link href="/support" className="hover:text-signal">Support</Link>
            <Link href="/privacy" className="hover:text-signal">Privacy</Link>
            <a href={`mailto:${c.contact.email}`} className="hover:text-signal">Email</a>
            <a href={c.contact.linkedin} target="_blank" rel="noopener noreferrer" className="hover:text-signal">LinkedIn</a>
            <a href={c.contact.github} target="_blank" rel="noopener noreferrer" className="hover:text-signal">GitHub</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
