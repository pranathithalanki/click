import { useState } from 'react'
import type { Question } from '../models/schemas'

export function QuestionForm({
  question,
  busy,
  submit,
}: {
  question: Question
  busy: boolean
  submit: (choice: string) => Promise<void>
}) {
  const [choice, setChoice] = useState('')
  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault()
        if (choice.trim() && !busy) void submit(choice)
      }}
    >
      <fieldset className="space-y-2" disabled={busy}>
        <legend className="font-semibold">{question.prompt}</legend>
        {question.written && (
          <label>
            Your reasoning
            <textarea
              rows={5}
              maxLength={3000}
              value={choice}
              onChange={(e) => setChoice(e.target.value)}
              placeholder="Explain in your own words. Show steps for calculations."
            />
            <small>Sent to Gemini for feedback when submitted.</small>
          </label>
        )}
        {question.choices.map((option, index) => (
          <label key={option.id} className="flex items-baseline gap-2">
            <input
              type="radio"
              name="answer"
              value={index}
              checked={choice === option.id}
              onChange={() => setChoice(option.id)}
              required
            />
            <span>{option.text}</span>
          </label>
        ))}
      </fieldset>
      <button disabled={!choice.trim() || busy}>{busy ? 'Evaluating…' : 'Submit answer'}</button>
      {question.written && (
        <button type="button" className="link" disabled={busy} onClick={() => void submit('')}>
          Skip without scoring
        </button>
      )}
    </form>
  )
}
