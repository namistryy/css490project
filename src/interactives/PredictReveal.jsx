import { useState } from 'react'
import Interactive from '../components/Interactive.jsx'

/*
  "Predict, then reveal": the reader guesses which difficulty approach gave
  players the most autonomy, then sees the real means from Smeddinck et al.
  (2016), Table 1 (Study 1, p. 5600) and Table 3 (Study 2, p. 5602).
  All values are 5-point Likert means.
*/

const APPROACHES = [
  { key: 'auto', name: 'Hidden', paper: 'auto' },
  { key: 'menu', name: 'Explicit', paper: 'menu' },
  { key: 'embedded', name: 'Embedded', paper: 'embedded' },
]

const STUDIES = [
  {
    key: 's1',
    name: 'Study 1',
    game: 'THYFTHYF',
    players: 40,
    page: 'Table 1, p. 5600',
    measures: {
      autonomy: { auto: [2.68, 0.9], menu: [2.9, 0.74], embedded: [3.07, 0.75] },
      enjoyment: { auto: [3.3, 0.61], menu: [3.38, 0.47], embedded: [3.34, 0.53] },
      immersion: { auto: [2.73, 0.71], menu: [2.84, 0.73], embedded: [2.83, 0.74] },
    },
    sig: { measure: 'autonomy', a: 'auto', b: 'embedded', p: '.02' },
    embedded: 'A five-level choice, made once per round as a jetpack start boost',
  },
  {
    key: 's2',
    name: 'Study 2',
    game: 'fl0w',
    players: 18,
    page: 'Table 3, p. 5602',
    measures: {
      autonomy: { auto: [2.84, 0.47], menu: [3.17, 0.67], embedded: [3.06, 0.7] },
      enjoyment: { auto: [3.64, 0.39], menu: [3.82, 0.36], embedded: [3.67, 0.5] },
      immersion: { auto: [2.63, 0.7], menu: [2.6, 0.77], embedded: [2.67, 0.62] },
    },
    sig: { measure: 'autonomy', a: 'auto', b: 'menu', p: '.047' },
    embedded: 'A two-way choice (up or down), always available but only by chasing special food',
  },
]

const MEASURES = {
  autonomy: 'Autonomy',
  enjoyment: 'Interest and enjoyment',
  immersion: 'Presence and immersion',
}

