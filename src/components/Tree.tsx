import { useEffect, useRef, useState } from 'react'
import { digitalLogic } from '../datasets/digitalLogic'
import type { Session } from '../models/schemas'

// Hand-routed lanes for the curated graph, rooted at the bottom.
const curated: Record<string, number[]> = {
  updown: [310, 55],
  sync: [310, 137],
  next: [310, 219],
  state: [124, 301],
  dff: [310, 301],
  jkff: [489, 301],
  ff: [380, 383],
  async: [113, 219],
  seq: [225, 465],
  comb: [225, 547],
  gates: [225, 629],
  boolean: [225, 711],
  clock: [511, 711],
  binary: [80, 547],
  number: [80, 711],
}
const marks: Record<string, string> = {
  unassessed: '?',
  developing: '◐',
  suspected: '~',
  supported: '!',
  mastered: '★',
  inconclusive: '…',
}
export function Tree({
  dataset,
  selected,
  status,
  select,
  session,
}: {
  dataset: typeof digitalLogic
  selected: string
  status: (id: string) => string
  select: (id: string) => void
  session?: Session
}) {
  const custom = dataset !== digitalLogic
  const slots: Record<string, number[]> = custom ? {} : curated
  let width = 620,
    height = 770
  if (custom) {
    const depths = new Map<string, number>()
    for (const c of dataset.graph.concepts) {
      depths.set(c.id, Math.max(0, ...c.prerequisiteIds.map((p) => depths.get(p)! + 1)))
    }
    const rows = Array.from({ length: Math.max(...depths.values()) + 1 }, (_, i) =>
      dataset.graph.concepts.filter((c) => depths.get(c.id) === i),
    )
    width = Math.max(620, ...rows.map((row) => row.length * 170))
    height = Math.max(400, rows.length * 145)
    rows.forEach((row, i) =>
      row.forEach((c, j) => {
        slots[c.id] = [((j + 0.5) * width) / row.length, height - ((i + 0.5) * height) / rows.length]
      }),
    )
  }
  const [zoom, setZoom] = useState(1)
  const [list, setList] = useState(false)
  const view = useRef<HTMLDivElement>(null)
  const current = session?.prompt?.question.conceptId ?? session?.remainingRepairs[0]
  const trail = new Set([...(session?.visited ?? []), current])
  const steps = [...(session?.history ?? []), session?.prompt]
  useEffect(() => {
    const el = view.current
    if (!el || list) return
    const [x, y] = slots[selected]
    el.scrollTo({ left: x * zoom - el.clientWidth / 2, top: y * zoom - el.clientHeight / 2 })
  }, [zoom, list, selected])
  return (
    <section className="tree">
      <div className="tools">
        <button onClick={() => setList(!list)}>{list ? 'Show graph' : 'List view'}</button>
        {!list && (
          <>
            <button
              aria-label="Zoom out"
              disabled={zoom <= 0.6}
              onClick={() => setZoom(Math.max(0.6, zoom - 0.2))}
            >
              −
            </button>
            <button onClick={() => setZoom(1)}>{Math.round(zoom * 100)}%</button>
            <button
              aria-label="Zoom in"
              disabled={zoom >= 1.6}
              onClick={() => setZoom(Math.min(1.6, zoom + 0.2))}
            >
              +
            </button>
          </>
        )}
      </div>
      <p>
        {list
          ? 'Choose a concept to see its connections.'
          : 'Arrows point from prerequisite to dependent. Scroll to pan. Dashed lines show checks.'}
      </p>
      <div className="legend">
        {Object.entries(marks).map(([key, m]) => (
          <span key={key}>
            <i className={key}>{m}</i> {key}
            {['supported', 'suspected'].includes(key) ? ' gap' : ''}
          </span>
        ))}
      </div>
      <div className="viewport" ref={view} tabIndex={0} aria-label="Concepts">
        <div
          className={list ? 'list' : 'map'}
          style={list ? {} : { width: width * zoom, height: height * zoom, fontSize: 14 * zoom }}
        >
          {!list && (
            <svg viewBox={'0 0 ' + width + ' ' + height} aria-hidden="true">
              <path
                transform={'scale(' + width / 620 + ' ' + height / 770 + ')'}
                fill="#e0eddb"
                d="M310 0L125 250H182L30 495H104L0 748H620L510 495H585L445 250H500Z"
              />
              <defs>
                <marker id="tip" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto">
                  <path fill="#355c45" d="M0 0L5 2.5L0 5Z" />
                </marker>
              </defs>
              {dataset.graph.edges.map(({ prerequisite: a, dependent: b }) => {
                const [x, y] = slots[a],
                  [u, v] = slots[b]
                const lane: Record<string, string> = {
                  clocksync: 'L580 656V137H382',
                  combnext: 'L305 494V428L216 360V280L269 254',
                  binaryasync: 'L19 480V219H42',
                  ffasync: 'L310 344H205V220H184',
                  clockff: 'L487 512L406 418',
                  binarystate: 'L124 400V336',
                }
                const path = custom
                  ? 'C' + x + ' ' + (y - 80) + ' ' + u + ' ' + (v + 85) + ' ' + u + ' ' + (v + 45)
                  : (lane[a + b] ?? 'L' + u + ' ' + (v + 35))
                return (
                  <path
                    key={a + ':' + b}
                    d={'M' + x + ' ' + y + path}
                    markerEnd="url(#tip)"
                    fill="none"
                    className={
                      steps.some((step) => step?.from === b && step.question.conceptId === a)
                        ? 'trace'
                        : a === selected || b === selected
                          ? 'related'
                          : 'edge'
                    }
                  />
                )
              })}
            </svg>
          )}
          {dataset.graph.concepts.map((c) => {
            const state = status(c.id)
            const [x, y] = slots[c.id]
            return (
              <button
                key={c.id}
                className={trail.has(c.id) ? 'visited' : ''}
                aria-pressed={selected === c.id}
                style={list ? {} : { left: x * zoom, top: y * zoom }}
                onClick={() => select(c.id)}
                aria-label={c.title + ', ' + state + (current === c.id ? ', current' : '')}
              >
                <i className={state}>{marks[state]}</i>
                <span>
                  {c.title}
                  {list ? ' · ' + state : ''}
                </span>
              </button>
            )
          })}
        </div>
      </div>
      {session && (
        <p>
          <b>Investigation order</b> ·{' '}
          {[...session.visited, ...(current && !session.visited.includes(current) ? [current] : [])]
            .map((id) => dataset.graph.concepts.find((c) => c.id === id)?.title)
            .join(' › ')}
        </p>
      )}
    </section>
  )
}
