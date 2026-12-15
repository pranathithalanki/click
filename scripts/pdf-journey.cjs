const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const topics = ['Voltage', 'Ohm law'].map((title, i) => ({
  title,
  prerequisites: i ? [1] : [],
  importance: i ? 5 : 3,
  minutes: 6,
  objective: 'Explain ' + title,
  summary: 'Voltage measures potential difference.',
  beginner: 'Begin with potential difference.',
  example: '6 V / 2 ohms = 3 A.',
  misconception: 'Confusing volts with amperes.',
  practice: 'Try 4 V.',
  diagnostic: 'Explain ' + title,
  alternate: 'Apply ' + title,
  reassessment: 'Check ' + title,
}))
async function main() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
  const p = await browser.newPage()
  p.setDefaultTimeout(12000)
  p.on('pageerror', (e) => console.error(e.message))
  try {
    await p.setContent(
      '<p>Voltage is the potential difference between two points. Ohm law states that the voltage across a resistor is equal to its resistance times the current.</p>',
    )
    const buffer = await p.pdf()
    await p.goto(process.env.CLICK_URL || 'http://localhost:5187/')
    const click = (name) => p.getByRole('button', { name, exact: true }).click()
    await click('Study Desk')
    await p
      .locator('input[type=file]')
      .setInputFiles({ name: 'lecture.pdf', mimeType: 'application/pdf', buffer })
    await p.getByText(/Text ready/).waitFor()
    const editor = p.locator('textarea')
    assert.match(await editor.inputValue(), /potential difference/)
    await editor.fill((await editor.inputValue()) + ' Extra edit.')
    console.log('PDF extracted and edited')
    if (process.env.CHECK_NO_KEY) {
      await click('Build my study tree')
      await p.getByText(/Add GEMINI_API_KEY/).waitFor()
      console.log('Missing key handled')
    }
    let calls = 0
    await p.route('**/api/study', async (r) => {
      const body = r.request().postDataJSON()
      if (body.action === 'generate') {
        assert.match(body.material, /Extra edit/)
        return r.fulfill({ json: { title: 'Fixture lecture', topics } })
      }
      calls++
      assert.equal(body.answer, 'Test answer ' + calls)
      return r.fulfill({
        json: {
          score: calls === 1 ? 0 : 1,
          confidence: 0.95,
          feedback: 'Test feedback ' + calls,
          misconceptions: [],
          missingIdeas: [],
        },
      })
    })
    await click('Build my study tree')
    await p.getByText(/Study now/).click()
    await p.getByText(/6 V/).first().waitFor()
    await click('Start diagnostic')
    const answer = async (n) => {
      await p.locator('textarea').fill('Test answer ' + n)
      await click('Submit answer')
      await p
        .getByText('Test feedback ' + n, { exact: true })
        .first()
        .waitFor()
    }
    await answer(1)
    await p.reload()
    await click('Resume Ohm law')
    await answer(2)
    await click('Open gift for Ohm law')
    await click('Begin reassessment')
    await answer(3)
    await answer(4)
    await click('Study Sprint')
    await click('Generate study plan')
    await p.getByText(/minutes scheduled/).waitFor()
    await click('Knowledge Tree')
    await click('Explore concepts')
    await p.getByLabel('Selected concept').selectOption('topic-1')
    await click('Start diagnostic')
    await click('Skip without scoring')
    await p
      .getByText(/Question skipped/)
      .first()
      .waitFor()
    assert.equal(calls, 4)
    console.log(
      'Fixture graph, explanation, diagnosis, persistence, gift, reassessment, revisit, sprint and skip passed',
    )
  } catch (e) {
    console.error((await p.locator('body').innerText()).slice(-700))
    throw e
  } finally {
    await browser.close()
  }
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