export default function PredictReveal() {
  const [guess, setGuess] = useState(null)
  const [study, setStudy] = useState(0)
  const [measure, setMeasure] = useState('autonomy')
  const s = STUDIES[study]
  const data = s.measures[measure]
  const top = APPROACHES.reduce((best, a) => (data[a.key][0] > data[best.key][0] ? a : best))
  const guessName = APPROACHES.find((a) => a.key === guess)?.name

  return (
    <Interactive
      title="Predict, then reveal"
      caption="Smeddinck et al. (2016) tested all three approaches with the same players. Make a prediction before you look at the results."
      note="Real study data"
      sources="Means from Smeddinck et al. (2016), Table 1 (p. 5600) and Table 3 (p. 5602), measured on 5-point scales. Significance from pp. 5600 and 5602. Approach names on this page: Hidden = auto, Explicit = menu, Embedded = embedded."
    >
      <div className="pr">
        <fieldset className="dda-choice">
          <legend>Which approach gave players the strongest sense of autonomy?</legend>
          <div className="dda-options">
            {APPROACHES.map((a) => (
              <button key={a.key} type="button" aria-pressed={guess === a.key} onClick={() => setGuess(a.key)}>
                {a.name}
              </button>
            ))}
          </div>
        </fieldset>

        {!guess ? (
          <div className="pr-locked" aria-hidden="true">
            Results appear after you make a prediction.
          </div>
        ) : (
          <>
            <div className="pr-tabs" role="group" aria-label="Study">
              {STUDIES.map((st, i) => (
                <button key={st.key} type="button" aria-pressed={study === i} onClick={() => setStudy(i)}>
                  {st.name}: {st.game} ({st.players} players)
                </button>
              ))}
            </div>

            <div className="pr-tabs pr-measures" role="group" aria-label="Measure">
              {Object.entries(MEASURES).map(([key, name]) => (
                <button key={key} type="button" aria-pressed={measure === key} onClick={() => setMeasure(key)}>
                  {name}
                </button>
              ))}
            </div>

            <BarChart study={s} measure={measure} guess={guess} />

            <p className="dda-note" aria-live="polite">
              {measure === 'autonomy' ? (
                <>
                  You guessed <strong>{guessName}</strong>. In {s.name}, <strong>{top.name}</strong> scored
                  highest on autonomy, and the only significant difference was between{' '}
                  {APPROACHES.find((a) => a.key === s.sig.a).name} and{' '}
                  {APPROACHES.find((a) => a.key === s.sig.b).name} (p = {s.sig.p}).{' '}
                  {study === 0
                    ? 'Now switch to Study 2.'
                    : 'Embedded and Explicit swapped places, and the gap between them was not significant in either study.'}
                </>
              ) : (
                <>
                  The bars are almost level. Neither study found a significant difference in{' '}
                  {MEASURES[measure].toLowerCase()} between the three approaches.
                </>
              )}
            </p>

            {study === 1 && (
              <div className="pr-why">
                <h5>Why the order switched</h5>
                <table className="pr-compare">
                  <thead>
                    <tr>
                      <th scope="col">Embedded choice in…</th>
                      <th scope="col">How it worked</th>
                    </tr>
                  </thead>
                  <tbody>
                    {STUDIES.map((st) => (
                      <tr key={st.key}>
                        <th scope="row">
                          {st.name} ({st.game})
                        </th>
                        <td>{st.embedded}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </Interactive>
  )
}

// Vertical bars on the full 1–5 scale, one per approach.
function BarChart({ study, measure, guess }) {
  const [hover, setHover] = useState(null)
  const data = study.measures[measure]
  const W = 360
  const H = 220
  const pad = { l: 34, r: 10, t: 26, b: 34 }
  const plotH = H - pad.t - pad.b
  const y = (v) => pad.t + plotH - ((v - 1) / 4) * plotH
  const band = (W - pad.l - pad.r) / APPROACHES.length
  const barW = 44
  const sig = study.sig.measure === measure ? study.sig : null
  const cx = (key) => pad.l + band * APPROACHES.findIndex((a) => a.key === key) + band / 2

  return (
    <div className="pr-chart-wrap">
      <svg
        className="pr-chart"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`${MEASURES[measure]} in ${study.name}: ${APPROACHES.map((a) => `${a.name} ${data[a.key][0]}`).join(', ')}`}
      >
        {[1, 2, 3, 4, 5].map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} className="pr-grid" />
            <text x={pad.l - 8} y={y(v) + 4} className="pr-axis" textAnchor="end">{v}</text>
          </g>
        ))}
        {APPROACHES.map((a) => {
          const [m, sd] = data[a.key]
          const x = cx(a.key)
          const top = y(m)
          const base = y(1)
          return (
            <g
              key={a.key}
              onPointerEnter={() => setHover(a.key)}
              onPointerLeave={() => setHover(null)}
            >
              <rect x={x - band / 2} y={pad.t} width={band} height={plotH} fill="transparent" />
              <path
                d={`M${x - barW / 2} ${base} V${top + 4} Q${x - barW / 2} ${top} ${x - barW / 2 + 4} ${top} H${x + barW / 2 - 4} Q${x + barW / 2} ${top} ${x + barW / 2} ${top + 4} V${base} Z`}
                className={`pr-bar${guess === a.key ? ' is-guess' : ''}`}
                style={{ transition: 'd 0.4s ease' }}
              />
              <text x={x} y={top - 6} className="pr-value" textAnchor="middle">{m.toFixed(2)}</text>
              <text x={x} y={H - 14} className="pr-label" textAnchor="middle">{a.name}</text>
              {guess === a.key && (
                <text x={x} y={H - 2} className="pr-guess" textAnchor="middle">your guess</text>
              )}
              {hover === a.key && (
                <g className="pr-tip" transform={`translate(${Math.min(W - 120, Math.max(0, x - 60))}, ${Math.max(0, top - 54)})`}>
                  <rect width="120" height="34" rx="4" />
                  <text x="8" y="14">{a.name} ({a.paper})</text>
                  <text x="8" y="27">M = {m.toFixed(2)}, SD = {sd.toFixed(2)}</text>
                </g>
              )}
            </g>
          )
        })}
        {sig && (
          <g className="pr-sig">
            <path
              d={`M${cx(sig.a)} ${pad.t - 4} V${pad.t - 10} H${cx(sig.b)} V${pad.t - 4}`}
              fill="none"
            />
            <text x={(cx(sig.a) + cx(sig.b)) / 2} y={pad.t - 14} textAnchor="middle">p = {sig.p}</text>
          </g>
        )}
      </svg>

      <details className="pr-table">
        <summary>Show as a table</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Approach</th>
              <th scope="col">Mean</th>
              <th scope="col">SD</th>
            </tr>
          </thead>
          <tbody>
            {APPROACHES.map((a) => (
              <tr key={a.key}>
                <th scope="row">{a.name} ({a.paper})</th>
                <td>{data[a.key][0].toFixed(2)}</td>
                <td>{data[a.key][1].toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  )
}
