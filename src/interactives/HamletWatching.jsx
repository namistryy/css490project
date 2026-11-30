import { useMemo, useState } from 'react'
import Interactive from '../components/Interactive.jsx'
import TargetGame from './engine/TargetGame.jsx'

/*
  "Hamlet is watching": hidden, system-driven DDA modeled on Hunicke and
  Chapman's (2004) Hamlet. The game secretly watches for "flailing" and adjusts
  difficulty without telling the player. After the round, the reveal lists
  every change. Rules and numbers are illustrative.
*/

const ROUND = 40
const START_D = 6
const CHECK_EVERY = 1.5 // seconds between Hamlet's checks

const POLICIES = {
  comfort: { name: 'Comfort zone', desc: 'Steps in often to keep you from struggling.' },
  discomfort: { name: 'Discomfort zone', desc: 'Lets you struggle and only steps in when you are about to lose.' },
}
const MODES = {
  reactive: { name: 'Reactive', desc: 'Changes the target already on screen.' },
  proactive: { name: 'Proactive', desc: 'Changes the next target, out of sight.' },
}

const params = (d) => ({
  speed: Math.round(70 + d * 38),
  radius: Math.round(34 - d * 1.8),
  lifetime: 3.6 - d * 0.2,
})

const fmt = (t) => `0:${String(Math.floor(t)).padStart(2, '0')}`

