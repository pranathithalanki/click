# Click. — Christmas Edition

Click. investigates learning gaps by asking about a target concept, checking relevant prerequisites, and offering practice and reassessment. The offline Christmas Edition uses manually curated Digital Logic Design content and runs without API credentials.

## Study a lecture tonight

In the project root, copy .env.example to .env.local if needed. Set GEMINI_API_KEY to your own Google AI Studio key. GEMINI_MODEL defaults to gemini-3.1-flash-lite. Never use a VITE_ prefix for secrets. Run npm.cmd run dev and use the localhost address printed by Vite. Restart after changing credentials.

Study Desk accepts a text PDF up to 25 MB or pasted notes. Check extracted equations, edit or highlight a section and choose Keep highlighted text only. Send 80 to 45,000 characters using Build my study tree. Google receives this text and focus, then relevant question context and each submitted answer. Do not send private material. Generated explanations and grading may be wrong. Verify against the lecture. Scans need OCR elsewhere.

Select an ornament and use Study now or Start diagnostic. Questions allow simpler explanations or skipping. Use Study Sprint for a time-boxed plan. Saved lectures and written answers remain in this browser on this origin. Reset progress affects the current tree only. The local API requires the Vite server, not a standalone copy of dist.

## Run locally

Use Node.js 22.12 or newer. From the repository root, run:

```powershell
npm.cmd install
npm.cmd run dev
```

Open the local URL printed by Vite. PowerShell commands use `npm.cmd`. In other shells, use `npm`. The offline demo needs no environment variables. The first installation needs access to the npm registry or a complete cached dependency set.

```powershell
npm.cmd test
npm.cmd run typecheck
npm.cmd run build
```

See [BUILD_STATUS.md](BUILD_STATUS.md) for the verification record and [DECISIONS.md](DECISIONS.md) for the engine rules. [PROJECT_SPEC.md](PROJECT_SPEC.md) contains the full product requirements.

## Try the mod-8 counter journey

1. On fresh progress, select **Synchronous counters**, leave the budget at 8, and start the diagnostic.
2. Choose `D0 = Q0, D1 = Q1, D2 = Q2`. Next-state logic should be investigated first. Answer `010, because D must copy current Q` on that question.
3. Answer the remaining prerequisite questions correctly. A rising edge is a low-to-high transition. A D flip-flop samples D. A combinational circuit's settled output is determined by its current inputs. The mod-4 wraparound is `11 → 00`.
4. Open the **Next-state logic** gift, read the example, and start reassessment. For `111 → 000`, choose `000`. In the target revisit, choose the explanation that the upper bit flips exactly when both lower bits are one.
5. Check the answer history and mastery under **Knowledge Tree** and **My Progress**. A wrong diagnosis answer followed by one successful reassessment produces developing mastery. Generate a study plan, then refresh and check that the session history and evidence remain available.

To test an alternate path, reset progress before the run so the original question is first. Select the ripple-clock answer on the first counter question, miss the clock question, and answer the next-state question correctly. Clock signals should become the evidence-supported gap. Missing both relevant branches can produce multiple gaps. A budget of 1 gives an inconclusive result after a wrong target answer. Choosing wrong answers during reassessment and the target revisit preserves the need for practice.

## Source layout

| Directory | Responsibility |
| --- | --- |
| `src/components`, `src/pages` | Navigation, original winter artwork, interactive tree and assessment forms |
| `src/models`, `src/datasets` | Zod schemas and manually curated lessons |
| `src/graph`, `src/diagnostic` | Graph indexing, traversal, and session transitions |
| `src/mastery`, `src/planning` | Evidence aggregation and study sprint planning |
| `src/persistence`, `src/ai` | Versioned storage and replaceable assessment provider |
| `src/theme`, `src/tests` | Tailwind tokens and engine tests |

## Current limits

The local provider scores curated choices against explicit rubrics. Scores are educational heuristics. Progress stays in the browser for the current origin. The Knowledge Tree can resume the latest session and displays history from prior sessions. The offline demo is independent of the optional Gemini lecture mode below.

## Christmas Edition

Home offers a preview that never writes evidence. Try a little demo starts a real synchronous counter session or continues an unfinished one. Study Desk opens the curated lesson. In Knowledge Tree, select an ornament or use List view. Read arrows from prerequisite to dependent. Dashed lines record the investigation, which works back toward prerequisites. Scroll within the graph or adjust zoom.

Untangle the Lights asks adaptive questions. Little Learning Gifts opens practice for supported gaps. Light It Up reassesses the same idea. After the example above, select Next-state logic and answer its alternate diagnostic correctly to see the mastery threshold in action. My Progress includes previous gifts, history, results and confirmed reset. Starting a new session archives prior answers. Only the latest session can resume.

Study Sprint accepts a time budget, multiple targets and adjustable exam priorities. The checklist is temporary. Assessment history and opened gifts persist in localStorage across refreshes. Offline here means local content and scoring, with no model or remote font requests. The app still needs the local server or a served build.

## Browser QA

After building, run `node scripts/journey.cjs` with Playwright available to Node and its Chromium browser installed. Optionally set CHROME_PATH to a compatible Chrome executable. The test uses a fresh browser profile, intercepts localhost requests to serve dist files, and writes real captures to [artifacts/screenshots](artifacts/screenshots). Playwright is optional external QA tooling. See BUILD_STATUS.md for results and dependency advisories.

