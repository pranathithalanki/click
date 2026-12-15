import { z } from 'zod'
import { datasetSchema, evaluationSchema, type Question } from '../models/schemas'
import { validateGraph } from '../graph/graph'

const line = z.string().trim().min(1).max(1800)
const topic = z.object({
  title: line.max(65),
  prerequisites: z.array(z.number().int().positive()).max(3),
  importance: z.number().int().min(1).max(5),
  minutes: z.number().int().min(2).max(30),
  objective: line,
  summary: line,
  beginner: line,
  example: line,
  misconception: line,
  practice: line,
  diagnostic: line,
  alternate: line,
  reassessment: line,
})
export const courseSchema = z
  .object({
    title: line.max(100),
    topics: z.array(topic).min(2).max(10),
  })
  .superRefine(({ topics }, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: 'custom', message })
    if (new Set(topics.map((t) => t.title.toLowerCase())).size !== topics.length) fail('Repeated topic')
    if (!topics.some((t) => t.prerequisites.length)) fail('Missing connections')
    topics.forEach((t, i) => {
      if (t.prerequisites.some((p) => p > i)) fail('Prerequisites must precede the topic')
      if (new Set([t.diagnostic, t.alternate, t.reassessment]).size !== 3) fail('Repeated question')
    })
  })
export type Course = z.infer<typeof courseSchema>
export const gradeSchema = evaluationSchema.extend({
  feedback: line,
  misconceptions: z.array(line).max(4),
  missingIdeas: z.array(line).max(4),
})
export const requestSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('generate'),
    material: z.string().trim().min(80).max(45000),
    focus: z.string().max(180),
  }),
  z.object({
    action: z.literal('grade'),
    question: line,
    answer: z.string().trim().min(1).max(3000),
    objective: line,
    summary: line,
    example: line,
  }),
])

export function makeDataset(course: Course) {
  const { topics } = courseSchema.parse(course)
  const name = (n: number) => 'topic-' + n
  const concepts = topics.map((t, i) => ({
    id: name(i + 1),
    title: t.title,
    description: t.summary,
    importance: t.importance,
    estimatedLearningMinutes: t.minutes,
    prerequisiteIds: [...new Set(t.prerequisites)].map(name),
    competencies: [t.objective],
    misconceptions: [t.misconception],
  }))
  const edges = concepts.flatMap((c) =>
    c.prerequisiteIds.map((prerequisite) => ({ prerequisite, dependent: c.id })),
  )
  const graph = { concepts, edges }
  if (validateGraph(graph).length) throw new Error('Invalid study graph')
  const lessons = Object.fromEntries(
    topics.map((t, i) => {
      const conceptId = concepts[i].id
      const question = (prompt: string, index: number): Question => ({
        id: conceptId + '-q' + index,
        conceptId,
        prompt,
        competencies: [t.objective],
        written: true,
        choices: [],
        prerequisiteFocus: [],
      })
      return [
        conceptId,
        {
          diagnostic: [question(t.diagnostic, 1), question(t.alternate, 2)],
          reassessment: [question(t.reassessment, 3)],
          gift: {
            conceptId,
            explanation: t.beginner,
            workedExample: t.example,
            practiceExercise: t.practice,
          },
        },
      ]
    }),
  )
  return datasetSchema.parse({ graph, lessons })
}
