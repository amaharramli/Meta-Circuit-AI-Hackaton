import type { Metadata } from "next";
import Link from "next/link";
import { DocPage, DocSection } from "@/components/DocPage";
import { getSiteContent } from "@/lib/data/site";

export const metadata: Metadata = {
  title: "Support",
  description: "Get help with Scheme AI: photo tips, common problems and how to contact the developer.",
};

export default async function SupportPage() {
  const c = await getSiteContent();
  const mail = `mailto:${c.contact.email}?subject=${encodeURIComponent("Scheme AI — support")}`;
  return (
    <DocPage eyebrow="Help" title="Support">
      <p>
        Need help with Scheme AI on the website or inside Anna? Start with the tips below. If something
        is still wrong, write to us — a real person reads every message and tries to answer within a few days.
      </p>

      <DocSection title="Contact">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            Email:{" "}
            <a className="text-signal underline underline-offset-4" href={mail}>{c.contact.email}</a>
          </li>
          <li>
            Bug reports:{" "}
            <a className="text-signal underline underline-offset-4" href={`${c.contact.github}/issues`} target="_blank" rel="noopener noreferrer">
              GitHub issues
            </a>
          </li>
        </ul>
        <p>Please add: where you used it (website or Anna), what you clicked, and a screenshot if you can.</p>
      </DocSection>

      <DocSection title="Tips for a good diagnosis">
        <ul className="list-disc space-y-2 pl-5">
          <li>Take the photo straight from above, in good light, with the whole breadboard in the frame.</li>
          <li>Make sure wire ends and component legs are visible — avoid blur and strong shadows.</li>
          <li>One circuit per photo, as PNG, JPG or WEBP.</li>
          <li>No circuit at hand? Use the sample breadboard button to see how it works.</li>
        </ul>
      </DocSection>

      <DocSection title="Common problems">
        <ul className="list-disc space-y-2 pl-5">
          <li><strong>“Demo mode” note on the website</strong> — the live AI is temporarily off, so a sample diagnosis is shown instead. Try again later.</li>
          <li><strong>In Anna: “out of credits”</strong> — the analysis uses your Anna AI credits. Top up in Anna or try later.</li>
          <li><strong>In Anna: “model cannot read images”</strong> — choose a vision model (for example Gemini) in Anna’s model settings.</li>
          <li><strong>The answer looks wrong</strong> — retake the photo closer and sharper. AI can make mistakes: always check before powering a circuit.</li>
        </ul>
      </DocSection>

      <p className="text-sm text-line/60">
        Read how we handle data in the <Link href="/privacy" className="text-signal underline underline-offset-4">privacy policy</Link>.
      </p>
    </DocPage>
  );
}
