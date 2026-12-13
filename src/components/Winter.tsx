import { useState } from 'react'

const berry = '#cd5055',
  gold = '#ffcd66',
  cream = '#fff7e5',
  ink = '#593c32'
export function Mochi({
  mood = 'welcoming',
}: {
  mood?: 'welcoming' | 'thinking' | 'curious' | 'encouraging' | 'celebrating' | 'sleepy'
}) {
  const happy = mood === 'celebrating' || mood === 'encouraging'
  return (
    <svg
      className={'mochi ' + mood}
      viewBox="0 0 260 250"
      role="img"
      aria-label={'Mochi, ' + mood}
      stroke={ink}
      strokeWidth="4"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill={cream}
    >
      <ellipse cx="133" cy="228" rx="106" ry="12" stroke="none" fill="#a76b4328" />
      <g className="tail">
        <path d="M170 196Q217 222 220 167C225 144 255 156 248 183Q237 241 172 222Z" />
        <path d="M225 184l15 5m-20 9 12 8" stroke="#e7b783" strokeWidth="8" />
      </g>
      <path d="M66 136Q3 244 123 228Q227 242 177 146Z" />
      <ellipse cx="77" cy="221" rx="25" ry="13" />
      <ellipse cx="163" cy="221" rx="25" ry="13" />
      <path d="M140 159l14 56 28-6-16-59Z" fill={berry} />
      <path d="M154 218l1 5m9-8 1 5m9-8 2 5M151 185l21-6m-18 16 21-6" stroke="#f6b89e" />
      <path fill={berry} d="M49 141Q100 157 183 139Q205 170 166 176Q116 191 55 174Q37 165 49 141Z" />
      <path d="M65 160l4 10m14-7 4 10m14-9 4 10m16-9 3 9m17-11 2 9m16-12 3 8" stroke="#f39481" />
      <g className="face">
        <path d="M34 87Q28 24 48 43L79 64Q105 54 147 60L180 42Q201 32 195 91C235 167 152 167 100 164Q-9 161 34 87Z" />
        <path fill="#f8af9e" stroke="none" d="M42 86L42 55 69 73ZM169 73L188 56 187 89Z" />
        <path d="M61 67Q85-2 160 9Q198 13 211 60L169 44 172 68Z" fill={berry} />
        <path d="M143 26q22 2 26 20" fill="none" />
        <circle cx="213" cy="63" r="18" />
        <path d="M58 58Q108 33 173 53C191 59 184 84 169 81Q119 65 66 84Q41 82 58 58Z" />
        {[77, 151].map((x) => (
          <g key={x}>
            <ellipse cx={x + (x < 100 ? -13 : 13)} cy="132" rx="16" ry="9" fill="#ffa5a1" stroke="none" />
            <g className="blink">
              {happy ? (
                <path d={'M' + (x - 10) + ' 118q10 -17 20 0'} fill="none" />
              ) : mood === 'sleepy' ? (
                <path d={'M' + (x - 10) + ' 112q10 12 20 0'} />
              ) : (
                <>
                  <ellipse cx={x} cy="112" rx="9" ry={mood === 'curious' ? 14 : 11} fill={ink} />
                  <circle cx={x - 3} cy="107" r="4" stroke="none" fill="white" />
                </>
              )}
            </g>
          </g>
        ))}
        <path d="M104 126q4 8 10 0 6 8 11 0" fill="none" />
        <path d="M111 120h6l-3 3Z" fill={ink} />
        <path d="M40 119l-23-5m22 15-22 5m173-15 22-5m-23 15 22 5" />
      </g>
      <ellipse
        cx={mood === 'welcoming' ? 47 : 92}
        cy={mood === 'thinking' ? 153 : mood === 'welcoming' ? 172 : 194}
        rx="16"
        ry="21"
        transform="rotate(-24 70 184)"
      />
      <ellipse cx="139" cy="194" rx="16" ry="20" transform="rotate(23 139 194)" />
      {mood === 'celebrating' && (
        <path className="spark" fill={gold} d="M23 20l6 15 14 5-14 5-6 15-5-15-14-5 14-5Z" />
      )}
    </svg>
  )
}

function Box({ color = berry }) {
  return (
    <g stroke={ink} strokeWidth="3" strokeLinejoin="round">
      <path fill={color} d="M8 32H92V94H8Z" />
      <path fill={color} d="M3 25H97V46H3Z" />
      <path fill={gold} d="M42 25C2 25 19-16 50 23C78-16 99 25 58 25V94H42Z" />
      <path d="M20 60h11m-6-6v12m42 11h11m-5-6v12" stroke={cream} />
    </g>
  )
}
export function Parcel() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <Box />
    </svg>
  )
}

