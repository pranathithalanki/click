import type { GraphIndex } from '../graph/graph'
import { estimateMastery } from '../mastery/mastery'
import type { Evidence, StudyPlan } from '../models/schemas'

export function createStudyPlan(graph: GraphIndex, availableMinutes: number, targets: readonly string[],
  evidence: readonly Evidence[], examImportance: Readonly<Record<string, number>> = {}): StudyPlan {
  if (!Number.isSafeInteger(availableMinutes) || availableMinutes < 0) throw new Error('Enter whole study minutes, zero or more.')
  const relevant = new Set<string>()
  for (const target of targets) {
    if (!graph.concepts.has(target)) throw new Error(`Unknown target: ${target}`)
    relevant.add(target)
    for (const prerequisite of graph.transitivePrerequisites(target)) relevant.add(prerequisite)
  }

  const rows = graph.topologicalOrder.filter(id => relevant.has(id)).map(conceptId => {
    const concept = graph.concepts.get(conceptId)!
    const mastery = estimateMastery(evidence.filter(item => item.conceptId === conceptId))
    const impact = graph.dependents(conceptId).filter(id => relevant.has(id)).length
    const override = examImportance[conceptId]
    const importance = Number.isFinite(override) ? Math.min(5, Math.max(1, override)) : concept.importance
    const severity = mastery.status === 'inconclusive' || mastery.status === 'unassessed' ? 0.7 : 1 - (mastery.score ?? 0)
    const minutes = concept.estimatedLearningMinutes
    return {
      conceptId, minutes, mastered: mastery.status === 'mastered',
      priority: (4 * severity + importance + Math.log2(1 + impact)) / minutes,
      prerequisites: graph.transitivePrerequisites(conceptId),
      explanation: `Evidence: ${mastery.status}. Exam importance: ${importance}/5. Relevant downstream concepts: ${impact}. Estimated minutes: ${minutes}.`,
    }
  }).sort((a, b) => b.priority - a.priority || a.conceptId.localeCompare(b.conceptId, 'en'))

  const resolved = new Set(rows.filter(row => row.mastered).map(row => row.conceptId))
  const plan: StudyPlan = { availableMinutes, totalMinutes: 0, activities: [], deferred: [] }
  while (true) {
    const next = rows.find(row => !resolved.has(row.conceptId) &&
      row.minutes <= availableMinutes - plan.totalMinutes &&
      row.prerequisites.every(id => resolved.has(id)))
    if (!next) break
    resolved.add(next.conceptId)
    plan.activities.push({ conceptId: next.conceptId, minutes: next.minutes, explanation: next.explanation })
    plan.totalMinutes += next.minutes
  }
  for (const row of rows.filter(item => !resolved.has(item.conceptId))) {
    const unresolved = row.prerequisites.filter(id => !resolved.has(id))
    const reason = unresolved.length ?
      `Unresolved prerequisites: ${unresolved.map(id => graph.concepts.get(id)!.title).join(', ')}.` :
      `Needs ${row.minutes} minutes with ${availableMinutes - plan.totalMinutes} remaining.`
    plan.deferred.push({ conceptId: row.conceptId, reason })
  }
  return plan
}
