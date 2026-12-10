import Link from "next/link";
import { Logo } from "@/components/Logo";

export function AppHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-line/15 bg-ink/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <div className="flex items-center gap-4">
          <Logo />
          <span className="hidden rounded border border-line/20 px-2 py-0.5 font-mono text-[11px] uppercase tracking-[0.18em] text-line/60 sm:inline">
            Lab workspace
          </span>
        </div>
        <Link
          href="/"
          className="text-sm text-line/70 transition hover:text-signal"
        >
          ← About Scheme AI
        </Link>
      </div>
    </header>
  );
}
