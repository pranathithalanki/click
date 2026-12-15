import { progressSchema, type Dataset, type Progress, type Session } from '../models/schemas'

export interface ProgressStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export const progressKey = 'click.progress'
export const newProgress = (): Progress => ({ version: 1, sessions: [] })

// Add explicit version-to-version conversions here before validating the current schema.
function migrate(raw: unknown) {
  return raw
}

function validSession(session: Session, dataset?: Dataset) {
  const { prompt, status, history } = session
  if (prompt?.kind !== ({ investigating: 'diagnostic', reassessing: 'reassessment', revisiting: 'target-revisit',
    remediating: undefined, complete: undefined } as const)[status]) return false
  if (history.filter(item => item.evidence.kind === 'diagnostic').length > session.budget) return false
  if (status === 'remediating' && !session.remainingRepairs.length) return false
  if (status === 'reassessing' && (prompt?.question.conceptId !== session.remainingRepairs[0] ||
      !session.openedGifts.includes(session.remainingRepairs[0]))) return false
  if (status === 'revisiting' && prompt?.question.conceptId !== session.targetId) return false
  if (!history.every(({ question, evidence }) => evidence.sessionId === session.id &&
      evidence.questionId === question.id && evidence.conceptId === question.conceptId &&
      (question.written ? (evidence.choiceId === 'written' && !!evidence.answer ||
        evidence.choiceId === 'skip' && evidence.confidence === 0 && evidence.score === 0) :
        question.choices.some(choice => choice.id === evidence.choiceId)))) return false
  if (!dataset) return true
  for (const step of [...history, ...(prompt ? [prompt] : [])]) {
    if (step.from && !dataset.graph.edges.some(edge =>
      edge.prerequisite === step.question.conceptId && edge.dependent === step.from)) return false
  }
  const ids = new Set(dataset.graph.concepts.map(concept => concept.id))
  return [session.targetId, ...session.gaps, ...session.suspected, ...session.visited, ...session.remainingRepairs,
    ...session.openedGifts, ...session.pending.flatMap(candidate => [candidate.conceptId, candidate.from]),
    ...history.map(result => result.question.conceptId), ...(prompt ? [prompt.question.conceptId] : []),
  ].every(id => ids.has(id))
}

export function loadProgress(storage: ProgressStorage, dataset?: Dataset) {
  try {
    const value = storage.getItem(progressKey)
    if (value === null) return { progress: newProgress(), issue: null }
    const result = progressSchema.safeParse(migrate(JSON.parse(value)))
    if (result.success && new Set(result.data.sessions.map(session => session.id)).size === result.data.sessions.length &&
        result.data.sessions.every(session => validSession(session, dataset))) {
      return { progress: result.data, issue: null }
    }
  } catch {
    return { progress: newProgress(), issue: 'Stored progress could not be read. You can start a new session.' }
  }
  return { progress: newProgress(), issue: 'Stored progress is invalid or uses an unsupported version.' }
}

export function saveProgress(storage: ProgressStorage, progress: Progress) {
  storage.setItem(progressKey, JSON.stringify(progressSchema.parse(progress)))
}

export function resetProgress(storage: ProgressStorage) {
  storage.removeItem(progressKey)
}
