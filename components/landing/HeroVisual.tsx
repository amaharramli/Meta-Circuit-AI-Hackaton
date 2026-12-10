// A blueprint drawing of the sample circuit, with the fault Scheme AI finds.
export function HeroVisual() {
  return (
    <div className="drawing-frame relative overflow-hidden rounded-sm bg-ink/70 p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-line/50">
        <span>SHEET 01 · LED + BUTTON</span>
        <span className="text-signal">● scanning</span>
      </div>

      <div className="relative">
        <svg
          viewBox="0 0 420 260"
          className="h-auto w-full"
          role="img"
          aria-label="Circuit schematic: microcontroller, LED branch and push button. The LED resistor is marked as a fault."
        >
          <defs>
            <pattern id="dots" width="12" height="12" patternUnits="userSpaceOnUse">
              <circle cx="1" cy="1" r="0.8" fill="#E2ECF7" opacity="0.18" />
            </pattern>
          </defs>
          <rect width="420" height="260" fill="url(#dots)" />

          <g fill="none" stroke="#E2ECF7" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            {/* power rails */}
            <path d="M20 30 H400" />
            <path d="M20 232 H400" strokeDasharray="0" />
            {/* MCU */}
            <rect x="40" y="92" width="96" height="84" rx="3" />
            <path d="M136 112 H176" />
            <path d="M136 156 H176" />
            <path d="M88 92 V30" />
            <path d="M88 176 V232" />
            {/* LED branch: GPIO -> LED -> GND */}
            <path d="M176 112 H250" />
            <path d="M250 98 L276 112 L250 126 Z" />
            <path d="M276 98 V126" />
            <path d="M262 92 l6 -8 M270 96 l6 -8" />
            <path d="M276 112 H320 V232" />
            {/* resistor on the + rail (the fault) */}
            <path d="M300 30 V44 l-7 4 l14 6 l-14 6 l14 6 l-14 6 l7 4 V76" stroke="#FBBF24" />
            {/* button */}
            <path d="M176 156 H210" />
            <path d="M210 156 V176" />
            <path d="M198 176 H222" />
            <path d="M200 186 H220" />
            <path d="M210 186 V232" strokeDasharray="4 4" stroke="#FBBF24" />
          </g>

          {/* labels */}
          <g fontFamily="var(--font-jetbrains-mono)" fontSize="9" fill="#E2ECF7" opacity="0.75">
            <text x="24" y="22">+5V</text>
            <text x="24" y="250">GND</text>
            <text x="56" y="138">MCU</text>
            <text x="140" y="106">D13</text>
            <text x="140" y="150">D2</text>
            <text x="246" y="146">D1 LED</text>
            <text x="314" y="58" fill="#FBBF24">R1 220Ω</text>
            <text x="226" y="210" fill="#FBBF24">S1 ?</text>
          </g>

          {/* fault markers */}
          <circle cx="300" cy="60" r="7" fill="none" stroke="#FBBF24" strokeWidth="2" className="fault-ring" />
          <circle cx="300" cy="60" r="4" fill="#FBBF24" />
          <circle cx="210" cy="206" r="3.5" fill="#FBBF24" opacity="0.8" />
        </svg>

        <div className="scan-line pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-signal to-transparent shadow-[0_0_12px_#FBBF24]" />
      </div>

      <div className="mt-4 space-y-2">
        <div className="flex items-start gap-3 rounded-sm border border-signal/40 bg-signal/10 p-3">
          <span className="mt-0.5 rounded-sm bg-signal px-1.5 py-0.5 font-mono text-[10px] font-bold text-ink">
            FAULT
          </span>
          <p className="text-sm leading-snug text-line">
            R1 sits on the +5V rail, not in the LED branch.{" "}
            <span className="text-line/70">
              Move it between D13 and the LED anode.
            </span>
          </p>
        </div>
        <div className="flex items-start gap-3 rounded-sm border border-line/20 bg-line/5 p-3">
          <span className="mt-0.5 rounded-sm border border-line/40 px-1.5 py-0.5 font-mono text-[10px] font-bold text-line/80">
            CHECK
          </span>
          <p className="text-sm leading-snug text-line/80">
            S1 jumper may float. Same row as D2 + use INPUT_PULLUP.
          </p>
        </div>
      </div>
    </div>
  );
}