export default function HamletWatching() {
  const [policy, setPolicy] = useState('comfort')
  const [mode, setMode] = useState('reactive')
  const [snap, setSnap] = useState({ status: 'idle' })
  const [revealed, setRevealed] = useState(false)
  const [round, setRound] = useState({ policy: 'comfort', mode: 'reactive' })

  const hooks = useMemo(
    () => ({
      init(g) {
        g.d = START_D
        g.recent = []
        g.log = []
        g.trace = [{ t: 0, d: START_D }]
        g.nextCheck = CHECK_EVERY
        g.policy = policy
        g.mode = mode
        setRevealed(false)
        setRound({ policy, mode })
      },
      params: (g) => params(g.d),
      onResult(g, kind) {
        g.recent.push(kind === 'hit' ? 1 : 0)
        if (g.recent.length > 4) g.recent.shift()
      },
      tick(g, dt) {
        if (g.t < g.nextCheck) return
        g.nextCheck += CHECK_EVERY
        const fails = g.recent.filter((r) => r === 0).length
        let change = 0
        let reason = ''
        if (g.policy === 'comfort') {
          if (fails >= 2) { change = -0.8; reason = `You failed ${fails} of your last ${g.recent.length} tries` }
          else if (g.recent.length >= 4 && fails === 0) { change = 0.4; reason = 'You hit 4 in a row' }
        } else {
          if (g.lives <= 1 && fails >= 1) { change = -1.4; reason = 'You were down to your last life' }
          else if (g.recent.length >= 3 && fails === 0) { change = 0.8; reason = `You hit ${g.recent.length} in a row` }
        }
        const cap = g.policy === 'comfort' ? 7 : 10
        const next = Math.min(cap, Math.max(1, g.d + change))
        if (!change || next === g.d) return
        const before = params(g.d)
        const after = params(next)
        g.d = next
        g.recent = []
        g.trace.push({ t: g.t, d: next })
        const onScreen = g.mode === 'reactive' && g.target
        if (onScreen) {
          g.target.speed = after.speed
          g.target.radius = after.radius
          g.target.lifetime = Math.max(g.target.age + 0.4, after.lifetime)
        }
        g.log.push({
          t: g.t,
          reason,
          easier: change < 0,
          onScreen: Boolean(onScreen),
          what: `${change < 0 ? 'Slowed' : 'Sped up'} ${onScreen ? 'the target you were looking at' : 'the next target'} (${before.speed} → ${after.speed} px/s) and made it ${change < 0 ? 'bigger' : 'smaller'}`,
        })
      },
      snapshot: (g) => ({ log: g.log, trace: g.trace }),
    }),
    [policy, mode],
  )

  const running = snap.status === 'running' || snap.status === 'paused'
  const over = snap.status === 'over'
  const log = snap.log ?? []
  const visible = log.filter((e) => e.onScreen).length

  return (
    <Interactive
      title="Hamlet is watching"
      caption="Pick a policy and a type of change, then play a 40-second round. The game adjusts itself in secret, just like Hamlet. When the round ends, reveal what it did."
      note="Illustration of the concept"
      sources="Based on Hunicke and Chapman (2004, pp. 2–5): flailing detection, comfort and discomfort zone policies, and reactive and proactive adjustments. Rules and numbers are illustrative."
    >
      <div className="dda">
        <div className="dda-settings">
          <Choice label="Policy" options={POLICIES} value={policy} onChange={setPolicy} disabled={running} />
          <Choice label="Type of change" options={MODES} value={mode} onChange={setMode} disabled={running} />
          {running && <p className="dda-hint">Settings are locked until the round ends.</p>}
        </div>

        <div className="dda-hud" aria-live="polite">
          <span>Time {fmt(Math.max(0, ROUND - (snap.t ?? 0)))}</span>
          <span>Lives {'●'.repeat(Math.max(0, snap.lives ?? 3))}{'○'.repeat(Math.max(0, 3 - (snap.lives ?? 3)))}</span>
          <span>Hits {snap.hits ?? 0} · Escaped {snap.escapes ?? 0}</span>
        </div>

        <TargetGame
          hooks={hooks}
          lives={3}
          roundSeconds={ROUND}
          onChange={setSnap}
          overText={snap.endReason === 'lives' ? 'Out of lives' : 'Round over'}
          overExtra={
            !revealed && (
              <p className="tg-over-sub">
                Hamlet made <strong>{log.length}</strong> change{log.length === 1 ? '' : 's'} you were not told about.
                <button type="button" className="tg-link" onClick={() => setRevealed(true)}>
                  Reveal them
                </button>
              </p>
            )
          }
        />

        {over && revealed && (
          <div className="dda-reveal">
            <h5>
              What Hamlet did · {POLICIES[round.policy].name}, {MODES[round.mode].name.toLowerCase()}
            </h5>
            <Trace trace={snap.trace ?? []} end={snap.t ?? ROUND} />
            {log.length === 0 ? (
              <p>Hamlet made no changes this round.</p>
            ) : (
              <ol className="dda-log">
                {log.map((e, i) => (
                  <li key={i} className={e.easier ? 'is-easier' : 'is-harder'}>
                    <span className="dda-log-time">{fmt(e.t)}</span>
                    <span>
                      {e.reason}. {e.what}.
                    </span>
                  </li>
                ))}
              </ol>
            )}
            {round.mode === 'reactive' && log.length > 0 && (
              <p className="dda-note">
                {visible} of these changes happened to a target while you were looking at it. Did you
                notice any of them?
              </p>
            )}
            {round.mode === 'proactive' && log.length > 0 && (
              <p className="dda-note">
                Every change was made to a target that had not appeared yet, so there was nothing on
                screen to give it away.
              </p>
            )}
          </div>
        )}
      </div>
    </Interactive>
  )
}

function Choice({ label, options, value, onChange, disabled }) {
  return (
    <fieldset className="dda-choice" disabled={disabled}>
      <legend>{label}</legend>
      <div className="dda-options">
        {Object.entries(options).map(([key, o]) => (
          <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)}>
            {o.name}
          </button>
        ))}
      </div>
      <p className="dda-desc">{options[value].desc}</p>
    </fieldset>
  )
}

// Hidden difficulty over the round, as a step line.
function Trace({ trace, end }) {
  const W = 300
  const Hh = 70
  const x = (t) => (Math.min(t, end) / Math.max(end, 1)) * W
  const y = (d) => Hh - ((d - 1) / 9) * Hh
  let path = ''
  trace.forEach((p, i) => {
    path += i === 0 ? `M0 ${y(p.d)}` : ` H${x(p.t)} V${y(p.d)}`
  })
  path += ` H${W}`
  return (
    <svg className="dda-trace" viewBox={`0 0 ${W} ${Hh + 18}`} role="img" aria-label="Hidden difficulty over the round">
      <text x="0" y={Hh + 14} className="dda-trace-label">Hidden difficulty over the round</text>
      <line x1="0" y1={Hh} x2={W} y2={Hh} className="dda-trace-axis" />
      <path d={path} className="dda-trace-line" />
    </svg>
  )
}
