import { z } from 'zod'

const id = z.string().min(1)
const unit = z.number().min(0).max(1)
const ids = z.array(id)
const texts = z.array(z.string().min(1))
const minutes = z.number().int().positive()
export const conceptSchema = z.object({
  id, title: id, description: id, prerequisiteIds: ids, estimatedLearningMinutes: minutes,
  importance: z.number().int().min(1).max(5), competencies: texts, misconceptions: texts,
})
export const edgeSchema = z.object({ prerequisite: id, dependent: id })
export const graphSchema = z.object({ concepts: z.array(conceptSchema), edges: z.array(edgeSchema) })
export const choiceSchema = z.object({
  id, text: id, score: unit, feedback: id, misconceptions: texts, missingIdeas: texts,
})
export const questionSchema = z.object({
  id, conceptId: id, prompt: id, competencies: texts, choices: z.array(choiceSchema), written: z.literal(true).optional(),
  prerequisiteFocus: z.array(z.object({ choiceId: id, conceptIds: ids })),
}).refine(question => question.written ? question.choices.length === 0 :
  question.choices.length >= 2 && new Set(question.choices.map(choice => choice.id)).size === question.choices.length)
export const evaluationSchema = z.object({
  score: unit, confidence: unit, feedback: id, misconceptions: texts, missingIdeas: texts,
})
export const evidenceSchema = evaluationSchema.extend({
  sessionId: id, questionId: id, conceptId: id, choiceId: id,
  answer: z.string().trim().min(1).max(3000).optional(),
  kind: z.enum(['diagnostic', 'reassessment', 'target-revisit']), timestamp: z.iso.datetime(),
})
export const assessmentSchema = z.object({ question: questionSchema, evidence: evidenceSchema, reason: id, from: id.optional() })
export const giftSchema = z.object({ conceptId: id, explanation: id, workedExample: id, practiceExercise: id })
export const reassessmentSchema = assessmentSchema.refine(result => result.evidence.kind === 'reassessment')
export const lessonSchema = z.object({
  diagnostic: z.array(questionSchema).min(1), reassessment: z.array(questionSchema).min(1), gift: giftSchema,
})
export const datasetSchema = z.object({ graph: graphSchema, lessons: z.record(id, lessonSchema) })
const candidateSchema = z.object({ conceptId: id, from: id, relevant: z.boolean() })
const promptSchema = z.object({ question: questionSchema, kind: evidenceSchema.shape.kind, reason: id, from: id.optional() })
export const sessionSchema = z.object({
  id, targetId: id, budget: minutes, visited: ids, pending: z.array(candidateSchema),
  history: z.array(assessmentSchema), suspected: ids, gaps: ids,
  remainingRepairs: ids, openedGifts: ids,
  status: z.enum(['investigating', 'remediating', 'reassessing', 'revisiting', 'complete']),
  prompt: promptSchema.nullable(),
  diagnosis: z.enum(['supported', 'inconclusive', 'target-understood']).nullable(),
  stopReason: z.enum(['budget', 'frontier-exhausted', 'target-understood']).nullable(),
  revisitOutcome: z.enum(['demonstrated', 'needs-practice', 'inconclusive']).nullable(),
})
export const studyPlanSchema = z.object({
  availableMinutes: z.number().int().nonnegative(), totalMinutes: z.number().int().nonnegative(),
  activities: z.array(z.object({ conceptId: id, minutes, explanation: id })),
  deferred: z.array(z.object({ conceptId: id, reason: id })),
})
export const progressSchema = z.object({ version: z.literal(1), sessions: z.array(sessionSchema) })
export type Concept = z.infer<typeof conceptSchema>
export type Edge = z.infer<typeof edgeSchema>
export type KnowledgeGraph = z.infer<typeof graphSchema>
export type Question = z.infer<typeof questionSchema>
export type Evaluation = z.infer<typeof evaluationSchema>
export type Evidence = z.infer<typeof evidenceSchema>
export type Assessment = z.infer<typeof assessmentSchema>
export type LearningGift = z.infer<typeof giftSchema>
export type Reassessment = z.infer<typeof reassessmentSchema>
export type Dataset = z.infer<typeof datasetSchema>
export type Session = z.infer<typeof sessionSchema>
export type StudyPlan = z.infer<typeof studyPlanSchema>
export type Progress = z.infer<typeof progressSchema>
