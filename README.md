# BriefReady — Epistemic Project Brief Review

**Pre-Flight Scope Firewall & Assumption-Risk Brief Compiler**  
CodeCrafters India 2026 · Round 2 — The Build · Samiksha Singh (Team Quantum Chaos)

BriefReady is a **100% browser-local, deterministic web application** with **zero backend servers**, **zero external APIs**, **zero API keys**, and **zero login walls**. It helps freelancers, solo builders, and small teams turn messy informal client messages (chat threads, direct messages, or email) into quote-verified project briefs without silently fabricating pages, features, timelines, or acceptance criteria.

## Core Epistemic Rule

Every field in a BriefReady brief traces strictly to one of four provenance states:

- `QUOTE_VERIFIED` — Passes both Gate 1 (verbatim raw character offset match) and Gate 2 (typed slot entailment + 5-token negation/hedge polarity guard).
- `CLIENT_REPLY` — Populated explicitly by applying a client reply to a prioritized clarifying question.
- `USER_EDITED` — Locked manual edit by the builder; protected against overwrite when re-auditing or applying later client replies unless explicitly unlocked.
- `UNRESOLVED` — Strictly defaults to `"To be confirmed"` (or `"None stated"` for explicit exclusions).

## Deterministic 5-Stage Pipeline

All processing runs locally in pure TypeScript (`src/engine/pipeline.ts`):

1. **`normalizeNoise()`** — Strips line-start chat timestamps (`[10:14]`), speaker headers (`Client:`), and conversational greetings while preserving a bi-directional `cleanedToRaw[]` character offset map back to the untouched raw input.
2. **`extractTypedSlots()`** — Extracts typed slots across **6 core pillars** (`DELIVERABLE`, `PAGES_SCOPE`, `FUNCTIONALITY`, `CONTENT_ASSETS`, `TIMELINE`, `DEFINITION_OF_DONE`) and **2 boundary/modifier pillars** (`EXCLUSIONS`, `STYLE_QUALITY`) with a 5-token preceding clause negation/hedging guard and cross-clause schedule/asset conflict detection.
3. **`verifyDualGate()`** — Verifies exact substring equality (`rawInput.slice(start, end) === quote`) alongside polarity and slot rules, and synthesizes `MISSING` findings for unconfirmed core pillars.
4. **`scoreAndRankQuestions()`** — Ranks open gaps, ambiguities, and contradictions across `P1–P5` using:
   ```text
   PriorityScore = (BlockerWeight × 10) + BlastRadiusBonus − RedundancyPenalty
   ```
   with fixed deterministic tie-breaking (`Score → Status → Left-to-Right Offset → Finding ID`).
5. **`reconcileStateWithProvenance()`** — Reconciles the 8 editable brief fields and live deliverables checklist while enforcing `USER_EDITED` lock integrity.

Additional built-in features:
- **Untouched Source Span Viewer** with exact `[start, end)` highlighting, live Gate-1 verification readout, and an **Unmapped Text Clauses** review tray (all rendered strictly via React text nodes — zero `innerHTML`).
- **One-Click Benchmark Presets (`C1–C7`)** plus interactive `C8` reply & lock testing.
- **Silent-Guess Baseline Comparison Toggle** — compares BriefReady's verified output side-by-side against static reference fixtures illustrating common unconstrained-generator failure modes (zero live model calls).
- **One-Click Markdown Exports** for Brief, Deliverables Checklist, Client Questions, and Full Package.
- **Downloadable Submission Document**: [`/BriefReady_Round2_Submission.pdf`](./public/BriefReady_Round2_Submission.pdf) linked in the app footer.

## Local Development & Verification

Prerequisites: Node.js 18+ and npm. No `.env` file or API keys are required.

```bash
# Install dependencies
npm install

# Start local dev server (http://localhost:3000)
npm run dev

# Type-check with TypeScript
npm run lint

# Build production bundle
npm run build
```

## Privacy & Security

- **100% Client-Side Execution**: Client messages stay strictly in browser memory; zero network requests are made during auditing or comparison.
- **XSS-Safe Text Rendering**: All pasted client messages, quotes, replies, and exports render exclusively through React text nodes (no `innerHTML` or `dangerouslySetInnerHTML`).

## Tool & AI Disclosure

BriefReady's runtime verification engine (`src/engine/pipeline.ts`, `src/engine/presets.ts`, `src/engine/baselineFixtures.ts`, `src/engine/exporters.ts`) is **100% deterministic TypeScript** and makes **zero runtime LLM or external API calls**. AI-assisted coding tools were used during development and documentation drafting within the official build window, with all architecture, verification logic, benchmark fixtures, and UI behavior reviewed and verified against `tsc --noEmit` and `vite build`.
