import { useRef, useState } from 'react'
import { ask } from '../ai/client'
import { courseSchema, makeDataset, type Course } from '../ai/study'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

async function extract(file: File, report: (s: string) => void) {
  if (file.size > 25 * 1024 * 1024) throw new Error('Choose a PDF under 25 MB or split the document.')
  const pdf = await import('pdfjs-dist')
  pdf.GlobalWorkerOptions.workerSrc = worker
  const task = pdf.getDocument({ data: await file.arrayBuffer(), useSystemFonts: true })
  try {
    const doc = await task.promise
    const pages: string[] = []
    let length = 0
    for (let n = 1; n <= doc.numPages; n++) {
      report('Reading page ' + n + ' of ' + doc.numPages + ' locally…')
      const page = await doc.getPage(n)
      const content = await page.getTextContent()
      const text = content.items
        .map((item) => ('str' in item ? item.str + (item.hasEOL ? '\n' : ' ') : ''))
        .join('')
        .trim()
      page.cleanup()
      if (text) pages.push('[Page ' + n + ']\n' + text)
      length += text.length
      if (length > 600000) throw new Error('This PDF is too long. Split it into chapters first.')
    }
    if (!length) throw new Error('No selectable text found. Use a text PDF or paste your notes below.')
    return pages.join('\n\n')
  } catch (error) {
    if (error instanceof Error && error.name === 'Error') throw error
    throw new Error('Cannot read this PDF. Use an unlocked text-based PDF or paste notes.')
  } finally {
    await task.destroy()
  }
}

export function Material({ save }: { save: (course: Course) => void }) {
  const [text, setText] = useState('')
  const [focus, setFocus] = useState('')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const editor = useRef<HTMLTextAreaElement>(null)
  const lock = useRef(false)
  async function run(work: () => Promise<void>) {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    try {
      await work()
    } catch (e) {
      setStatus(e instanceof Error ? e.message : 'Please retry.')
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  return (
    <section className="paper">
      <h2>Study my lecture</h2>
      <p>Extract locally, then edit the text. Check equations and tables before sending.</p>
      <fieldset disabled={busy}>
        <label>
          Lecture PDF · up to 25 MB
          <input
            type="file"
            accept="application/pdf,.pdf"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file)
                void run(async () => {
                  setText('')
                  setStatus('Loading PDF.js…')
                  setText(await extract(file, setStatus))
                  setStatus('Text ready. Review it below.')
                })
            }}
          />
        </label>
        <label>
          Exam focus (optional)
          <input
            type="text"
            placeholder="e.g. Unit 3 numerical problems"
            maxLength={180}
            value={focus}
            onChange={(e) => setFocus(e.target.value)}
          />
        </label>
        <label>
          Lecture text or pasted notes
          <textarea ref={editor} rows={9} value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        <small>{text.trim().length.toLocaleString()} characters · send 80–45,000 per tree</small>
        <button
          className="link"
          onClick={() => {
            const el = editor.current!
            if (el.selectionStart === el.selectionEnd) {
              setStatus('Highlight a passage in the text box first.')
              return
            }
            setText(text.slice(el.selectionStart, el.selectionEnd))
            setStatus('Only the selected text remains.')
          }}
        >
          Keep highlighted text only
        </button>
        <p>
          Building sends the text above and exam focus to Google Gemini. Written answers are sent for marking.
          Your PDF stays here. Trees and answer history are saved in this browser.
        </p>
        <button
          disabled={text.trim().length < 80 || text.trim().length > 45000}
          onClick={() =>
            run(async () => {
              setStatus('Building your exam tree with Gemini…')
              const course = await ask({ action: 'generate', material: text, focus }, courseSchema)
              makeDataset(course)
              save(course)
            })
          }
        >
          Build my study tree
        </button>
      </fieldset>
      <p role="status">{status}</p>
    </section>
  )
}
