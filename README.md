# Meta Circuit AI

Hackathon single-page app: students upload a breadboard photo, pick a Meta model, and get diagnosis, logic flow, error tips, and follow-up chat.

## Stack

- Next.js App Router (React)
- Tailwind CSS
- Server route at `app/api/analyze/route.ts`

## Project structure

```
app/
  layout.tsx              # Dark engineering shell
  page.tsx                # Single-page workspace
  globals.css
  api/analyze/route.ts    # Diagnosis + chat API
components/
  Header.tsx
  UploadPanel.tsx
  DiagnosisPanel.tsx
lib/
  models.ts
  types.ts
  mock-diagnosis.ts
.env.local                # META_API_KEY placeholder
```

## Run locally

1. Install [Node.js](https://nodejs.org/) 20+ (this machine already has Node at `C:\Program Files\nodejs`).
2. In PowerShell:

```powershell
cd C:\Users\User\Desktop\meta-circuit-assistant
$env:PATH = "C:\Program Files\nodejs;" + $env:PATH
npm install
npm run dev
```

3. Open [http://localhost:3000](http://localhost:3000).
4. Drop a circuit photo, choose **Muse Spark** or **SAM 3.1**, then click **Analyze circuit**.

## API key

`.env.local` is already created:

```
META_API_KEY=your_meta_api_key_here
```

`app/api/analyze/route.ts` sends the uploaded image to Meta Model API (`https://api.meta.ai/v1`) with `Authorization: Bearer $META_API_KEY`. Muse Spark / Llama selections use `muse-spark-1.3` chat completions with vision + JSON diagnosis. SAM 3.1 first calls `/v1/responses` for component regions, then Muse Spark for the wiring write-up.

Restart `npm run dev` after changing env vars.

## Scripts

| Command        | Purpose              |
| -------------- | -------------------- |
| `npm run dev`  | Local development    |
| `npm run build`| Production build     |
| `npm run start`| Serve the build      |
