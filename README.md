# Click. Christmas Edition

**Make it click.**

A student wires a counter that never counts. Should they review clock signals, or have they misunderstood what a flip-flop should store? Click follows the student's answers back through a **Knowledge Tree** to find the next idea worth practising.

[Read the hackathon report (PDF, 1.15 MB)](Click_Hackathon_Report.pdf) | [Run locally](#run-locally) | [Follow the counter demo](#mod-8-counter-walkthrough)

![Click Knowledge Tree with the synchronous counter investigation and a next-state logic learning gift](artifacts/screenshots/gap.png)

## The problem

An incorrect answer points to a symptom. Repeating the same advanced question can leave a much earlier misunderstanding untouched.

## How Click helps

| Step | What the learner sees |
| --- | --- |
| Map | Explore prerequisite arrows between ornaments, zoom and scroll, or use List view. |
| Investigate | **Untangle the Lights** asks targeted questions and explains why each branch matters. Dashed lines trace the investigation. |
| Practise | **Little Learning Gifts** offers a worked example and practice for a gap supported by answers. |
| Check | **Light It Up** reassesses the idea before returning to the original problem. **My Progress** keeps the answer history. |
| Plan | **Study Sprint** orders work for multiple targets within a time budget, with adjustable exam priorities. |

**What makes Click different?** A conversational tutor can suggest what went wrong. Click makes that suggestion testable. Gemini can draft a lesson and evaluate writing, while application code decides which prerequisite to check, when evidence is insufficient and what to schedule. The complete Digital Logic Design demo runs without a key.

## Run locally

Use Node.js 22.12 or newer. From the repository root in PowerShell, run

```powershell
npm.cmd ci
npm.cmd run dev
```

Use `npm` in other shells. Installation needs registry access or a complete dependency cache. Open the localhost URL printed by Vite.

### Offline demonstration

Choose **Try a little demo** to start a real synchronous counter session or continue an unfinished one. The home preview saves no evidence. To choose your own target, open the curated lesson from **Study Desk** and select an ornament in **Knowledge Tree**.

The demo uses local questions, rubrics and fonts. Keep the local server running or serve the built files. No environment variables or model calls are required.

## Optional Gemini setup

Copy the template only if you have no local configuration yet.

```powershell
Copy-Item .env.example .env.local
```

Set `GEMINI_API_KEY` in `.env.local` to your own Google AI Studio key. Optionally set `GEMINI_MODEL` (default `gemini-3.1-flash-lite`). Keep secrets out of Git and never prefix them with `VITE_`. Restart `npm.cmd run dev` after edits. The local study API requires the Vite development server. A standalone build supports the curated demo only.

### Study a PDF or your own notes

1. Open **Study Desk**. Paste notes or choose an unlocked text PDF up to 25 MB. PDF.js extracts text locally. Split documents over 600,000 extracted characters and run OCR elsewhere for scans.
2. Check equations and page order. Edit the preview or select a passage and choose **Keep highlighted text only**.
3. Leave 80 to 45,000 characters, add a focus if useful and choose **Build my study tree**.
4. Select an ornament. Open **Study now** for an example or **Start diagnostic** to write an answer. Ask for a simpler explanation or skip a question as needed.

## System architecture

React 19 and TypeScript power the interface. Vite 7 serves the app and local middleware. Tailwind CSS 4, Fredoka and Nunito style the winter theme. Zod checks data at boundaries.

```mermaid
flowchart TD
  PDF[PDF.js text or pasted notes] -->|Selected material| API[Local Vite study API]
  UI[React study interface] -->|Written answer and context| API
  API <--> G[Gemini generateContent]
  API --> Z[Zod validation]
  Z -->|Course| DAG[Concept graph]
  Z -->|Evaluation| E[Diagnostic engine]
  C[Curated Digital Logic Design] --> DAG
  C --> R[Local choice rubrics] --> E
  DAG --> E
  E -->|Next question or learning gift| UI
  E --> M[Mastery estimates]
  E --> H[(Browser history in localStorage)]
  DAG --> S[Study Sprint]
  M --> S
```

### How the adaptive diagnostic works

1. **Start at the target.** Edges point from prerequisite to dependent. A strong, reliable target answer ends the investigation without assigning mastery to its prerequisites.
2. **Work backwards.** For an answer that falls short, queue unvisited direct prerequisites. Rank candidates by choice-specific relevance, prior need and downstream impact. Stop when the queue empties or the question budget runs out.
3. **Separate suspicion from evidence.** A supported gap needs a score below 0.40 with confidence at least 0.70. Every direct prerequisite must also have a reliable score of at least 0.75 in this investigation. A weak leaf has no such prerequisites. Unresolved suspicions can leave the diagnosis inconclusive.
4. **Update mastery separately.** Weight scores by confidence and multiply older accumulated weights by 0.65 per new observation. Mastery requires a weighted score of at least 0.75, strong reliable results on two distinct questions and a strong latest reliable answer. Skips add no mastery evidence.
5. **Schedule ready work.** Include all prerequisites of selected targets. Rank by need, exam importance and downstream impact per estimated minute. Pick the highest-ranked item that fits and whose prerequisites are mastered or already scheduled. Explain deferrals.

## Mod-8 counter walkthrough

1. On fresh progress, select **Synchronous counters**, leave the budget at 8, and start the diagnostic.
2. Choose `D0 = Q0, D1 = Q1, D2 = Q2`. Next-state logic should be investigated first. Answer `010, because D must copy current Q` on that question.
3. Answer the remaining prerequisite questions correctly. A rising edge is a low-to-high transition. A D flip-flop samples D. A combinational circuit's settled output is determined by its current inputs. The mod-4 wraparound is `11 → 00`.
4. Open the **Next-state logic** gift, read the example, and start reassessment. For `111 → 000`, choose `000`. In the target revisit, choose the explanation that the upper bit flips exactly when both lower bits are one.
5. Check the answer history and mastery under **Knowledge Tree** and **My Progress**. A wrong diagnosis answer followed by one successful reassessment produces developing mastery. Generate a study plan, then refresh and check that the session history and evidence remain available.

To test an alternate path, reset progress before the run so the original question is first. Select the ripple-clock answer on the first counter question, miss the clock question, and answer the next-state question correctly. Clock signals should become the evidence-supported gap. Missing both relevant branches can produce multiple gaps. A budget of 1 gives an inconclusive result after a wrong target answer. Choosing wrong answers during reassessment and the target revisit preserves the need for practice.

| Investigate the target | Practise the missing idea |
| --- | --- |
| ![Counter question and choices](artifacts/screenshots/diagnosis.png) | ![Next-state logic worked example](artifacts/screenshots/gift.png) |

For one more check, select **Next-state logic** and answer its alternate diagnostic correctly to see the mastery threshold in action.

## Privacy and limitations

- Google receives selected text and focus for generation, then question context and submitted answers for grading. Avoid private material. Check generated content and grading against the lecture.
- Saved lectures, answers and opened gifts stay in this browser's localStorage for the current origin. New sessions archive prior answers. Only the latest session resumes. Confirmed reset affects the current tree. Sprint ticks are temporary.
- Offline scoring covers curated choices. Mastery scores are educational heuristics without clinical or scientific validation.

## Deployment

For the curated demo, run `npm.cmd run build` and publish the contents of `dist/` at the root of a static host. To check the build locally, run `npm.cmd exec -- vite preview` and open the printed URL. Choose **Try a little demo** and follow the [counter walkthrough](#mod-8-counter-walkthrough).

The static bundle excludes the development middleware. For a hosted Gemini workflow, implement a server-side `/api/study` endpoint using the validation and provider logic in [server/study.ts](server/study.ts). Keep the API key on the server. Use the [local setup](#optional-gemini-setup) to demonstrate this workflow today.

## Verification

```powershell
npm.cmd test
npm.cmd run typecheck
npm.cmd run build
npm.cmd audit
npm.cmd audit --omit=dev
```

All 29 Vitest tests passed across two files. Typechecking and the production build passed. The previous production audit reported zero vulnerabilities. The previous full audit reported two critical and one moderate finding in the Vitest development chain (including @vitest/mocker and tinypool). The proposed fix requires a breaking upgrade and remains pending.

Gemini tests used injected responses. Live Gemini was not verified. The screenshots come from the existing browser journey, which was not rerun for this documentation update.

### Browser QA

After building, run `node scripts/journey.cjs` with Playwright available to Node and its Chromium browser installed. Optionally set CHROME_PATH to a compatible Chrome executable. The test uses a fresh browser profile, intercepts localhost requests to serve dist files, and writes real captures to [artifacts/screenshots](artifacts/screenshots). Playwright is optional external QA tooling. See BUILD_STATUS.md for results and dependency advisories.

## Future enhancements

Test the Vitest upgrade, expand keyboard and screen-reader coverage, and review additional curated subjects with educators.

## Source layout

| Directory | Responsibility |
| --- | --- |
| `src/components`, `src/pages` | Navigation, original winter artwork, interactive tree and assessment forms |
| `src/models`, `src/datasets` | Zod schemas and manually curated lessons |
| `src/graph`, `src/diagnostic` | Graph indexing, traversal, and session transitions |
| `src/mastery`, `src/planning` | Evidence aggregation and study sprint planning |
| `src/persistence`, `src/ai` | Versioned storage and replaceable assessment provider |
| `src/theme`, `src/tests` | Tailwind tokens and engine tests |

The local Gemini middleware lives in `server/study.ts`. See [engine decisions](DECISIONS.md), [verification history](BUILD_STATUS.md) and [product requirements](PROJECT_SPEC.md).
