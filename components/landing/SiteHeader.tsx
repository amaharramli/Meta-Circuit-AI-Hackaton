import Link from "next/link";
import { Logo } from "@/components/Logo";

const links = [
  { href: "#how", label: "How it works" },
  { href: "#features", label: "Features" },
  { href: "#sponsors", label: "For sponsors" },
  { href: "#faq", label: "FAQ" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line/15 bg-navy/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5">
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-7 md:flex">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm text-line/75 transition hover:text-signal"
            >
              {link.label}
            </a>
          ))}
        </nav>
        <Link
          href="/app"
          className="rounded-sm bg-signal px-4 py-2 text-sm font-semibold text-ink transition hover:bg-amber-300"
        >
          Try demo
        </Link>
      </div>
    </header>
  );
}
