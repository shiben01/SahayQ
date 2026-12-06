# SahayQ — Disaster Control Room Decision-Support Queue

SahayQ is a human-in-the-loop emergency intake and triage prototype built with Next.js (App Router), TypeScript, Tailwind CSS, and Zod. It organizes multilingual citizen messages (English, Hindi, Romanized Bengali, and Hinglish) into a prioritized operator queue without ever automating dispatch.

> **Decision-support prototype, not a real emergency service.**

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The app runs cleanly in **Demo Mode (Rule-Based Fallback)** even when `GEMINI_API_KEY` is not set.

## Environment Variables

Copy `.env.example` to `.env.local`:

```bash
GEMINI_API_KEY=           # Optional. Server-only Gemini key; omit for Demo/Fallback mode.
ADMIN_EMAIL=supervisor@sahayq-eoc.gov.in
ADMIN_PASSWORD_HASH=      # Generate with: npm run create-admin-hash
SESSION_SECRET=           # Random 32+ character secret for signing httpOnly session cookies
```

Generate a bcrypt admin password hash:

```bash
npm run create-admin-hash
```

## Architecture

### Five-Stage Server Pipeline (`/src/lib/pipeline` & `/prompts`)

1. **Stage 1 — Extractor** (`extractor.ts`, `fallbackExtractor.ts`, `prompts/extractor.v2.4.1.json`): Masks PII first, wraps untrusted citizen text in `<UNTRUSTED_MESSAGE>` delimiters, calls Gemini server-side for strict Zod-validated JSON (`schema_version: "1.0"`), retries once on failure/malformed output, then falls back to deterministic multilingual rules (`Fallback mode`).
2. **Stage 2 — Prioritizer** (`prioritizer.ts`, `prompts/prioritizer.v1.9.0.json`): Deterministic rules operating strictly on extracted structured fields (never raw text) to rank `Critical`, `High`, `Medium`, or `Low` with a one-line stated reason.
3. **Stage 3 — Deduper** (`deduper.ts`, `prompts/deduper.v1.3.2.json`): Merges reports **only** when both reports share a matching normalized location; otherwise keeps them separate.
4. **Stage 4 — Planner** (`planner.ts`, `prompts/planner.v1.2.0.json`): Generates advisory team/equipment pairings labelled `"Suggestion only, not dispatched"`.
5. **Stage 5 — Auditor** (`auditor.ts`, `prompts/auditor.v1.0.0.json`): Grounds extracted locations, headcounts, and injury claims against original text; unsupported claims set `needs_human_verification = true`.

### Pages

- `/` — **Operator Queue** (3-column triage workspace, Single/Paste-many/CSV intake, `priority-queue` grouped Critical/High/Medium/Low, Suggestions panel, Edit drawer, Reject modal)
- `/verified-map` — **Verified Map** (only human-confirmed incidents with a verified location)
- `/trust-panel` — **Trust Panel** (5-stage explainability, live extractor telemetry, safety checklist, live audit log)
- `/simulate-night` — **Simulate Night** (40-message multilingual disaster replay with Play, Pause, 1x/2x/5x speed, Reset, and scrubber)
- `/admin/login` & `/admin` — **Owner-only Admin Console** (protected by Edge middleware + signed `httpOnly` cookie + bcrypt + login rate limiting; no public admin link or sign-up route)

## Safety Design

- **Server-only secrets**: `GEMINI_API_KEY` and `SESSION_SECRET` never reach client bundles.
- **Untrusted input isolation**: Citizen messages are delimited in prompts and rendered strictly as plain text (no `dangerouslySetInnerHTML`).
- **Prompt-injection resistance**: Instruction-override attempts are flagged `Suspicious` and cannot influence priority.
- **PII masking**: Phone numbers and caller names are masked before Gemini calls, before storage, and in UI views.
- **Rate limits & input caps**: `/api/analyze` and `/api/admin/login` are sliding-window rate-limited; message length (1,000 chars) and batch size (50 messages) are capped.

## Tag System

- `[MUST]` — Required behaviour; must work, be visible in UI, and have a test.
- `[UI-LOCK]` — Visual design locked to approved mockups; wire behaviour only.
- `[BACKEND]` — Server-side logic, pipeline, auth, storage.
- `[TEST]` — Automated test coverage.
- `[COPY]` — Exact word-for-word UI text.
- `[SKIP]` — Deferred out of current scope.
- `[ASK]` — Ambiguity requiring user clarification.

## Testing

```bash
npm test          # Vitest unit, auth, and component tests
npm run test:e2e  # Playwright end-to-end smoke test
```

## Limitations

- Prototype storage uses an in-memory + local JSON file store (`.data/state.json`), intended for single-instance demo and evaluation rather than multi-node HA persistence.
- Verified Map uses a stylized district sector grid rather than live external map tiles so it works reliably offline/in air-gapped control room demos.
