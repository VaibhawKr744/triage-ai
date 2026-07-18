# TriageAI — Find the right care, sooner

**Live demo:** https://triage-ai-ochre.vercel.app

TriageAI helps people answer two questions they face before any doctor visit: **how urgently do I need care, and what kind of doctor should I see?** You describe your symptoms in a natural conversation (typed, spoken, or by pointing at a body map), and TriageAI asks focused follow-up questions before giving a structured verdict — urgency level, likely specialist, warning signs to watch for, and real nearby doctors sorted by distance.

It is deliberately **care navigation, not diagnosis** — the app never names your condition as fact, always shows red flags that warrant escalation, and pushes clear emergencies straight to the emergency number.

## Why this matters

Deciding "is this serious?" is the single most common healthcare decision people get wrong in both directions — ER visits for colds, and heart attacks slept on overnight. General chatbots will happily discuss symptoms, but TriageAI is built as a **safety-constrained tool**: hard-coded escalation rules, bounded conversations, and structured output that always resolves to an actionable verdict.

## Features

- **Conversational triage** — streaming LLM conversation that asks 3–10 focused clarifying questions (bounds enforced in code, not just prompts) before committing to a verdict
- **Emergency short-circuit** — a zero-latency regex layer catches unambiguous red flags ("chest pain", stroke signs, choking) *before* any LLM call and escalates immediately; the LLM layer independently escalates too
- **Structured verdict card** — urgency (low/medium/high/emergency), suggested specialist, reasoning, red-flag watchlist, and concrete next step
- **Real nearby doctors** — Google Places lookup for the suggested specialist, sorted nearest-first with distances; emergencies search hospitals/ERs instead
- **Voice input** — speak your symptoms (Web Speech API, continuous recognition)
- **Body-map picker** — tap where it hurts on a silhouette when you don't know how to phrase it
- **Correct the AI** — realized you left something out after the verdict? Keep typing; the assessment re-opens with your correction weighted over its earlier guess
- **Doctor-ready report** — one tap turns the verdict into a printable clinical summary (your reported symptoms in your own words, the assessment, red flags) to hand to a real doctor

## Safety design

Three independent layers:

1. **Local regex emergency net** — runs client-side before any network call; obvious red-flag keywords escalate instantly even if every API is down
2. **Code-enforced conversation bounds** — minimum 3 questions before *any* verdict (no snap judgments from one vague message), maximum 10 (no endless loops); enforced server-side by counting turns, with corrective retries if the model tries to conclude early
3. **Consistent two-call architecture** — the streamed conversational reply and the structured verdict come from the same text (call 2 only classifies what call 1 already said), so what the user reads and what the verdict card shows can never disagree

Plus: a persistent not-a-diagnosis disclaimer, emergency number (112) surfaced throughout, and the printable report explicitly labels itself AI-generated and clinician-unreviewed.

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router) + React + TypeScript |
| UI | Material UI, custom dark cinematic theme, CSS keyframe motion |
| LLM | Groq — `openai/gpt-oss-120b` (streaming SSE + JSON-schema structured outputs) |
| Doctors | Google Places API (New) `searchText`, distance-ranked, haversine sorting |
| Voice | Web Speech API |
| Validation | Zod end-to-end (one schema is the contract between LLM, API routes, and UI) |
| Hosting | Vercel |

## Architecture

```
Browser (chat UI, voice, body map)
  │  1. regex emergency check (local, instant)
  │  2. POST /api/triage-stream        → Groq (plain-text reply, streamed token-by-token)
  │  3. POST /api/triage-structure     → Groq (classifies that exact reply into the verdict JSON)
  │  4. POST /api/doctors              → Google Places (nearest specialists w/ distance)
  └─ verdict card → printable report (browser print-to-PDF, no PDF library)
```

## Running locally

```bash
npm install
# create .env.local with the keys below
npm run dev
```

`.env.local`:

```
GROQ_API_KEY=...            # free at console.groq.com
GOOGLE_PLACES_API_KEY=...   # Google Cloud, Places API (New) enabled
```

Requires Node 20+.

## Disclaimer

TriageAI provides care-navigation guidance, not a medical diagnosis. If you believe you are experiencing an emergency, call your local emergency number (112 in India) immediately.
