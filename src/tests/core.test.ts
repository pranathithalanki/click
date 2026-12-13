import assert from 'node:assert/strict'
import { test } from 'vitest'
import { offlineProvider } from '../ai/assessment'
import { digitalLogic } from '../datasets/digitalLogic'
import { createDiagnosticEngine } from '../diagnostic/engine'
import { indexGraph, validateGraph, uniqueEdges } from '../graph/graph'
import { estimateMastery } from '../mastery/mastery'
import type { Evidence, Session } from '../models/schemas'
import { loadProgress, newProgress, progressKey, resetProgress, saveProgress } from '../persistence/progress'
import { createStudyPlan } from '../planning/studyPlan'

const graph = indexGraph(digitalLogic.graph)
const engine = createDiagnosticEngine(graph, digitalLogic.lessons)
const stamp = '2026-01-01T00:00:00.000Z'

async function answer(session: Session, choice: string, confidence = 1) {
  assert.ok(session.prompt)
  const evaluation = await offlineProvider.evaluate(session.prompt.question, choice)
  return engine.record(session, choice, { ...evaluation, confidence }, stamp)
}

async function diagnose(incorrect: readonly string[], targetChoice = 'incorrect', budget = 15) {
  let session = await answer(engine.start('demo', 'sync', budget), targetChoice)
  while (session.status === 'investigating') {
    const conceptId = session.prompt!.question.conceptId
    session = await answer(session, incorrect.includes(conceptId) ? 'incorrect' : 'correct')
  }
  return session
}

function evidence(questionId: string, score: number, confidence = 1): Evidence {
  return {
    kind: 'diagnostic', sessionId: 'demo', conceptId: 'next', questionId, choiceId: 'correct', timestamp: stamp,
    score, confidence, feedback: 'Result', misconceptions: [], missingIdeas: [],
  }
}

function memoryStorage() {
  const data = new Map<string, string>()
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value) },
    removeItem: (key: string) => { data.delete(key) },
  }
}

test('curated graph is valid and has a complete lesson for each of 15 concepts', () => {
  assert.equal(graph.concepts.size, 15)
  assert.deepEqual(validateGraph(digitalLogic.graph), [])
  for (const [id, lesson] of Object.entries(digitalLogic.lessons)) {
    assert.equal(lesson.gift.conceptId, id)
    assert.notEqual(lesson.diagnostic[0].id, lesson.reassessment[0].id)
    assert.ok(lesson.diagnostic[0].competencies.length)
  }
  assert.equal(Object.keys(digitalLogic.lessons).length, 15)
})

test('topological ordering respects every edge', () => {
  for (const edge of digitalLogic.graph.edges) {
    assert.ok(graph.topologicalOrder.indexOf(edge.prerequisite) < graph.topologicalOrder.indexOf(edge.dependent))
  }
})

test('direct and transitive lookup follow the prerequisite direction', () => {
  assert.deepEqual(graph.directPrerequisites('sync'), ['next', 'clock'])
  assert.ok(graph.transitivePrerequisites('sync').includes('boolean'))
  assert.ok(graph.dependents('boolean').includes('sync'))
  assert.ok(graph.canReach('dff', 'updown'))
  assert.equal(graph.canReach('sync', 'dff'), false)
  assert.equal(graph.canReach('missing', 'missing'), false)
})

test('duplicate edges are reported and can be removed', () => {
  const edges = [...digitalLogic.graph.edges, digitalLogic.graph.edges[0]]
  assert.equal(uniqueEdges(edges).duplicates.length, 1)
  assert.deepEqual(uniqueEdges(edges).unique, digitalLogic.graph.edges)
  assert.match(validateGraph({ ...digitalLogic.graph, edges }).join(), /Duplicate edge/)
})

test('invalid concept references and duplicate concept IDs are rejected', () => {
  const invalid = { concepts: [...digitalLogic.graph.concepts, digitalLogic.graph.concepts[0]],
    edges: [...digitalLogic.graph.edges, { prerequisite: 'missing', dependent: 'sync' }] }
  assert.match(validateGraph(invalid).join(), /Invalid concept reference/)
  assert.throws(() => indexGraph(invalid), /Duplicate concept/)
})

test('self loops and multivertex cycles are detected', () => {
  assert.match(validateGraph({ ...digitalLogic.graph,
    edges: [...digitalLogic.graph.edges, { prerequisite: 'sync', dependent: 'sync' }] }).join(), /Self-loop/)
  assert.match(validateGraph({ ...digitalLogic.graph,
    edges: [...digitalLogic.graph.edges, { prerequisite: 'sync', dependent: 'dff' }] }).join(), /cycle/)
})

