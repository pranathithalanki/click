import { Material } from '../components/Material'
import { ask } from '../ai/client'
import { courseSchema, makeDataset, gradeSchema, type Course } from '../ai/study'
import { skippedEvaluation } from '../diagnostic/engine'
import { z } from 'zod'
import { Home, Desk, Lights, Mochi, Parcel } from '../components/Winter'
import { Tree } from '../components/Tree'
import { useRef, useState } from 'react'
import { offlineProvider } from '../ai/assessment'
import { QuestionForm } from '../components/QuestionForm'
import { digitalLogic } from '../datasets/digitalLogic'
import { createDiagnosticEngine } from '../diagnostic/engine'
import { indexGraph } from '../graph/graph'
import { estimateMastery } from '../mastery/mastery'
import type { Progress, Session } from '../models/schemas'
import {
  loadProgress,
  newProgress,
  resetProgress,
  saveProgress,
  type ProgressStorage,
} from '../persistence/progress'
import { createStudyPlan } from '../planning/studyPlan'

const libraryKey = 'click.lectures.v1'
const librarySchema = z.array(z.object({ id: z.string().uuid(), course: courseSchema }))
type Library = z.infer<typeof librarySchema>
function loadLibrary() {
  try {
    const library = librarySchema.parse(JSON.parse(localStorage.getItem(libraryKey) ?? '[]'))
    const id = localStorage.getItem('click.active')
    return { library, id: library.find((item) => item.id === id)?.id ?? '', issue: '' }
  } catch {
    return {
      library: [],
      id: '',
      issue: 'Lecture storage is unavailable or invalid. Offline study is still available.',
    }
  }
}

export function App() {
  const [initial] = useState(loadLibrary)
  const [library, setLibrary] = useState<Library>(initial.library)
  const [id, setId] = useState(initial.id)
  const [notice, setNotice] = useState(initial.issue)
  const [entry, setEntry] = useState(initial.id ? 2 : 0)
  function switchTo(next: string) {
    try {
      localStorage.setItem('click.active', next)
    } catch {
      setNotice('Unable to remember the selected tree.')
    }
    setEntry(2)
    setId(next)
  }
  function save(course: Course) {
    const item = { id: crypto.randomUUID(), course }
    const next = [item, ...library]
    try {
      if (initial.issue) throw new Error()
      localStorage.setItem(libraryKey, JSON.stringify(next))
    } catch {
      setNotice('Storage unavailable. This new tree will only be available until refresh.')
    }
    setLibrary(next)
    switchTo(item.id)
  }
  const current = library.find((item) => item.id === id)
  return (
    <Study key={id} entry={entry} current={current} notice={notice} offline={() => switchTo('')}>
      {(open: () => void) => (
        <>
          <div>
            {library.length > 0 && (
              <section className="paper">
                <h3>My saved lectures</h3>
                {library.map((item) => (
                  <button
                    className="link"
                    key={item.id}
                    onClick={() => (item.id === id ? open() : switchTo(item.id))}
                  >
                    {item.course.title}
                  </button>
                ))}
              </section>
            )}
            <Material save={save} />
          </div>
        </>
      )}
    </Study>
  )
}

