"use client";

import { useState } from "react";

// MOCK: the email is only kept in this browser for now.
// Next phase: it is saved to the database and counted for sponsors.
export function WaitlistForm({ compact = false }: { compact?: boolean }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setState("error");
      return;
    }
    setState("sending");
    await new Promise((resolve) => setTimeout(resolve, 600));
    try {
      localStorage.setItem("scheme-ai-waitlist", email);
    } catch {
      /* storage can be blocked; ignore */
    }
    setState("done");
  }

  if (state === "done") {
    return (
      <p
        role="status"
        className="rounded-sm border border-signal/40 bg-signal/10 px-4 py-3 text-sm text-line"
      >
        ✓ You are on the list. We will email you when new features go live.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className={`flex w-full flex-col gap-2 sm:flex-row sm:flex-wrap ${compact ? "" : "max-w-md"}`} noValidate>
      <label htmlFor={compact ? "wl-email-c" : "wl-email"} className="sr-only">
        Email address
      </label>
      <input
        id={compact ? "wl-email-c" : "wl-email"}
        type="email"
        required
        value={email}
        onChange={(event) => {
          setEmail(event.target.value);
          if (state === "error") setState("idle");
        }}
        placeholder="you@university.edu"
        aria-invalid={state === "error"}
        className="min-w-0 flex-1 rounded-sm border border-line/30 bg-ink/70 px-4 py-3 text-sm text-line placeholder:text-line/40 focus:border-signal focus:outline-none"
      />
      <button
        type="submit"
        disabled={state === "sending"}
        className="rounded-sm border border-line/60 px-5 py-3 text-sm font-semibold text-line transition hover:border-signal hover:text-signal disabled:opacity-60"
      >
        {state === "sending" ? "Joining…" : "Get early access"}
      </button>
      {state === "error" && (
        <p className="text-xs text-signal sm:basis-full">Please enter a valid email.</p>
      )}
    </form>
  );
}
