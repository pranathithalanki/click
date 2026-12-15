import type { GraphIndex } from '../graph/graph'
import { defaultMastery, estimateMastery } from '../mastery/mastery'
import { evidenceSchema, type Dataset, type Evaluation, type Evidence, type Session } from '../models/schemas'

export const skippedEvaluation: Evaluation = {
  score: 0, confidence: 0, feedback: 'Question skipped. No mastery evidence added.', misconceptions: [], missingIdeas: [],
}

export function createDiagnosticEngine(graph: GraphIndex, lessons: Dataset['lessons']) {
  for (const id of graph.concepts.keys()) {
    const lesson = lessons[id]
    if (!lesson || lesson.gift.conceptId !== id) throw new Error(`Missing or invalid lesson for ${id}`)
    const questions = [...lesson.diagnostic, ...lesson.reassessment]
    if (new Set(questions.map(question => question.id)).size !== questions.length ||
        questions.some(question => question.conceptId !== id || question.prerequisiteFocus.some(focus =>
          !question.choices.some(choice => choice.id === focus.choiceId) ||
          focus.conceptIds.some(parent => !graph.directPrerequisites(id).includes(parent))))) {
      throw new Error(`Invalid questions for ${id}`)
    }
  }

  const title = (id: string) => graph.concepts.get(id)!.title
  const demonstrates = (evidence: Evidence) =>
    evidence.confidence >= defaultMastery.reliableConfidence && evidence.score >= defaultMastery.masteryThreshold
  const supportedWeakness = (evidence: Evidence) =>
    evidence.confidence >= defaultMastery.reliableConfidence && evidence.score < defaultMastery.gapThreshold

  function selectQuestion(conceptId: string, previous: readonly Evidence[]) {
    const bank = lessons[conceptId].diagnostic
    const asked = new Set(previous.filter(item => item.conceptId === conceptId).map(item => item.questionId))
    return bank.find(question => !asked.has(question.id)) ?? bank[0]
  }

  function start(id: string, targetId: string, budget: number, previous: readonly Evidence[] = []): Session {
    if (!id || !graph.concepts.has(targetId) || !Number.isSafeInteger(budget) || budget < 1) {
      throw new Error('Choose a valid target and a positive question budget.')
    }
    return {
      id, targetId, budget, visited: [], pending: [], history: [], suspected: [], gaps: [],
      remainingRepairs: [], openedGifts: [], status: 'investigating',
      prompt: { question: selectQuestion(targetId, previous), kind: 'diagnostic', reason: 'Selected target.' },
      diagnosis: null, stopReason: null, revisitOutcome: null,
    }
  }

  function revisit(session: Session): Session {
    // When the target itself earned a gift, its reassessment was just used.
    const question = session.openedGifts.includes(session.targetId)
      ? selectQuestion(session.targetId, session.history.map(step => step.evidence))
      : lessons[session.targetId].reassessment[0]
    return { ...session, status: 'revisiting', prompt: {
      question, kind: 'target-revisit',
      reason: 'Check the original competency using a fresh question.',
    } }
  }

  function finishInvestigation(session: Session, stopReason: NonNullable<Session['stopReason']>): Session {
    const observed = new Map(session.history.map(result => [result.evidence.conceptId, result.evidence]))
    const gaps = graph.topologicalOrder.filter(id => {
      const evidence = observed.get(id)
      return evidence && supportedWeakness(evidence) &&
        graph.directPrerequisites(id).every(parent => {
          const result = observed.get(parent)
          return result !== undefined && demonstrates(result)
        })
    })
    const suspected = [...new Set([
      ...session.history.filter(result => !demonstrates(result.evidence)).map(result => result.evidence.conceptId),
      ...session.pending.map(candidate => candidate.conceptId),
    ])].filter(id => !gaps.includes(id))
    const diagnosed: Session = {
      ...session, gaps, suspected, stopReason, remainingRepairs: gaps, prompt: null,
      diagnosis: gaps.length ? 'supported' : 'inconclusive',
      status: gaps.length ? 'remediating' : 'complete',
    }
    return diagnosed
  }

  function investigate(session: Session, evidence: Evidence, previous: readonly Evidence[]): Session {
    if (evidence.conceptId === session.targetId && demonstrates(evidence)) {
      return { ...session, status: 'complete', prompt: null, diagnosis: 'target-understood', stopReason: 'target-understood' }
    }
    const pending = new Map(session.pending.map(candidate => [candidate.conceptId, candidate]))
    const seen = new Set(session.visited)
    if (!demonstrates(evidence)) {
      const question = session.history.at(-1)!.question
      const focus = question.prerequisiteFocus.find(item => item.choiceId === evidence.choiceId)
      for (const parent of graph.directPrerequisites(evidence.conceptId)) {
        if (seen.has(parent)) continue
        const relevant = focus?.conceptIds.includes(parent) ?? false
        if (!pending.has(parent) || relevant) pending.set(parent, { conceptId: parent, from: evidence.conceptId, relevant })
      }
    }
    const queued = [...pending.values()]
    if (!queued.length || session.history.length >= session.budget) {
      return finishInvestigation({ ...session, pending: queued }, queued.length ? 'budget' : 'frontier-exhausted')
    }

    const ranked = queued.map(candidate => {
      const mastery = estimateMastery(previous.filter(item => item.conceptId === candidate.conceptId))
      const need = mastery.status === 'mastered' ? 0 : mastery.status === 'inconclusive' ? 0.85 :
        1 - (mastery.score ?? 0.15)
      const impact = graph.dependents(candidate.conceptId).filter(id =>
        id === session.targetId || graph.canReach(id, session.targetId)).length
      return { candidate, mastery, score: 2 * Number(candidate.relevant) + need + Math.min(impact, 10) / 20 }
    }).sort((a, b) => b.score - a.score || a.candidate.conceptId.localeCompare(b.candidate.conceptId, 'en'))
    const { candidate, mastery } = ranked[0]
    const question = selectQuestion(candidate.conceptId, previous)
    return {
      ...session, pending: queued.filter(item => item.conceptId !== candidate.conceptId),
      prompt: { question, kind: 'diagnostic', from: candidate.from,
        reason: `${title(candidate.conceptId)} is a prerequisite of ${title(candidate.from)}. ${candidate.relevant ?
          'The answer indicated a possible weakness here. ' : 'The dependent answer did not establish understanding. '}Prior evidence: ${mastery.status}.` },
    }
  }

  function record(session: Session, choiceId: string, evaluation: Evaluation, timestamp: string,
    previous: readonly Evidence[] = []): Session {
    const prompt = session.prompt
    if (!prompt || (!prompt.question.written && !prompt.question.choices.some(choice => choice.id === choiceId))) throw new Error('No matching active question.')
    const skipped = prompt.question.written && choiceId === ''
    const evidence = evidenceSchema.parse({
      ...(skipped ? skippedEvaluation : evaluation), sessionId: session.id, conceptId: prompt.question.conceptId,
      questionId: prompt.question.id, choiceId: prompt.question.written ? (skipped ? 'skip' : 'written') : choiceId,
      answer: prompt.question.written && !skipped ? choiceId : undefined, kind: prompt.kind, timestamp,
    })
    const next = { ...session, history: [...session.history, { ...prompt, evidence }] }
    if (session.status === 'investigating') {
      return investigate({ ...next, visited: [...new Set([...next.visited, evidence.conceptId])] }, evidence, previous)
    }
    if (session.status === 'reassessing') {
      const remainingRepairs = session.remainingRepairs.slice(1)
      return remainingRepairs.length ?
        { ...next, status: 'remediating', remainingRepairs, prompt: null } :
        revisit({ ...next, remainingRepairs })
    }
    if (session.status === 'revisiting') {
      const revisitOutcome = demonstrates(evidence) ? 'demonstrated' :
        evidence.confidence < defaultMastery.reliableConfidence ? 'inconclusive' : 'needs-practice'
      return { ...next, status: 'complete', prompt: null, revisitOutcome }
    }
    throw new Error('The session is not awaiting an answer.')
  }

  function openGift(session: Session): Session {
    const conceptId = session.remainingRepairs[0]
    if (session.status !== 'remediating' || !conceptId) throw new Error('No learning gift is ready.')
    return { ...session, openedGifts: [...new Set([...session.openedGifts, conceptId])] }
  }

  function beginReassessment(session: Session): Session {
    const conceptId = session.remainingRepairs[0]
    if (session.status !== 'remediating' || !session.openedGifts.includes(conceptId)) throw new Error('Open the learning gift first.')
    const question = lessons[conceptId].reassessment[0]
    return { ...session, status: 'reassessing', prompt: {
      question, kind: 'reassessment', reason: 'Check the same competency after practice.',
    } }
  }

  return { start, record, openGift, beginReassessment }
}
