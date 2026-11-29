# RISA Growth Center — CampusFest 2025 (Bengaluru)

A full-stack attendee-growth command center built for the RISA Labs Growth APM assignment for **CampusFest 2025** in Bengaluru, India. It monitors attendee acquisition across five approved growth strategies, tracks budgets and tasks, deduplicates attendance across both festival days, and provides a Gemini-powered **AI Growth Analyst**.

---

## Features

- **Analytics Dashboard (`/`)**:
  - Live KPI cards: Total Reach, Total Registrations, Actual Unique Attendees (deduplicated across Day 1 & Day 2), Registration Conversion Rate, Show-up Rate, Total Campaign Spend, Cost per Registration (CPR), and Cost per Unique Attendee (CPA).
  - Interactive **Base Case vs. Stretch Case** scenario toggle.
  - Registration & attendance funnel, Target vs. Actual progress bars, Registration trends over time, Day 1 & Day 2 deduplicated attendance trends, Campaign registrations vs. plan, Campaign unit economics comparison (CPR vs. CPA), Budget allocation & utilization, and Recent Growth Activity.
- **Campaign Management & Five Approved Strategies (`/campaigns`)**:
  - Full CRUD for campaigns: create new campaigns, edit budgets/spend/targets/reach/registrations/Day 1 & Day 2 attendance, update status inline, assign owners, and delete custom campaigns.
  - Task management: create tasks, assign owners and deadlines, filter by campaign/status, update task status (`To do`, `In progress`, `Done`, `Blocked`).
  - Dedicated operational trackers for the five approved strategies:
    1. **Campus Passport League**: college ambassadors, unique campus codes, college-wise registrations & attendance.
    2. **CrewPass**: group/friend referral codes, crew sizes, group registrations & attendance.
    3. **Live FOMO Feed**: opt-in WhatsApp & Instagram updates targeting registered non-arrivals, engagement & attendance lift.
    4. **PG Community Outreach**: PG ambassadors & cooperative Bengaluru PG cluster activations (explicitly excludes PG-vs-PG competitions).
    5. **CampusFest EasyRide**: reserved shuttle buses across college/PG clusters & transit hubs, occupancy tracking, conditional reserve toggle per route, and verified shuttle attendees.
- **Audience Funnel & Deduplication (`/audience`)**:
  - Funnel drop-off stage breakdown, explicit two-day deduplication math (`Day 1 + Day 2 − Both-Days Overlap`), trend charts, and Bengaluru college/PG/CrewPass segment breakdowns.
- **AI Growth Analyst (`/ai-growth-analyst`)**:
  - Server-side integration with the official `@google/genai` SDK (`gemini-3.8-flash` primary with `gemini-3.5-flash-lite` fallback on transient high-demand/rate-limit errors).
  - Grounded strictly in the live workspace state and derived metrics from `src/data/metrics.ts`.
  - Sliding-window conversation history (last 10 turns), client/server timeout & abort handling, duplicate-submit guard, loading indicator, and one-click Retry on transient failures.
  - Deterministic **Live Metric Signals** + AI-suggested action items that can be converted into tracked campaign tasks after explicit user confirmation.
- **Settings (`/settings`)**:
  - Edit workspace/event details, update Base and Stretch Case targets, inspect persistence & AI server connection status, export workspace JSON, or reset to baseline demo data.

---

## Architecture

- **Framework**: TanStack Start (SSR + type-safe RPC server functions) + TanStack Router (file-based routing under `src/routes/`).
- **UI & Charts**: React 19, TypeScript, Tailwind CSS v4 (design tokens in `src/styles.css`), shadcn/ui + Radix UI primitives, Recharts, Lucide icons.
- **Single Source of Truth Data Seam**:
  - `src/data/demo-data.ts`: Baseline synthetic demonstration dataset (`demo*` fields).
  - `src/data/metrics.ts`: Centralized pure calculation functions (`deriveMetrics`, `deduplicateAttendees`, `registrationConversionRate`, `showUpRate`, `costPerRegistration`, `costPerAttendee`, `incrementalCostPerAttendee`, `budgetUtilization`, `targetAchievement`, `shuttleOccupancy`).
  - `src/data/growth-repository.ts`: Reactive `useSyncExternalStore` repository backed by browser `localStorage` (`risa_growth_center_snapshot_v1`), designed so a Supabase backend can swap in at this single seam.
