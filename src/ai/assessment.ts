import type { Evaluation, Question } from '../models/schemas'

export interface AssessmentProvider {
  evaluate(question: Readonly<Question>, choiceId: string): Promise<Evaluation>
}

export const offlineProvider: AssessmentProvider = {
  async evaluate(question, choiceId) {
    const choice = question.choices.find(option => option.id === choiceId)
    if (!choice) throw new Error('Select a listed answer.')
    return {
      score: choice.score, confidence: 1, feedback: choice.feedback,
      misconceptions: choice.misconceptions, missingIdeas: choice.missingIdeas,
    }
  },
}
