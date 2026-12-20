# Scheme AI

Upload a photo of a breadboard circuit and get an AI diagnosis: detected parts, a logic-flow walkthrough, likely faults with repair tips, and a follow-up chat.

Live: https://schemeai-lab.vercel.app

## Stack

- Next.js App Router (React) + Tailwind CSS
- Google Gemini (vision) for diagnosis and chat
- "Bring your own model": visitors can add Gemini or any OpenAI-compatible vision model with their own key (stored only in their browser, never on the server)
- Demo mode: with no `GEMINI_API_KEY`, the app returns a clearly labelled sample diagnosis

## Project structure

```
app/
  page.tsx                # Landing page (students + sponsors)
  app/                    # The lab workspace (upload, diagnosis, chat)
  api/analyze/route.ts    # Diagnosis + chat API
components/               # UI pieces
lib/
  gemini-api.ts           # Gemini Vision provider
  openai-compatible.ts    # Visitor-supplied OpenAI-compatible models
  custom-models.ts        # Bring-your-own-model presets + browser storage
  diagnosis-parse.ts      # Parse model output into a diagnosis
  models.ts               # Built-in model list
  mock-diagnosis.ts       # Demo-mode sample result
```

## Run locally

```bash
npm install
cp .env.example .env.local   # add your GEMINI_API_KEY
npm run dev
```

Open http://localhost:3000, go to the lab, drop a circuit photo and click **Analyze circuit**.

## Environment

```
GEMINI_API_KEY=        # required for live analysis (otherwise demo mode)
GEMINI_MODEL=          # optional model override
```
