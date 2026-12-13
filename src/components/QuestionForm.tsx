import { useState } from 'react'
import type { Question } from '../models/schemas'

export function QuestionForm({ question, busy, submit }: {
  question: Question
  busy: boolean
  submit: (choice: string) => Promise<void>
}) {
  const [choice, setChoice] = useState('')
  return <form className="space-y-3" onSubmit={event => {
    event.preventDefault()
    if (choice && !busy) void submit(choice)
  }}>
    <fieldset className="space-y-2" disabled={busy}>
      <legend className="font-semibold">{question.prompt}</legend>
      {question.choices.map((option,index) => <label key={option.id} className="flex items-baseline gap-2">
        <input type="radio" name="answer" value={index} checked={choice === option.id}
          onChange={() => setChoice(option.id)} required />
        <span>{option.text}</span>
      </label>)}
    </fieldset>
    <button disabled={!choice || busy}>{busy ? 'Evaluating…' : 'Submit answer'}</button>
  </form>
}