test('a correct target answer leaves prerequisites unassessed', async () => {
  const result = await diagnose([], 'correct')
  assert.equal(result.diagnosis, 'target-understood')
  assert.deepEqual(result.visited, ['sync'])
  assert.deepEqual(result.gaps, [])
})

test('a repeated target uses a fresh diagnostic question when available', async () => {
  const original = await answer(engine.start('original', 'sync', 8), 'correct')
  const repeated = engine.start('repeated', 'sync', 8, original.history.map(item => item.evidence))
  assert.equal(repeated.prompt?.question.id, 'sync-followup')
})

test('different errors select different prerequisite paths and supported gaps', async () => {
  const nextState = await diagnose(['next'])
  const clock = await diagnose(['clock'], 'clock-error')
  assert.equal(nextState.visited[1], 'next')
  assert.equal(clock.visited[1], 'clock')
  assert.deepEqual(nextState.gaps, ['next'])
  assert.deepEqual(clock.gaps, ['clock'])
  assert.match(nextState.history[1].reason, /possible weakness/)
  assert.equal(new Set(nextState.visited).size, nextState.visited.length)
})

test('two independent supported gaps can coexist', async () => {
  const result = await diagnose(['next', 'clock'])
  assert.deepEqual(new Set(result.gaps), new Set(['next', 'clock']))
  assert.equal(result.remainingRepairs.length, 2)
})

test('the budget stops traversal and preserves suspected concepts', async () => {
  const result = await diagnose(['next'], 'incorrect', 2)
  assert.equal(result.history.length, 2)
  assert.equal(result.stopReason, 'budget')
  assert.equal(result.diagnosis, 'inconclusive')
  assert.deepEqual(result.gaps, [])
  assert.ok(result.suspected.includes('next'))
})

test('a low-confidence wrong result cannot support a gap', async () => {
  const initial = engine.start('demo', 'clock', 2)
  const result = await answer(initial, 'incorrect', 0.2)
  assert.equal(result.diagnosis, 'inconclusive')
  assert.deepEqual(result.suspected, ['clock'])
  assert.equal(estimateMastery(result.history.map(item => item.evidence)).status, 'inconclusive')
})

test('a stronger prerequisite error supersedes the downstream gap as a root cause', async () => {
  const result = await diagnose(['next', 'dff'])
  assert.deepEqual(result.gaps, ['dff'])
  assert.ok(result.suspected.includes('next'))
})

test('mastery distinguishes missing evidence, weakness, and multiple successful questions', () => {
  assert.equal(estimateMastery([]).status, 'unassessed')
  assert.equal(estimateMastery([evidence('one', 0)]).status, 'gap')
  assert.equal(estimateMastery([evidence('one', 1), evidence('one', 1)]).status, 'developing')
  assert.equal(estimateMastery([evidence('one', 1), evidence('two', 1)]).status, 'mastered')
  assert.equal(estimateMastery([evidence('one', 1), evidence('two', 1, 0.2)]).status, 'developing')
})

test('confidence weights the score and recent results carry more weight', () => {
  const result = estimateMastery([evidence('one', 0, 0.2), evidence('two', 1)])
  assert.ok(Math.abs(result.score! - 1 / 1.13) < 1e-10)
})

test('full offline journey persists, reassesses, and revisits the counter', async () => {
  const diagnosis = await diagnose(['next'])
  const gift = engine.openGift(diagnosis)
  assert.deepEqual(gift.history, diagnosis.history)
  const storage = memoryStorage()
  saveProgress(storage, { version: 1, sessions: [gift] })
  const restored = loadProgress(storage, digitalLogic).progress.sessions[0]
  const reassessment = engine.beginReassessment(restored)
  assert.equal(reassessment.prompt?.question.id, 'next-reassessment')
  const revisit = await answer(reassessment, 'correct')
  const mastery = estimateMastery(revisit.history.filter(item => item.evidence.conceptId === 'next').map(item => item.evidence))
  assert.equal(mastery.status, 'developing')
  assert.ok(mastery.score! > 0.5)
  assert.equal(revisit.prompt?.question.id, 'sync-reassessment')
  const result = await answer(revisit, 'correct')
  assert.equal(result.revisitOutcome, 'demonstrated')
  assert.equal(result.status, 'complete')
  assert.equal(result.history.at(-2)?.evidence.kind, 'reassessment')
})

