import { test } from 'vitest'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { studyApi } from '../../server/study'
import { makeDataset, courseSchema } from '../ai/study'
import { indexGraph } from '../graph/graph'
import { createDiagnosticEngine } from '../diagnostic/engine'

const course = {
  title: 'Circuits',
  topics: ['Voltage', 'Resistance'].map((title, i) => ({
    title,
    prerequisites: i ? [1] : [],
    importance: 4,
    minutes: 5,
    objective: 'Calculate',
    summary: 'Summary',
    beginner: 'Beginner',
    example: 'Example',
    misconception: 'Misconception',
    practice: 'Practice',
    diagnostic: 'Explain',
    alternate: 'Compare',
    reassessment: 'Apply',
  })),
}
test('generated trees reject forward dependencies and repeated questions', () => {
  const bad = structuredClone(course)
  bad.topics[0].prerequisites = [2]
  assert.equal(courseSchema.safeParse(bad).success, false)
  bad.topics[0].prerequisites = []
  bad.topics[0].alternate = 'Explain'
  assert.equal(courseSchema.safeParse(bad).success, false)
})
test('skipping cannot add positive evidence or confirm a gap', () => {
  const data = makeDataset(course)
  const engine = createDiagnosticEngine(indexGraph(data.graph), data.lessons)
  const next = engine.record(
    engine.start('demo', 'topic-1', 1),
    '',
    {
      score: 1,
      confidence: 1,
      feedback: 'Ignored',
      misconceptions: [],
      missingIdeas: [],
    },
    new Date().toISOString(),
  )
  assert.equal(next.diagnosis, 'inconclusive')
  assert.equal(next.history[0].evidence.confidence, 0)
})
test('local server validates structured Gemini requests, quota, bad output and origins', async () => {
  let mode = 'good'
  const api = studyApi({ GEMINI_API_KEY: 'test-secret' }, async (_, init) => {
    assert.equal(new Headers(init?.headers).get('x-goog-api-key'), 'test-secret')
    const body = JSON.parse(String(init?.body))
    assert.equal(body.generationConfig.responseJsonSchema.type, 'object')
    if (mode === 'quota') return new Response(null, { status: 429 })
    return Response.json({
      candidates: [{ content: { parts: [{ text: JSON.stringify(mode === 'good' ? course : {}) }] } }],
    })
  })
  const server = createServer((req, res) => api(req, res, () => res.end()))
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  try {
    const address = server.address()
    assert.ok(address && typeof address !== 'string')
    const url = 'http://127.0.0.1:' + address.port
    const post = (origin = url) =>
      fetch(url + '/api/study', {
        method: 'POST',
        headers: { origin, 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'generate', material: 'Lecture '.repeat(25), focus: '' }),
      })
    assert.equal((await post('https://other.example')).status, 403)
    const response = await post()
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), course)
    mode = 'bad'
    assert.equal((await post()).status, 502)
    mode = 'quota'
    assert.equal((await post()).status, 429)
  } finally {
    server.close()
  }
})
