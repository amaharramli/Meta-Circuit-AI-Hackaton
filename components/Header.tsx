export function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-cyan-500/20 bg-slate-950/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/40 bg-cyan-500/10 shadow-[0_0_24px_rgba(34,211,238,0.25)]">
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5 text-cyan-300"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <path d="M4 8h4v8H4zM16 8h4v8h-4zM8 12h8" />
              <circle cx="8" cy="8" r="1.2" fill="currentColor" />
              <circle cx="16" cy="16" r="1.2" fill="currentColor" />
            </svg>
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-slate-50 sm:text-xl">
              Meta Circuit AI
            </h1>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-cyan-400/80">
              Electronic circuit assistant
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs font-medium text-cyan-200 shadow-[0_0_18px_rgba(34,211,238,0.18)]">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-300" />
          Powered by Meta Model API
        </span>
      </div>
    </header>
  );
}
