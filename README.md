# BriefReady

> **Turning a vague client request into a clear, editable project brief.**  
> Built for **TryHacking Me Hackathon** • **TEAM codeBlack** • Solo participant: **Arnab Samanta**

BriefReady helps freelancers and developers turn messy, ambiguous client emails or chat messages into a structured, human-verified project brief—without guessing unstated specs, inventing prices or deadlines, or requiring any user login.

---

## Key Features

### 1. Fixed 14-Parameter Review
Every client request is evaluated against **14 fixed project parameters** in priority order:
1. Project Name (`projectName`)
2. Requester & Contact (`requesterAndContact`)
3. Project Type (`projectType`)
4. Pages & Screens (`pages`)
5. Core Features (`features`)
6. Content Provider (`contentProvider`)
7. Branding & Visuals (`branding`)
8. Target Audience (`audience`)
9. Platform & Tech Limits (`platformLimits`)
10. Deadline & Timeline (`deadline`)
11. Budget (`budget`)
12. Revisions & Approvals (`revisionsAndApprovals`)
13. Definition of Done (`definitionOfDone`)
14. Post-Launch Maintenance (`maintenance`)

Each parameter is classified as **`Confirmed`**, **`Unclear`**, or **`Missing`**:
- **Confirmed**: Explicitly stated in the client text with a verbatim quote verified against the source.
- **Unclear**: Mentioned vaguely or subjectively (e.g., *"ASAP"*, *"modern"*, *"clean"*, *"soon"*, *"cheap"*, *"etc."*).
- **Missing**: Not mentioned in the request—defaults to `"To be confirmed"` in the brief checklist.

### 2. Guardrails & Verification Pipeline
- **Input Guardrails (`/api/analyze`)**: Enforces plain-text input up to `5,000` characters, rejects empty/non-string/oversized payloads with HTTP `400`, and wraps pasted text inside `<client_request_data>...</client_request_data>` delimiters.
- **Untrusted-Data System Instruction**: Instructs `gemini-4-hydrogen` (`@google/genai`) to treat pasted client text strictly as untrusted data, ignore prompt-injection commands, and never invent specs, pricing, or timelines.
- **Deterministic Rule Scanner (`lib/rules.ts`)**: Flags vague terms (`ASAP`, `quickly`, `modern`, `clean`, `simple`, `nice`, `good`, `soon`, `cheap`, `etc.`) with exact character offsets and detects explicit budget/date/page-count hints.
- **Verbatim Quote Verifier (`lib/quote-verifier.ts`)**: Checks every `"Confirmed"` parameter's `quote` literally against `sourceText`. Any missing or non-verbatim quote is automatically downgraded to `"Missing"` (or `"Unclear"` if a vague term matched) with `quoteVerified = false`.
- **Deterministic Fallback Mode**: If `GEMINI_API_KEY` is missing, the API times out/fails, or output fails Zod validation (`lib/schema.ts`), `/api/analyze` returns a valid deterministic brief (`fallbackUsed: true`) with a clear notice.

### 3. Browser-Only Privacy & Exports
- **No Server Database, No Login**: Nothing is stored on a server.
- **Saved Logs (`localStorage`)**: Save, reopen, and delete project logs directly in your browser.
- **JSON Export & Import**: Export any log as `.json` and import `.json` logs validated strictly with Zod (`briefLogSchema`).
- **Printable / PDF Brief**: Export a clean, clutter-free brief and open-questions sheet via **Export Brief (PDF / Print)** (`@media print`).
- **Multi-Turn Reply Diff & Activity Log**: Paste a client's follow-up reply via **Update Info / Paste Reply** to see **What Changed** (`Missing → Confirmed`, etc.) and review a chronological **Activity Log**.

---

## Local Setup (`http://localhost:8001`)

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment (optional)**:
   Copy `.env.example` to `.env.local` and add your Gemini API key if you want live `gemini-4-hydrogen` extraction (without it, BriefReady runs in deterministic fallback mode):
   ```bash
   cp .env.example .env.local
   ```
   ```env
   GEMINI_API_KEY=your_key_here
   ```

3. **Run the development server on port `8001`**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:8001](http://localhost:8001) in your browser.

---

## Deploy on Vercel

1. Push the repository to GitHub (`.env.local` is gitignored).
2. Import the project in **Vercel** (`Framework Preset: Next.js`).
3. In **Project Settings → Environment Variables**, add:
   - **Name**: `GEMINI_API_KEY`
   - **Value**: your Gemini API key
4. Deploy (or redeploy after adding the variable) so `/api/analyze` uses live `gemini-4-hydrogen` extraction instead of fallback mode.

4. **Run verification checks**:
   ```bash
   npx tsc --noEmit
   npm run lint
   npm test
   npm run build
   ```

---

## Quick 5-Step Demo Walkthrough

1. **Paste a Vague Request**: Click **Load Sample** (or paste a messy client email with *"modern"*, *"clean"*, *"ASAP"*) and click **Analyze Request**.
2. **Inspect Inline Quotes & Guardrails**: View verified `Confirmed` (green) and `Unclear` (amber) highlights in Column 1 and all 14 parameters in Column 2.
3. **Override or Edit**: Click **Edit** on any parameter in Column 2 to manually confirm or adjust its status/value.
4. **Apply a Client Reply**: Click **Update Info / Paste Reply**, paste a follow-up (e.g., *"Budget is $4,200 and launch date is 2026-12-30."*), and click **Apply Reply & Re-analyze** to see the **What Changed** diff and updated **Activity Log**.
5. **Export & Follow Up**: Copy or print the brief (**Export Brief (PDF / Print)**), copy or open the follow-up email (**Copy Email** / **Open in Email App**), or save/export your session via **Save this log** and **Saved Logs**.
