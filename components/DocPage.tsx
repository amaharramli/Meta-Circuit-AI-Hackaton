import Link from "next/link";
import { Logo } from "@/components/Logo";

export function DocPage({
  eyebrow,
  title,
  updated,
  children,
}: {
  eyebrow: string;
  title: string;
  updated?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="blueprint-grid min-h-screen">
      <header className="border-b border-line/15 bg-navy/85">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-5 py-3.5">
          <Logo />
          <Link href="/app" className="rounded-sm bg-signal px-4 py-2 text-sm font-semibold text-ink hover:bg-amber-300">
            Open the lab
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-14">
        <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-signal">{eyebrow}</p>
        <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">{title}</h1>
        {updated ? <p className="mt-2 font-mono text-xs text-line/55">Last updated: {updated}</p> : null}
        <div className="doc mt-8 space-y-6 leading-relaxed text-line/85">{children}</div>
      </main>
      <footer className="border-t border-line/15 bg-ink">
        <div className="mx-auto flex max-w-3xl flex-wrap gap-5 px-5 py-8 text-sm text-line/60">
          <span>© 2026 Scheme AI · Baku, Azerbaijan</span>
          <Link href="/privacy" className="hover:text-signal">Privacy</Link>
          <Link href="/support" className="hover:text-signal">Support</Link>
        </div>
      </footer>
    </div>
  );
}

export function DocSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold text-line">{title}</h2>
      {children}
    </section>
  );
}
