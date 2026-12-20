import type { Metadata } from "next";
import { DocPage, DocSection } from "@/components/DocPage";
import { getSiteContent } from "@/lib/data/site";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "How Scheme AI handles your circuit photos and data on the website and in the Anna app.",
};

export default async function PrivacyPage() {
  const c = await getSiteContent();
  return (
    <DocPage eyebrow="Legal" title="Privacy policy" updated="December 20, 2026">
      <p>
        Scheme AI is a free tool that looks at a photo of an electronics circuit and explains likely
        wiring faults. It is built and run by Ali Maharramli in Baku, Azerbaijan. This page explains
        what data the tool uses, why, and where it goes. We keep it simple: we collect as little as
        possible and we do not sell data.
      </p>

      <DocSection title="1. What you send us">
        <ul className="list-disc space-y-2 pl-5">
          <li><strong>Circuit photos</strong> you upload, and follow-up questions you type in the chat.</li>
          <li><strong>Your own AI key</strong>, only if you choose “Add your own model” on the website.</li>
          <li><strong>Your email</strong>, only if you join the waitlist on the website.</li>
        </ul>
        <p>We do not ask for your name, and you do not need an account to use the website.</p>
      </DocSection>

      <DocSection title="2. How we use it">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Website (schemeai-lab.vercel.app):</strong> your photo and questions are sent from our
            server to Google Gemini to produce the diagnosis, and the answer is returned to you. We do not save
            your photos or diagnoses on our servers and do not use them to train models.
          </li>
          <li>
            <strong>Your own AI key:</strong> it is stored only in your own browser (local storage). It is sent
            with each request so our server can call the provider you chose, and it is never saved or logged on
            our side. You can delete it at any time in the model menu.
          </li>
          <li>
            <strong>Waitlist email:</strong> right now it is kept only in your own browser. If we start storing
            waitlist emails on a server, we will update this page first.
          </li>
          <li>
            <strong>Scheme AI inside Anna:</strong> the photo and questions are processed by Anna’s AI platform
            (anna.partners) under Anna’s own terms and privacy policy, and usage counts against your Anna AI
            credits. Your last diagnosis is saved in the app’s private storage in your Anna account so you can
            see it next time. The developer does not receive your photos or chats.
          </li>
        </ul>
      </DocSection>

      <DocSection title="3. Third parties">
        <ul className="list-disc space-y-2 pl-5">
          <li><strong>Google Gemini</strong> — AI analysis on the website (Google’s API terms apply).</li>
          <li><strong>Anna</strong> — AI analysis and storage for the Anna app version.</li>
          <li><strong>Vercel</strong> — hosts the website and may keep standard technical logs (such as IP address and request time) for security and reliability.</li>
          <li><strong>Any provider you add yourself</strong> with your own key (for example OpenAI or OpenRouter).</li>
        </ul>
        <p>We do not use advertising cookies or third-party trackers.</p>
      </DocSection>

      <DocSection title="4. Your choices">
        <p>
          Do not upload photos that show people, documents or other private information — the tool only needs
          the circuit. You can clear the data saved in your browser at any time by clearing site data. For any
          question or a request about your data, email{" "}
          <a className="text-signal underline underline-offset-4" href={`mailto:${c.contact.email}`}>{c.contact.email}</a>.
        </p>
      </DocSection>

      <DocSection title="5. Children">
        <p>
          Scheme AI is made for students. It does not ask for personal details. If you are under the age that
          your country requires for using online services on your own, use it with a parent, guardian or teacher.
        </p>
      </DocSection>

      <DocSection title="6. Changes">
        <p>If we change how data is handled, we will update this page and the date at the top.</p>
      </DocSection>
    </DocPage>
  );
}