test('a target gift does not repeat its reassessment during the revisit', async () => {
  const diagnosis = await answer(engine.start('root', 'clock', 1), 'incorrect')
  const check = engine.beginReassessment(engine.openGift(diagnosis))
  const revisit = await answer(check, 'correct')
  assert.equal(revisit.prompt?.question.id, 'clock-followup')
  assert.equal((await answer(revisit, 'correct')).revisitOutcome, 'demonstrated')
})

test('traversal edges survive reload and unrelated edges are rejected', async () => {
  const session = await answer(engine.start('route', 'sync', 8), 'clock-error')
  const storage = memoryStorage()
  saveProgress(storage, { version: 1, sessions: [session] })
  assert.equal(loadProgress(storage, digitalLogic).progress.sessions[0].prompt?.from, 'sync')
  session.prompt!.from = 'boolean'
  saveProgress(storage, { version: 1, sessions: [session] })
  assert.ok(loadProgress(storage, digitalLogic).issue)
})

test('wrong reassessment and revisit preserve the need for practice', async () => {
  const result = await diagnose(['next'])
  const reassessment = engine.beginReassessment(engine.openGift(result))
  const revisit = await answer(reassessment, 'incorrect')
  const done = await answer(revisit, 'incorrect')
  const mastery = estimateMastery(done.history.filter(item => item.evidence.conceptId === 'next').map(item => item.evidence))
  assert.equal(mastery.status, 'gap')
  assert.equal(done.revisitOutcome, 'needs-practice')
})

test('invalid answers and out-of-range provider ratings are rejected', async () => {
  const session = engine.start('demo', 'sync', 8)
  await assert.rejects(answer(session, 'missing'))
  assert.throws(() => engine.record(session, 'correct', {
    score: 2, confidence: 1, feedback: 'Invalid', misconceptions: [], missingIdeas: [],
  }, stamp))
})

test('ample study time orders every unresolved prerequisite before its dependent', () => {
  const plan = createStudyPlan(graph, 250, ['sync'], [])
  const order = plan.activities.map(item => item.conceptId)
  assert.equal(order.at(-1), 'sync')
  for (const id of order) {
    assert.ok(graph.transitivePrerequisites(id).every(parent => order.indexOf(parent) < order.indexOf(id)))
  }
  assert.deepEqual(plan.deferred, [])
})

test('short study sessions never exceed time or skip unresolved prerequisites', () => {
  const plan = createStudyPlan(graph, 9, ['sync'], [])
  assert.ok(plan.totalMinutes <= 9)
  assert.equal(plan.totalMinutes, plan.activities.reduce((total, item) => total + item.minutes, 0))
  assert.match(plan.deferred.find(item => item.conceptId === 'sync')!.reason, /Unresolved prerequisites/)
  assert.deepEqual(plan, createStudyPlan(graph, 9, ['sync'], []))
})

test('exam priority influences selection and mastered concepts are omitted', () => {
  const plan = createStudyPlan(graph, 6, ['clock', 'number'], [], { clock: 5, number: 1 })
  assert.equal(plan.activities[0].conceptId, 'clock')
  const mastered = [evidence('one', 1), evidence('two', 1)].map(item => ({ ...item, conceptId: 'clock' }))
  assert.deepEqual(createStudyPlan(graph, 6, ['clock'], mastered).activities, [])
})

test('progress can be saved, restored, and reset', () => {
  const storage = memoryStorage()
  const progress = { ...newProgress(), sessions: [engine.start('demo', 'sync', 7)] }
  saveProgress(storage, progress)
  assert.deepEqual(loadProgress(storage, digitalLogic).progress, progress)
  resetProgress(storage)
  assert.deepEqual(loadProgress(storage).progress, newProgress())
})

test('corrupt, unsupported, and impossible persisted sessions recover safely', () => {
  const storage = memoryStorage()
  for (const text of ['{', '{"version":99,"sessions":[]}', '{"version":1,"sessions":[{}]}']) {
    storage.setItem(progressKey, text)
    assert.ok(loadProgress(storage).issue)
    assert.deepEqual(loadProgress(storage).progress, newProgress())
  }
  const invalid = { ...engine.start('demo', 'sync', 7), prompt: null }
  saveProgress(storage, { ...newProgress(), sessions: [invalid] })
  assert.ok(loadProgress(storage, digitalLogic).issue)
})

test('storage access errors return a usable empty progress state', () => {
  const result = loadProgress({ ...memoryStorage(), getItem() { throw new Error('Unavailable') } })
  assert.ok(result.issue)
  assert.deepEqual(result.progress, newProgress())
})
