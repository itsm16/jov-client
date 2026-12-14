# Talent Scout Client

Monochrome chat interface for the deployed Talent Scout agent.

The UI supports the full human-in-the-loop flow:

- clear requests
- clarification questions
- plan approval and revision
- final market brief
- a numbered list of all fetched openings, linked to the source listings and
  rendered before the brief
- run telemetry, notes, and errors

## Run

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

The browser talks to a same-origin Next.js proxy at `/api/agent/*`, which forwards
to the deployed API. This avoids browser CORS issues.

Both the displayed API origin and the proxy target are environment variables, so
changing deployments does not require code edits.

## Configuration

Copy `.env.example` to `.env.local` if you want to point at a different API:

```bash
cp .env.example .env.local
```

```text
NEXT_PUBLIC_AGENT_API_URL=https://jov-agent.onrender.com
AGENT_API_URL=https://jov-agent.onrender.com
```

For local API development:

```text
NEXT_PUBLIC_AGENT_API_URL=http://localhost:8000
AGENT_API_URL=http://localhost:8000
```

The proxy makes the client same-origin, so the API does not need the client
origin in `CORS_ORIGINS`. If you bypass the proxy and call the API directly from
the browser, set `CORS_ORIGINS` on the server to the deployed client origin.

## Checks

```bash
npm run lint
npx tsc --noEmit
npm run build
```