function Study({
  current,
  entry,
  notice,
  offline,
  children,
}: {
  current?: Library[number]
  entry: number
  notice: string
  offline: () => void
  children: (open: () => void) => React.ReactNode
}) {
  const [dataset] = useState(() => (current ? makeDataset(current.course) : digitalLogic))
  const [graph] = useState(() => indexGraph(dataset.graph))
  const [engine] = useState(() => createDiagnosticEngine(graph, dataset.lessons))
  const concepts = dataset.graph.concepts
  const title = (id: string) => graph.concepts.get(id)?.title ?? id
  const defaultId = current
    ? [...concepts].sort(
        (a, b) =>
          b.importance - a.importance || graph.dependents(b.id).length - graph.dependents(a.id).length,
      )[0].id
    : 'sync'
  const storageKey = (key: string) => (current ? key + '.' + current.id : key)
  const storage: ProgressStorage = {
    getItem: (key) => localStorage.getItem(storageKey(key)),
    setItem: (key, value) => localStorage.setItem(storageKey(key), value),
    removeItem: (key) => localStorage.removeItem(storageKey(key)),
  }
  const pages = ['Home', 'Study Desk', 'Knowledge Tree', 'Study Sprint', 'My Progress']
  const [page, setPage] = useState(entry)
  const [reading, setReading] = useState(false)
  const [importance, setImportance] = useState<Record<string, number>>({})
  function go(index: number) {
    setPage(index)
    requestAnimationFrame(() => {
      document.querySelector('main')?.focus()
      window.scrollTo(0, 0)
    })
  }
  const [loaded] = useState(() => loadProgress(storage, dataset))
  const [progress, setProgress] = useState(loaded.progress)
  const [message, setMessage] = useState(loaded.issue ?? '')
  const [target, setTarget] = useState(progress.sessions.at(-1)?.targetId ?? defaultId)
  const [budget, setBudget] = useState(current ? '4' : '8')
  const [busy, setBusy] = useState(false)
  const evaluating = useRef(false)
  const [minutes, setMinutes] = useState('35')
  const [planTargets, setPlanTargets] = useState<string[]>(current ? graph.topologicalOrder : [defaultId])
  const [showPlan, setShowPlan] = useState(false)
  const session = progress.sessions.at(-1)
  const evidence = progress.sessions
    .flatMap((item) => item.history.map((result) => result.evidence))
    .filter((e) => e.choiceId !== 'skip')
  const currentGift = session?.remainingRepairs[0]
  const plan =
    showPlan && minutes !== '' && Number.isSafeInteger(Number(minutes)) && Number(minutes) >= 0
      ? createStudyPlan(graph, Number(minutes), planTargets, evidence, importance)
      : null

  function update(next: Progress) {
    setProgress(next)
    try {
      saveProgress(storage, next)
      setMessage('')
    } catch {
      setMessage('Progress is available in this tab, but could not be saved on this device.')
    }
  }

  function replace(next: Session) {
    update({ ...progress, sessions: [...progress.sessions.slice(0, -1), next] })
  }

  async function answer(choiceId: string) {
    if (!session?.prompt || evaluating.current) return
    evaluating.current = true
    setBusy(true)
    try {
      setMessage('')
      const q = session.prompt.question
      const lesson = dataset.lessons[q.conceptId].gift
      const evaluation = !q.written
        ? await offlineProvider.evaluate(q, choiceId)
        : !choiceId
          ? skippedEvaluation
          : await ask(
              {
                action: 'grade',
                question: q.prompt,
                answer: choiceId,
                objective: q.competencies[0],
                summary: graph.concepts.get(q.conceptId)!.description,
                example: lesson.workedExample,
              },
              gradeSchema,
            )
      const next = engine.record(
        session,
        choiceId,
        evaluation,
        new Date().toISOString(),
        evidence.filter((item) => item.sessionId !== session.id),
      )
      replace(next)
      follow(next)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'The answer could not be recorded. Try again.')
    } finally {
      evaluating.current = false
      setBusy(false)
    }
  }

  const active = session && session.status !== 'complete'
  const prompt = session?.prompt
  const last = session?.history.at(-1)?.evidence
  const concept = graph.concepts.get(target)!
  const names = (ids: string[]) => ids.map(title).join(', ') || 'None'
  const mastery = (id: string) => estimateMastery(evidence.filter((e) => e.conceptId === id))
  const status = (id: string) => {
    const state = mastery(id).status
    if (state === 'mastered') return state
    const latest = [...progress.sessions].reverse().find((s) => s.visited.includes(id))
    if (latest?.gaps.includes(id) && state === 'gap') return 'supported'
    if (
      session?.pending.some((p) => p.conceptId === id) ||
      (session?.prompt?.from && prompt?.question.conceptId === id)
    )
      return 'suspected'
    if (session?.suspected.includes(id) && !session.visited.includes(id)) return 'suspected'
    if (
      latest &&
      latest.suspected.includes(id) &&
      !latest.history.some((h) => h.evidence.conceptId === id && h.evidence.score >= 0.75)
    )
      return 'suspected'
    return state === 'gap' ? 'suspected' : state
  }
  const ids = graph.topologicalOrder
  const lit = ids.filter((id) => status(id) === 'mastered')
  const gaps = ids.filter((id) => status(id) === 'supported')
  const suspects = ids.filter((id) => status(id) === 'suspected')
  const gifts = [...new Set(progress.sessions.flatMap((s) => s.openedGifts))]
  const checks = evidence.filter((e) => e.kind === 'reassessment')
  const summary = (
    <p>
      {lit.length} illuminated · {ids.filter((id) => mastery(id).assessmentCount).length} of {ids.length}{' '}
      assessed · {gaps.length} supported gaps
    </p>
  )
  function follow(s: Session) {
    setTarget(s.prompt?.question.conceptId ?? s.remainingRepairs[0] ?? s.targetId)
    setReading(true)
    requestAnimationFrame(() => document.getElementById('lesson')?.focus())
  }
  function start(id: string, limit = Number(budget)) {
    const next = engine.start(crypto.randomUUID(), id, limit, evidence)
    update({ ...progress, sessions: [...progress.sessions, next] })
    go(2)
    follow(next)
  }
  function inspect(id: string) {
    setTarget(id)
    setReading(false)
    go(2)
    requestAnimationFrame(() => document.getElementById('lesson')?.focus())
  }
  function gift(id: string) {
    const lesson = dataset.lessons[id].gift
    return (
      <article className="gift">
        <h3>{title(id)}</h3>
        <p>{lesson.explanation}</p>
        <b>Why it matters</b>
        <p>
          {graph.concepts.get(id)!.competencies.join(' ')}{' '}
          {graph.directDependents(id).length
            ? 'This helps you understand ' + names(graph.directDependents(id)) + '.'
            : 'This is the skill your target question tests.'}
        </p>
        <b>Worked example</b>
        <p>{lesson.workedExample}</p>
        <b>Try it</b>
        <p>{lesson.practiceExercise}</p>
        <b>Common misconception</b>
        <p>{graph.concepts.get(id)!.misconceptions.join(' ')}</p>
      </article>
    )
  }
  const history = (
    <details>
      <summary>Diagnostic history ({progress.sessions.length})</summary>
      {[...progress.sessions].reverse().map((item) => (
        <details key={item.id} className="ml-4 mt-2" open={item.id === session?.id}>
          <summary>
            {title(item.targetId)} · {item.status} · {item.history.length} answers
          </summary>
          <ol className="ml-6 list-decimal space-y-3">
            {item.history.map(({ question, evidence: result, reason }, index) => (
              <li key={index}>
                <p>
                  <strong>{title(question.conceptId)}</strong> · {result.kind}
                </p>
                <p>{reason}</p>
                <p>{question.prompt}</p>
                <p>
                  Answer:{' '}
                  {result.answer ??
                    question.choices.find((choice) => choice.id === result.choiceId)?.text ??
                    'Skipped'}
                </p>
                {result.choiceId !== 'skip' && (
                  <p>
                    Score: {Math.round(result.score * 100)}% · Confidence:{' '}
                    {Math.round(result.confidence * 100)}%
                  </p>
                )}
                <p>{result.feedback}</p>
                {result.misconceptions.length > 0 && <p>Misconceptions: {result.misconceptions.join(' ')}</p>}
                {result.missingIdeas.length > 0 && (
                  <p>Competency to practice: {result.missingIdeas.join(' ')}</p>
                )}
              </li>
            ))}
          </ol>
        </details>
      ))}
    </details>
  )

  const success = last && last.score >= 0.75 && last.confidence >= 0.7
  const suggestion = gaps[0] ?? suspects[0] ?? ids.find((id) => status(id) !== 'mastered') ?? defaultId
  return (
    <>
      <header>
        <nav>
          <button className="logo" disabled={busy} onClick={() => go(0)}>
            Click<span>.</span>
          </button>
          {pages.map((p, i) => (
            <button
              disabled={busy}
              key={p}
              aria-current={page === i ? 'page' : undefined}
              onClick={() => go(i)}
            >
              {p}
            </button>
          ))}
        </nav>
        <Lights />
      </header>
      <main key={page} tabIndex={-1}>
        {notice && <p role="alert">{notice}</p>}
        {current && (
          <p>
            <b>{current.course.title}</b> · Gemini study tree · Verify AI explanations and inferred links
            against your notes.
          </p>
        )}
        {!reading && <div role="status">{message}</div>}
        {page === 0 && (
          <Home
            desk={() => go(1)}
            demo={() => (current ? offline() : active ? (go(2), follow(session)) : start('sync', 8))}
          />
        )}
        {page === 1 && (
          <Desk open={() => (current ? offline() : inspect('sync'))}>{children(() => go(2))}</Desk>
        )}
        {page === 2 && (
          <>
            <h1>My Knowledge Tree</h1>
            {summary}
            <div className="split">
              <Tree
                dataset={dataset}
                selected={target}
                status={status}
                select={(id) => {
                  if (!busy) inspect(id)
                }}
                session={session}
              />
              <aside className="paper" id="lesson" tabIndex={-1}>
                {reading && session ? (
                  <>
                    <div className="intro">
                      <Mochi mood={success ? 'celebrating' : last ? 'encouraging' : 'thinking'} />
                      <div>
                        <small>
                          {title(session.targetId)} · {session.visited.length}/{session.budget}
                        </small>
                        <h2>
                          {currentGift && !prompt
                            ? 'Little Learning Gifts'
                            : prompt?.kind === 'reassessment'
                              ? 'Light It Up'
                              : prompt?.kind === 'target-revisit'
                                ? 'Back to your target'
                                : active
                                  ? 'Untangle the Lights'
                                  : 'Session review'}
                        </h2>
                      </div>
                    </div>
                    {last && (
                      <div
                        role="status"
                        key={session.history.length}
                        className={success ? 'feedback shine' : 'feedback'}
                      >
                        <strong>
                          {last.choiceId === 'skip' ? 'Skipped' : success ? 'Correct!' : 'Review'} ·{' '}
                          {title(last.conceptId)}
                        </strong>
                        <p>{last.feedback}</p>
                        {last.misconceptions.length > 0 && (
                          <p>Possible misconception · {last.misconceptions.join(' ')}</p>
                        )}
                        {last.missingIdeas.length > 0 && <p>Practice · {last.missingIdeas.join(' ')}</p>}
                        <b>
                          {status(last.conceptId) === 'mastered'
                            ? 'You made it click! Mastered'
                            : 'Current estimate · ' + status(last.conceptId)}
                        </b>
                      </div>
                    )}
                    {session.diagnosis && (
                      <div>
                        <h3>
                          {session.diagnosis === 'target-understood'
                            ? 'Target understood'
                            : session.diagnosis === 'supported'
                              ? 'At diagnosis · supported gaps'
                              : 'Inconclusive findings'}
                        </h3>
                        {session.gaps.length > 0 && names(session.gaps)}
                        {session.suspected.length > 0 && (
                          <p>Suspected at diagnosis · {names(session.suspected)}</p>
                        )}
                        {session.stopReason === 'budget' && (
                          <p>Question limit reached. Try a larger budget.</p>
                        )}
                        {session.revisitOutcome && (
                          <p>Target revisit · {session.revisitOutcome.replaceAll('-', ' ')}</p>
                        )}
                      </div>
                    )}
                    {session.status === 'remediating' &&
                      currentGift &&
                      (session.openedGifts.includes(currentGift) ? (
                        <>
                          {gift(currentGift)}
                          <button onClick={() => replace(engine.beginReassessment(session))}>
                            Begin reassessment
                          </button>
                        </>
                      ) : (
                        <button className="parcel" onClick={() => replace(engine.openGift(session))}>
                          <Parcel />
                          Open gift for {title(currentGift)}
                        </button>
                      ))}
                    {prompt && (
                      <>
                        <h3>{title(prompt.question.conceptId)}</h3>
                        <p>{prompt.reason}</p>
                        {current && (
                          <details key={prompt.question.id}>
                            <summary>Explain more simply</summary>
                            {gift(prompt.question.conceptId)}
                          </details>
                        )}
                        <div role="alert">{message}</div>
                        <QuestionForm
                          key={session.id + session.history.length}
                          question={prompt.question}
                          busy={busy}
                          submit={answer}
                        />
                      </>
                    )}
                    {last?.kind === 'reassessment' && !success && (
                      <details>
                        <summary>Review the gift again</summary>
                        {gift(last.conceptId)}
                      </details>
                    )}
                    {!active && (
                      <>
                        <button onClick={() => inspect(suggestion)}>Practice {title(suggestion)}</button>{' '}
                        <button className="quiet" onClick={() => go(3)}>
                          Plan a sprint
                        </button>
                      </>
                    )}
                    <button disabled={busy} className="link" onClick={() => setReading(false)}>
                      Explore concepts
                    </button>
                  </>
                ) : (
                  <>
                    {active && (
                      <button onClick={() => follow(session)}>Resume {title(session.targetId)}</button>
                    )}
                    {session && !active && (
                      <button className="link" onClick={() => follow(session)}>
                        View last result
                      </button>
                    )}
                    <label>
                      Selected concept
                      <select value={target} onChange={(e) => setTarget(e.target.value)}>
                        {concepts.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.title}
                          </option>
                        ))}
                      </select>
                    </label>
                    <h2>{concept.title}</h2>
                    <p>{concept.description}</p>
                    <details key={target}>
                      <summary>Study now · explanation and worked example</summary>
                      {gift(target)}
                    </details>
                    <b>Prerequisites</b>
                    <p>{names(graph.directPrerequisites(target))}</p>
                    <b>Unlocks</b>
                    <p>{names(graph.directDependents(target))}</p>
                    <p>
                      {status(target)} · {mastery(target).assessmentCount} answers{' '}
                      {mastery(target).score !== null &&
                        '· ' + Math.round(mastery(target).score! * 100) + '% estimate'}
                    </p>
                    <small>
                      Mastery needs two distinct successful questions and a weighted score of at least 75%.
                    </small>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault()
                        if (
                          !active ||
                          confirm(
                            'Archive this session and start another? Your answers will stay in history.',
                          )
                        )
                          start(target)
                      }}
                    >
                      <label>
                        Question budget{' '}
                        <input
                          type="number"
                          min="1"
                          max="100"
                          required
                          value={budget}
                          onChange={(e) => setBudget(e.target.value)}
                        />
                      </label>
                      <button>Start diagnostic</button>
                    </form>
                    {gifts.includes(target) && (
                      <details>
                        <summary>Reopen gift</summary>
                        {gift(target)}
                      </details>
                    )}
                  </>
                )}
                {history}
              </aside>
            </div>
          </>
        )}

        {page === 3 && (
          <>
            <h1>Christmas Study Sprint</h1>
            <p>
              Pick your targets and rate exam importance from 1 to 5. We’ll make room for prerequisites first.
            </p>
            <div className="split planner">
              <form
                className="paper"
                onSubmit={(e) => {
                  e.preventDefault()
                  setShowPlan(true)
                  requestAnimationFrame(() => document.getElementById('plan')?.focus())
                }}
              >
                <label>
                  Available minutes{' '}
                  <input
                    type="number"
                    required
                    min="0"
                    max="10080"
                    value={minutes}
                    onChange={(e) => {
                      setMinutes(e.target.value)
                      setShowPlan(false)
                    }}
                  />
                </label>
                <fieldset>
                  <legend>Targets & exam importance</legend>
                  {concepts.map((c) => (
                    <div className="row" key={c.id}>
                      <label>
                        <input
                          type="checkbox"
                          checked={planTargets.includes(c.id)}
                          onChange={(e) => {
                            setPlanTargets(
                              e.target.checked
                                ? [...planTargets, c.id]
                                : planTargets.filter((id) => id !== c.id),
                            )
                            setShowPlan(false)
                          }}
                        />{' '}
                        {c.title}
                      </label>
                      <select
                        aria-label={c.title + ' importance'}
                        value={importance[c.id] ?? c.importance}
                        onChange={(e) => {
                          setImportance({ ...importance, [c.id]: +e.target.value })
                          setShowPlan(false)
                        }}
                      >
                        {[1, 2, 3, 4, 5].map((i) => (
                          <option key={i}>{i}</option>
                        ))}
                      </select>
                    </div>
                  ))}
                </fieldset>
                <button disabled={!planTargets.length}>Generate study plan</button>
              </form>
              <section className="paper checklist" tabIndex={-1} id="plan">
                <Mochi mood={plan ? 'encouraging' : 'sleepy'} />
                <h2>My revision list</h2>
                {plan ? (
                  <>
                    <p>
                      {plan.totalMinutes} of {plan.availableMinutes} minutes scheduled (estimated)
                    </p>
                    <ol>
                      {plan.activities.map((item) => (
                        <li key={item.conceptId}>
                          <label>
                            <input type="checkbox" /> {title(item.conceptId)} · {item.minutes} min
                          </label>
                          <p>{item.explanation}</p>
                          <small>Needs · {names(graph.directPrerequisites(item.conceptId))}</small>
                          <button className="link" onClick={() => inspect(item.conceptId)}>
                            Study this concept
                          </button>
                        </li>
                      ))}
                    </ol>
                    <h3>Deferred</h3>
                    {plan.deferred.length
                      ? plan.deferred.map((d) => (
                          <p key={d.conceptId}>
                            <b>{title(d.conceptId)}</b> · {d.reason}
                          </p>
                        ))
                      : 'Nothing deferred. Mastered concepts are skipped.'}
                  </>
                ) : (
                  <p>Your study plan will appear here. Checks are for this visit only.</p>
                )}
              </section>
            </div>
          </>
        )}
        {page === 4 && (
          <>
            <h1>My Winter Wonderland</h1>
            <div className="split planner">
              <section className="paper">
                <Mochi mood={lit.length ? 'celebrating' : session ? 'curious' : 'sleepy'} />
                <h2>{session ? 'Your lights so far' : 'Ready for your first light?'}</h2>
                {summary}
                <p>Illuminated · {names(lit)}</p>
                <p>Supported gaps · {names(gaps)}</p>
                <p>Suspected · {names(suspects)}</p>
                {active ? (
                  <button
                    onClick={() => {
                      go(2)
                      follow(session)
                    }}
                  >
                    Resume {title(session.targetId)}
                  </button>
                ) : (
                  <button onClick={() => inspect(suggestion)}>Next up · {title(suggestion)}</button>
                )}
              </section>
              <section className="paper">
                <h2>Little Learning Gifts</h2>
                <p>{checks.length} completed with reassessment</p>
                {gifts.map((id) => (
                  <details key={id}>
                    <summary>Reopen {title(id)}</summary>
                    {gift(id)}
                  </details>
                ))}
                {checks.map((e, i) => (
                  <p key={i}>
                    {title(e.conceptId)} ·{' '}
                    {e.score >= 0.75 && e.confidence >= 0.7 ? 'Correct' : 'Needs practice'}
                  </p>
                ))}
                {history}
                <button
                  className="link"
                  disabled={busy}
                  onClick={() => {
                    if (!window.confirm('Reset progress for this tree only?')) return
                    try {
                      resetProgress(storage)
                      setProgress(newProgress())
                      setShowPlan(false)
                      setReading(false)
                      setTarget(defaultId)
                      setPlanTargets(current ? graph.topologicalOrder : [defaultId])
                      setImportance({})
                      setMessage('Progress reset.')
                    } catch {
                      setMessage('Saved progress could not be reset.')
                    }
                  }}
                >
                  Reset progress
                </button>
              </section>
            </div>
          </>
        )}
      </main>
      <footer>
        Click. Christmas Edition ·{' '}
        {current
          ? 'Gemini · written answers evaluated online'
          : 'Offline Demo — curated questions and local evaluation.'}
      </footer>
    </>
  )
}