export function Lights() {
  return (
    <div className="lights" aria-hidden="true">
      {Array.from({ length: 8 }, (_, n) => (
        <svg key={n} viewBox="0 0 200 56">
          <path d="M0 0Q100 68 200 0" fill="none" stroke="#74634b" strokeWidth="2" />
          {[20, 60, 100, 140, 180].map((x, i) => (
            <g
              key={x}
              transform={'translate(' + x + ' ' + x * (200 - x) * 0.0034 + ') rotate(' + (100 - x) / 3 + ')'}
            >
              <path d="M-3 0h6v7h-6Z" fill={ink} />
              <ellipse
                className="bulb"
                style={{ animationDelay: -i * 0.58 + 's' }}
                cy="12"
                rx="6"
                ry="9"
                fill={[gold, berry, '#78ae92'][(n * 5 + i) % 3]}
              />
            </g>
          ))}
        </svg>
      ))}
    </div>
  )
}

function Books() {
  return (
    <g stroke={ink} strokeWidth="3" strokeLinejoin="round">
      {[berry, '#78ab90', gold].map((fill, i) => (
        <g key={fill} transform={'translate(' + (i % 2) * 12 + ' ' + i * 22 + ')'}>
          <rect width="116" height="22" rx="7" fill={fill} />
          <path fill={cream} d="M9 4H110V18H9Q2 12 9 4Z" />
          <path d="M24 11h54" stroke="#ddc9a3" />
          <path fill={berry} d="M85 10h12v20l-6-6-6 6Z" />
        </g>
      ))}
    </g>
  )
}
function House() {
  return (
    <g stroke={ink} strokeWidth="3" strokeLinejoin="round">
      <path fill="#d59664" d="M7 54L60 8 114 54V116H7Z" />
      <path fill="white" d="M1 43L60 0 120 43Q128 67 106 55L60 20 15 55Q-6 69 1 43Z" />
      <path fill={berry} d="M45 116V81a15 15 0 0 1 30 0V116Z" />
      {[17, 82].map((x) => (
        <g key={x}>
          <rect x={x} y="66" width="21" height="25" fill={gold} />
          <path d={'M' + x + ' 78h21m-10-12v25'} stroke={cream} />
        </g>
      ))}
      <circle cx="60" cy="45" r="9" fill={gold} />
    </g>
  )
}
function Scene() {
  return (
    <svg
      className="scene"
      viewBox="0 0 600 475"
      role="img"
      aria-label="Mochi beside a decorated fir, gingerbread cottage, presents and books"
    >
      <path fill="#f8e3cd" d="M55 360Q-14 191 152 132Q250 118 310 53C476-42 604 182 552 337Z" />
      {Array.from({ length: 44 }, (_, i) => (
        <circle
          key={i}
          cx={85 + ((i * 107) % 440)}
          cy={120 + ((i * 83) % 230)}
          r={2 + (i % 3)}
          fill="white"
        />
      ))}
      <ellipse cx="301" cy="388" rx="289" ry="55" fill="#ecd6b9" />
      <ellipse cx="301" cy="379" rx="288" ry="53" fill="#fffefd" />
      <g transform="translate(46 221) scale(.91)">
        <House />
      </g>
      <g stroke={ink} strokeWidth="4" strokeLinejoin="round">
        <path fill="#a76b43" d="M366 315h44v76h-44Z" />
        {[2, 1, 0].map((i) => (
          <g key={i} transform={'translate(385 ' + (48 + 68 * i) + ') scale(' + (1 + i * 0.29) + ' 1)'}>
            <path
              d="M0 0Q-35 84-91 137Q-99 160-45 149Q-40 170 0 153Q40 170 45 149Q99 160 91 137Q35 84 0 0Z"
              fill={['#77aa83', '#589476', '#40775c'][i]}
            />
            <path d="M-62 103Q-10 146 63 103" fill="none" stroke="#fbe2a3" strokeWidth="5" />
            {[-53, -23, 12, 46].map((x, j) => (
              <g key={x} className="sway">
                <circle
                  cx={x}
                  cy={145 - Math.abs(x) * 0.55}
                  r="10"
                  fill={[berry, gold, '#ffe4dc'][(i + j) % 3]}
                  strokeWidth="2"
                />
                <circle cx={x - 3} cy={142 - Math.abs(x) * 0.55} r="3" fill="white" stroke="none" />
              </g>
            ))}
            <circle className="bulb" cy="87" r="6" fill={gold} stroke="none" />
          </g>
        ))}
        <path d="M385 10L399 35 428 40 407 61 412 90 385 76 358 90 363 61 342 40 371 35Z" fill={gold} />
        <path d="M435 180l34 9-14 54q-6 22-40 9-21-14 10-29Z" fill={berry} />
        <path fill={cream} d="M429 173l45 12-4 16-45-12Z" />
      </g>
      <g transform="translate(40 330) rotate(-4)">
        <Books />
      </g>
      <g transform="translate(474 253) rotate(22)">
        <path d="M0 100V24a19 19 0 0 1 38 0" fill="none" stroke={berry} strokeWidth="16" />
        <path
          d="M0 100V24a19 19 0 0 1 38 0"
          fill="none"
          stroke="white"
          strokeWidth="16"
          strokeDasharray="9 10"
        />
      </g>
      <g transform="translate(434 304) scale(1.22)">
        <Box />
      </g>
      <g transform="translate(365 347) scale(.85)">
        <Box color="#efacb8" />
      </g>
      <svg x="99" y="135" width="314" height="304">
        <Mochi />
      </svg>
      {[
        [82, 139],
        [271, 69],
        [535, 166],
        [56, 406],
        [318, 430],
      ].map(([x, y]) => (
        <path
          key={x}
          transform={'translate(' + x + ' ' + y + ')'}
          fill={gold}
          stroke="#b67538"
          strokeWidth="2"
          d="M0-16Q2-2 13 0Q2 2 0 16Q-2 2-13 0Q-2-2 0-16Z"
        />
      ))}
    </svg>
  )
}

