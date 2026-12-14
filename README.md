# SkillSwap

**Author:** Niladri Kumar Nath  
**Enrollment ID:** 2601070010

SkillSwap is a peer skill-exchange and community timebank web application designed around a tactile **Punch Card Timebank** aesthetic. Every member starts with 10 time credits, books open mentor sessions, and earns credits back by teaching what they know.

A public **Details** page lives at `/`, while the interactive application home lives at `/home`. The app works fully without signing in (using 6 demo members backed by `localStorage`) and optionally syncs per-visitor state to Firebase when configured.

---

## Modules

1. **Marketplace (`/marketplace`)** — Search by skill title or mentor, filter by category and level, sort by cost or rating, and browse offers styled as library index cards.
2. **Session booking (`SlotPicker`)** — Day-grouped, 15-minute-aligned time slots in a modal (desktop) or bottom sheet (mobile), with stamped-ticket booking confirmation.
3. **Wallet (`/wallet`)** — 10-hole punch card, passbook ledger (newest first), reconciliation formula (`10 starting + sum = balance`), an all-member **Ledger check** badge, and CSV export.
4. **My Sessions (`/sessions`)** — Status filter tabs (`All`, `Booked`, `Completed`, `Cancelled`), in-page cancellation confirmation with live 2-hour refund preview, and 1–5 star ratings for completed sessions.
5. **Mentor Desk (`/mentor`)** — Publish new offers with custom categories and multiple future slots, review your active offers, and mark learner bookings as completed to earn credits.

---

## Credit & Scheduling Rules

- **Starting credits:** Every member starts with **10 credits**.
- **Ledger as single source of truth:** Credit balances are never stored separately; `balance = 10 + sum(ledger amounts)` for that member.
- **Booking limits:** A learner can hold at most **3 active (`Booked`) sessions** at once, and cannot book overlapping time windows (checked using `startTs` and `durationMin`; touching end-to-start slots are allowed).
- **Session pricing:** Offers cost **1 to 5 credits** and run for **30 or 60 minutes**.
- **2-hour cancellation rule:** Cancelling **2 hours or more** before start gives a **100% refund**; cancelling under 2 hours refunds `Math.floor(cost * 0.5)` (e.g., cost 3 refunds 1; cost 1 refunds 0, still recorded in the ledger).
- **Completion & rating:** Only the offer's mentor can mark a `Booked` session `Completed`, and only at or after its start time (`now >= startTs`). Cancelled sessions can never be completed. Completed sessions can be rated once (1–5 integer).

---

## Architecture

- `src/engine.js` — Pure, framework-free rules engine (`bookSlot`, `cancelBooking`, `completeBooking`, `rateBooking`, `createOffer`, `getBalance`, `getAverageRating`, `getOpenSlots`, `getMemberBookings`, `getMentorBookings`, `getRefundPreview`, `assertLedgerReconciles`). Every mutating function returns `{ ok: true, state, ... }` or `{ ok: false, error }`.
- `src/seed.js` — Generates initial demo state (`schemaVersion: 1`) relative to `Date.now()` with 6 demo members, 14 offers across 6 categories, 15-minute-aligned slots (including ~1h, ~5h, and overlapping slots), and 2 past-start `Booked` sessions.
- `src/storage.js` — `localStorage` adapter (`load`, `save`, `clear`).
- `src/firebase.js` — Optional Firebase wrapper (Anonymous Auth, Google sign-in via `linkWithPopup` / `signInWithCredential`, and Firestore `states/{uid}` persistence). Exports `null`s if env vars are missing.
- `src/store.jsx` — React context connecting UI actions to `engine.js`, persisting immediately to `localStorage`, and debouncing cloud writes (600 ms) with `visibilitychange`/`pagehide` flush. Signed-in Google users receive their own member (`u-<uid>`, `isSelf: true`) with 10 starting credits.
- `HashRouter` is used for routing so static hosts (GitHub Pages, Netlify, Vercel, Firebase Hosting) work without server rewrite rules.

---

## Running Locally

```bash
cd skillswap
npm install
npm run dev
```

Run the rules engine test suite and production build:

```bash
node src/engine.test.js
npm run build
```

---

## Environment Variables & Firebase Setup

