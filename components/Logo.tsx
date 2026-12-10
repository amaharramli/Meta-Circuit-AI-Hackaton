import Link from "next/link";

export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <rect x="1" y="1" width="34" height="34" rx="6" fill="none" stroke="#E2ECF7" strokeOpacity="0.5" />
      <path d="M6 18h6l2-5 3 10 3-10 2 5h8" fill="none" stroke="#E2ECF7" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx="30" cy="18" r="2.6" fill="#FBBF24" />
    </svg>
  );
}

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="Scheme AI home">
      <LogoMark />
      <span className="text-lg font-semibold tracking-tight text-line">
        Scheme<span className="text-signal">AI</span>
      </span>
    </Link>
  );
}