export function Home({ desk, demo }: { desk: () => void; demo: () => void }) {
  const [lit, setLit] = useState<string[]>([])
  return (
    <>
      <div className="snow" aria-hidden="true">
        {Array.from({ length: 16 }, (_, i) => (
          <span key={i} style={{ left: 6 * i + '%', animationDelay: -i * 1.7 + 's' }}>
            ❄
          </span>
        ))}
      </div>
      <section className="hero">
        <div>
          <small className="badge">✦ Christmas Edition ✦</small>
          <h1>
            Make it <em>click.</em>
          </h1>
          <h3>Little learning gaps. Big lightbulb moments.</h3>
          <p>
            Stuck on a tricky topic? Follow the clues back to the idea you missed, practice it with Mochi and
            try again.
          </p>
          <div className="actions">
            <button onClick={desk}>Start learning →</button>
            <button className="quiet" onClick={demo}>
              Try a little demo
            </button>
          </div>
        </div>
        <Scene />
      </section>
      <section className="steps">
        <h2>One little light at a time</h2>
        <div>
          {['Find the missing piece', 'Grow your understanding', 'Light up your knowledge tree'].map(
            (t, i) => (
              <article key={t}>
                <svg viewBox="0 0 140 124" aria-hidden="true">
                  {i === 0 ? (
                    <g transform="translate(9 4)">
                      <House />
                    </g>
                  ) : i === 1 ? (
                    <g transform="translate(4 32)">
                      <Books />
                    </g>
                  ) : (
                    <g transform="translate(22 12)">
                      <Box />
                    </g>
                  )}
                </svg>
                <h3>
                  {i + 1}. {t}
                </h3>
                <p>
                  {
                    [
                      'Answer a few questions to trace a tricky topic back to its foundations.',
                      'Unwrap a short lesson with a worked example and a chance to practice.',
                      'Show what you know across different questions to make an ornament glow.',
                    ][i]
                  }
                </p>
              </article>
            ),
          )}
        </div>
      </section>
      <section className="preview">
        <h2>Try lighting a branch</h2>
        <p>Tap an ornament to preview its glow. Your progress stays unchanged.</p>
        {['Boolean algebra', 'Logic gates', 'Combinational circuits'].map((id) => (
          <button
            key={id}
            aria-pressed={lit.includes(id)}
            onClick={() => setLit(lit.includes(id) ? lit.filter((x) => x !== id) : [...lit, id])}
          >
            <i className={lit.includes(id) ? 'mastered' : 'unassessed'}>★</i>
            {id}
          </button>
        ))}
        <h3>How does Click work?</h3>
        <p>
          Today, curated questions and a prerequisite graph guide each offline check. In Phase 4, AI will help
          turn your materials into concepts and evaluate written answers. The graph will still guide the
          investigation.
        </p>
      </section>
    </>
  )
}

export function Desk({ open }: { open: () => void }) {
  return (
    <>
      <h1>Santa’s Study Desk</h1>
      <div className="split planner">
        <article className="paper sample">
          <Mochi mood="curious" />
          <small>What are we learning today?</small>
          <h2>Digital Logic Design</h2>
          <p>15 concepts · Offline Demo</p>
          <p>
            Work through a synchronous mod-8 counter or pick any ornament to explore gates, flip-flops and
            state transitions.
          </p>
          <button onClick={open}>Open Knowledge Tree →</button>
        </article>
        <MaterialInput />
      </div>
    </>
  )
}
function MaterialInput() {
  return (
    <section className="paper">
      <h2>Bring your own material</h2>
      <p>Coming in Phase 4 with AI and PDF extraction. These inputs are disabled. Nothing is uploaded.</p>
      <fieldset disabled>
        <label>
          Topic
          <input type="text" placeholder="e.g. Operating systems" />
        </label>
        <label>
          Study notes
          <textarea rows={4} placeholder="Your lecture notes" />
        </label>
        <label className="upload">
          Upload a PDF
          <input type="file" accept=".pdf" />
        </label>
      </fieldset>
    </section>
  )
}