- **AI Integration**:
  - `src/lib/ai-context.ts`: Shared context builder and deterministic evidence signals.
  - `src/lib/ai-analyst.server.ts`: Server-only Gemini SDK client (`@google/genai`) reading `GEMINI_API_KEY` from server environment variables.
  - `src/lib/ai-analyst.ts`: TanStack Start `createServerFn` RPC endpoints (`getAiAnalystStatusFn`, `askAiAnalystFn`) with Zod validation.

---

## Installation & Running Locally

### Prerequisites
- [Node.js](https://nodejs.org/) >= 22 LTS (or [Bun](https://bun.sh/) >= 1.2)

### 1. Install dependencies

```sh
npm install
# or
bun install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` (never commit `.env` or put API keys in client-side `VITE_*` variables):

```sh
cp .env.example .env
```

Set your Gemini API key in `.env`:

```env
GEMINI_API_KEY=your_google_gemini_api_key_here
```

> **Note:** On Node.js dev runs, pass `--env-file=.env` or export `GEMINI_API_KEY` in your shell before starting `vite dev` so server functions receive `process.env.GEMINI_API_KEY`. Bun loads `.env` automatically.

### 3. Run the development server

```sh
npm run dev
# or
bun --bun run dev
```

### 4. Type-check, lint, test, and build

```sh
npx tsc --noEmit
npm run lint
npm test
npm run build
```

---

## Demo Data Explanation

The assignment did not provide usable raw attendee or sponsorship transaction records. All reach, registration, spend, attendance, college, PG, and shuttle figures in this workspace are **clearly labelled synthetic demonstration data** (`demo*` fields) built around the planning assumptions below. No real event results are fabricated.

---

## Metric Definitions & Formulas

All metrics are derived centrally in `src/data/metrics.ts`:

| Metric | Formula |
|---|---|
| **Unique Attendees (Deduplicated)** | `Day 1 Check-ins + Day 2 Check-ins − Both-Days Overlap` (repeat visitors across both days are counted once) |
| **Registration Conversion Rate** | `Registrations ÷ Unique Reach` |
| **Show-up Rate** | `Unique Attendees ÷ Registrations` |
| **Cost per Registration (CPR)** | `Spend (or Planned Budget) ÷ Registrations` |
| **Cost per Attendee (CPA)** | `Spend (or Planned Budget) ÷ Unique Attendees` |
| **Incremental Cost per Attendee** | `Incremental Cost ÷ Incremental Verified Attendees` |
| **Budget Utilization** | `Spend to Date ÷ Planned Budget` |
| **Target Achievement** | `Actual ÷ Target` |
| **Shuttle Occupancy** | `Reservations ÷ (Buses Reserved × Seat Capacity)` |

---

## Planning Assumptions

### Base Case
- Unique reach: **100,000** | Unique registrations: **8,000** (8% conversion) | Unique attendees: **6,000** (75% show-up)
- Total budget: **₹6,00,000** (`₹75` planned CPR, `₹100` planned CPA)

### Stretch Case
- Unique reach: **125,000** | Unique registrations: **10,000** (8% conversion) | Unique attendees: **8,000** (80% show-up)
- Total budget: **₹8,00,000** (`₹80` planned CPR, `₹100` planned CPA)

### Five Strategy Budgets
- Campus Passport League: **₹1,80,000** (committed)
- CrewPass: **₹90,000** (committed)
- PG Community Outreach: **₹80,000** (committed)
- Live FOMO Feed: **₹70,000** (committed)
- CampusFest EasyRide: **₹1,80,000** (**conditional reserve** — held until route reservation demand justifies cost)

---

## Limitations

- **Client-side persistence**: Campaign, task, target, and shuttle route edits persist in browser `localStorage` (`risa_growth_center_snapshot_v1`) rather than a multi-user cloud database. Multi-device sync requires wiring `src/data/growth-repository.ts` to Supabase or another backend.
- **Synthetic dataset**: Initial figures are planning assumptions and simulated mid-campaign/festival-day progress rather than live ticketing or turnstile check-in logs.
- **AI availability**: The AI Growth Analyst requires a valid server-side `GEMINI_API_KEY` environment variable and outbound network access to the Gemini API.

---

## Deployment

1. Build the production bundle:
   ```sh
   npm run build
   ```
2. Deploy the Nitro / Cloudflare output (or Node server output) to your hosting provider.
3. Configure `GEMINI_API_KEY` as a **server-side secret** in your hosting environment (never expose it via `VITE_*` client environment variables).
