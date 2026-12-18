# TALAASH AI

Match scholarships, internships, jobs, and tenders to a user's profile using Next.js App Router, DNotifier AI (with deterministic keyword & type-intent fallback), and DNotifier messaging.

## Technology Partner

AI matching and messaging are powered by [DNotifier](https://www.dnotifier.com/).

## Features

- **Intent-Aware Type Filtering:** Automatically detects desired opportunity types (`scholarship`, `internship`, `job`, `tender`) from interests/degree or uses explicit multi-select type chips.
- **DNotifier AI + Fallback Ranking:** Ranks open opportunities with DNotifier AI (`English` or `Roman Urdu` explanations) and automatically falls back to deterministic keyword + location scoring on timeout or error.
- **Browse & Saved Tabs:** Browse all open opportunities via `/api/items`, filter by keyword or type, sort by match score or deadline, and bookmark items in `localStorage`.
- **Actionable Cards:** Expandable eligibility details, matched-keyword chips, link sharing, `.ics` calendar deadline export, and an email digest dialog (`/api/notify`).

## Setup (Windows `cmd`)

1. Install dependencies:
   ```cmd
   npm install
   ```

2. Create `.env.local` from `.env.example` and edit it:
   ```cmd
   copy .env.example .env.local
   notepad .env.local
   ```

   Configure these environment variables:
   - `DNOTIFIER_APP_ID`: DNotifier App ID
   - `DNOTIFIER_SECRET`: DNotifier App Secret
   - `DENOTIFIER_MODE`: `mock` (default) or `live`

3. Run the development server:
   ```cmd
   npm run dev
   ```
   Open `http://localhost:3000` in your browser.

## Data

Edit `data/items.json` to add or update opportunities.

- **Required fields:** `id`, `title`, `type` (`scholarship` | `internship` | `job` | `tender`), `org`, `city`, `deadline` (`YYYY-MM-DD`), `eligibility`, `summary`, `url`.
- **Optional fields:** `tags` (string array), `mode` (`onsite` | `remote` | `hybrid`), `stipend` (string), `level` (`undergraduate` | `graduate` | `fresh-graduate` | `experienced` | `vendor`).