Copy `.env.example` to `.env.local` and fill in your Firebase web app values (do not commit `.env.local`):

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`

If any of these variables are omitted, SkillSwap automatically runs in local-only (`localStorage`) mode.

### Firebase Console Configuration
1. **Authentication → Sign-in method:** Enable **Anonymous** and **Google**.
2. **Authentication → Settings → Authorized domains:** Add your local (`localhost`) and production hosting domain.
3. **Firestore Database → Rules:** Restrict `states/{uid}` to its authenticated owner:
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /states/{uid} {
         allow read, write: if request.auth != null && request.auth.uid == uid;
       }
     }
   }
   ```

---

## Self-Test Scenarios (Also in `/guide`)

Open the in-app **Demo guide** at `/guide` (linked in the desktop spine footer and mobile top bar) for an interactive checklist with one-click member switching:

1. **Book with 10 credits → balance 7:** As Maya Lin, book `Fingerstyle Acoustic Guitar Basics` (cost 3) in Marketplace.
2. **Insufficient credits:** As Elena Rostova, book a 5-credit and a 4-credit offer, then try a 3-credit offer.
3. **Own offer block:** As Maya Lin, click **Your offer** on `React Hooks & State Architecture`.
4. **Taken slot block:** In `SlotPicker`, select a `Taken` slot and click **Confirm booking**.
5. **4th active booking block:** As Tariq Hassan, book 3 non-overlapping offers, then attempt a 4th.
6. **Overlap block:** As Tariq Hassan, book the ~1h slot on `React Hooks & State Architecture`, then try the ~1h15m slot on `Editorial Typography & Grid Systems`.
7. **Cancel ≥ 2h (5h) → full refund:** Book the ~5h slot (cost 3), then cancel in **My Sessions** for a 3-credit refund.
8. **Cancel < 2h (1h) → 50% floor refund:** Book the ~1h slot (cost 3), then cancel in **My Sessions** for a 1-credit refund.
9. **Cancel Completed block:** After a mentor completes `SS-104A2`, click **Cancel session** as Aarav Mehta in **My Sessions**.
10. **Complete before start block:** As a mentor in **Mentor Desk**, click **Mark completed** on a future booking.
11. **Complete after start credits mentor:** As Aarav Mehta or Maya Lin, mark a past-start booking completed in **Mentor Desk** (+3 credits).
12. **Rate twice block:** Rate a completed session in **My Sessions**, then click **Rate again**.
13. **Zero valid future slots:** In **Mentor Desk**, remove all slots (or enter a past time) and click **Publish offer**.
14. **Ledger reconciliation:** Inspect **Wallet** to verify `10 starting + (ledger sum) = balance` and the **Ledger check** badge.

---

## Features & AI Tools

- **Core features:** Public Intro/Details page (`/`), Timebank Home (`/home`), Marketplace with search/filter/sort, SlotPicker modal/sheet, Wallet passbook with reconciliation, My Sessions with refund preview & ratings, Mentor Desk with offer creation & completion.
- **Optional features implemented:** CSV ledger export, Top Mentors leaderboard on `/home`, interactive `/guide` checklist, optional Google sign-in with anonymous account linking, and a dedicated personal member (`u-<uid>`) for signed-in users.
- **AI tools used:** Claude as architect and prompt planner; Antigravity with Gemini as builder.

---

## Known Issues & Limitations

- **Relative seed timestamps:** Seeded slots are generated relative to the visitor's first load time (`Date.now()`); if a session stays unrefreshed for days without resetting demo data, seeded slots will age into the past (use **Reset demo data** to regenerate).
- **Fictional demo members:** The 6 demo accounts (`Aarav Mehta`, `Maya Lin`, etc.) are local demo personas, not real users.
- **Client-side rule enforcement:** All booking, refund, and ledger rules execute in the browser (`src/engine.js`). Firestore security rules restrict `states/{uid}` to the authenticated `uid`, but the client is trusted for the contents of its own state document—there is no server-side validation.
- **Lint warnings:** `oxlint` reports 3 non-blocking warnings in `src/store.jsx` (Fast Refresh export warnings and a `setSyncStatus('offline')` call in the no-Firebase effect).
