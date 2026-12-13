import type { Evidence } from '../models/schemas'

export const defaultMastery = {
  gapThreshold: 0.4, masteryThreshold: 0.75, reliableConfidence: 0.7,
  minimumMasteryQuestions: 2, recencyDecay: 0.65,
}

export function estimateMastery(history: readonly Evidence[], config = defaultMastery) {
  let weighted = 0
  let weight = 0
  const reliable = new Map<string, Evidence>()
  let latestReliable: Evidence | undefined
  for (const item of history) {
    weighted = weighted * config.recencyDecay + item.score * item.confidence
    weight = weight * config.recencyDecay + item.confidence
    if (item.confidence >= config.reliableConfidence) {
      reliable.set(item.questionId, item)
      latestReliable = item
    }
  }
  const score = weight > 0 ? weighted / weight : null
  const reliableCount = reliable.size
  const strongCount = [...reliable.values()].filter(item => item.score >= config.masteryThreshold).length
  const gap = score !== null && score < config.gapThreshold &&
    latestReliable !== undefined && latestReliable.score < config.gapThreshold
  const mastered = score !== null && score >= config.masteryThreshold &&
    strongCount >= config.minimumMasteryQuestions &&
    latestReliable !== undefined && latestReliable.score >= config.masteryThreshold
  const status = history.length === 0 ? 'unassessed' :
    reliableCount === 0 ? 'inconclusive' : gap ? 'gap' : mastered ? 'mastered' : 'developing'
  return { score, status, assessmentCount: history.length, reliableCount }
}
