import { useMemo, useState } from 'react'
import Interactive from '../components/Interactive.jsx'
import TargetGame from './engine/TargetGame.jsx'

/*
  "Eat to choose": embedded, player-driven difficulty, inspired by fl0w
  (Chen's game built around embedded difficulty choices). Clicking a blue orb
  rises one layer (easier); clicking a red orb dives one layer deeper (harder).
  A gold bonus target sometimes appears as an optional challenge. The game
  never pauses for a menu. Layers and numbers are illustrative.
*/

const LAYERS = 8
const START_LAYER = 3
const ORB_R = 13
const BONUS_EVERY = 9 // seconds
const BONUS_LIFE = 3.2

const params = (layer) => {
  const d = 1 + (layer - 1) * (8 / (LAYERS - 1))
  return { speed: Math.round(70 + d * 38), radius: Math.round(34 - d * 1.8), lifetime: 3.6 - d * 0.2 }
}

const newOrb = (kind, w, h) => ({
  kind,
  x: Math.random() * (w - 60) + 30,
  y: h - 30,
  vx: (Math.random() - 0.5) * 40,
  vy: -(18 + Math.random() * 14),
  phase: Math.random() * 6,
})

export default function EatToChoose() {
  const [snap, setSnap] = useState({ status: 'idle' })

  const hooks = useMemo(
    () => ({
      init(g) {
        g.layer = START_LAYER
        g.orbs = []
        g.orbTimer = { blue: 0.5, red: 2.5 }
        g.bonus = null
        g.bonusTimer = BONUS_EVERY
        g.bonusHits = 0
        g.bonusSeen = 0
        g.choices = 0
        g.banner = 1.4
        g.bannerText = `Layer ${START_LAYER}`
      },
      params: (g) => params(g.layer),
      tick(g, dt, w, h) {
        // Orbs float upward slowly and respawn when they leave or are eaten.
        for (const kind of ['blue', 'red']) {
          if (!g.orbs.some((o) => o.kind === kind)) {
            g.orbTimer[kind] -= dt
            if (g.orbTimer[kind] <= 0) g.orbs.push(newOrb(kind, w, h))
          }
        }
        for (const o of g.orbs) {
          o.phase += dt
          o.x += (o.vx + Math.sin(o.phase * 1.5) * 20) * dt
          o.y += o.vy * dt
        }
        g.orbs = g.orbs.filter((o) => {
          const keep = o.y > -ORB_R && o.x > -ORB_R && o.x < w + ORB_R
          if (!keep) g.orbTimer[o.kind] = 1.5
          return keep
        })

        // Optional bonus target: small, fast, and short-lived. No penalty for ignoring it.
        if (g.bonus) {
          const b = g.bonus
          b.age += dt
          b.x += b.vx * dt
          b.y += b.vy * dt
          if (b.x < 10 || b.x > w - 10) b.vx *= -1
          if (b.y < 40 || b.y > h - 10) b.vy *= -1
          if (b.age > BONUS_LIFE) g.bonus = null
        } else {
          g.bonusTimer -= dt
          if (g.bonusTimer <= 0) {
            const a = Math.random() * Math.PI * 2
            g.bonus = { x: w / 2, y: h / 2, vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, age: 0 }
            g.bonusSeen++
            g.bonusTimer = BONUS_EVERY
          }
        }
        if (g.banner > 0) g.banner -= dt
      },
      click(g, x, y) {
        const b = g.bonus
        if (b && Math.hypot(x - b.x, y - b.y) <= 14) {
          g.bonusHits++
          g.effects.push({ x: b.x, y: b.y, r: 9, t: 0, kind: 'hit' })
          g.bonus = null
          return true
        }
        const o = g.orbs.find((orb) => Math.hypot(x - orb.x, y - orb.y) <= ORB_R + 6)
        if (!o) return false
        g.orbs = g.orbs.filter((orb) => orb !== o)
        g.orbTimer[o.kind] = 2.5
        const next = Math.min(LAYERS, Math.max(1, g.layer + (o.kind === 'red' ? 1 : -1)))
        if (next !== g.layer) {
          g.layer = next
          g.choices++
          g.banner = 1.4
          g.bannerText = `${o.kind === 'red' ? 'Dove to' : 'Rose to'} layer ${next}`
        }
        return true
      },
      drawBack(ctx, g, c, w, h) {
        // The deeper the layer, the darker and bluer the water.
        const k = (g.layer - 1) / (LAYERS - 1)
        const grad = ctx.createLinearGradient(0, 0, 0, h)
        grad.addColorStop(0, `rgba(20, 60, 90, ${0.35 - k * 0.3})`)
        grad.addColorStop(1, `rgba(5, 15, 35, ${0.25 + k * 0.5})`)
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, w, h)
      },
      draw(ctx, g, c, w) {
        for (const o of g.orbs) {
          ctx.beginPath()
          ctx.arc(o.x, o.y, ORB_R + 5, 0, Math.PI * 2)
          ctx.fillStyle = o.kind === 'blue' ? c.blue : c.red
          ctx.globalAlpha = 0.18
          ctx.fill()
          ctx.globalAlpha = 1
          ctx.beginPath()
          ctx.arc(o.x, o.y, ORB_R, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = '#000'
          ctx.font = '600 12px Poppins, sans-serif'
          ctx.textAlign = 'center'
          ctx.fillText(o.kind === 'blue' ? '▲' : '▼', o.x, o.y + 4)
        }
        if (g.bonus) {
          const b = g.bonus
          ctx.globalAlpha = Math.min(1, (BONUS_LIFE - b.age) * 2)
          ctx.beginPath()
          ctx.arc(b.x, b.y, 9, 0, Math.PI * 2)
          ctx.fillStyle = c.gold
          ctx.fill()
          ctx.globalAlpha = 1
        }
        if (g.banner > 0) {
          ctx.globalAlpha = Math.min(1, g.banner)
          ctx.fillStyle = c.white
          ctx.font = '600 16px Poppins, sans-serif'
          ctx.textAlign = 'center'
          ctx.fillText(g.bannerText, w / 2, 28)
          ctx.globalAlpha = 1
        }
      },
      snapshot: (g) => ({ layer: g.layer, choices: g.choices, bonusHits: g.bonusHits, bonusSeen: g.bonusSeen }),
    }),
    [],
  )

  const layer = snap.layer ?? START_LAYER

  return (
    <Interactive
      title="Eat to choose"
      caption="Hit the green targets as usual. To change the difficulty, click a floating orb: blue rises one layer and makes the game easier, red dives one layer deeper and makes it harder. Now and then a small gold target appears. Catching it is optional."
      note="Illustration of the concept"
      sources="Embedded choice from Chen (2007, p. 33) and Smeddinck et al. (2016, p. 5597). Red and blue food modeled on fl0w as described by Smeddinck et al. (2016, p. 5601). Optional challenge from Venturelli (2016). Layers and numbers are illustrative."
    >
      <div className="dda">
        <div className="dda-hud" aria-live="polite">
          <span className="eat-depth">
            Layer {layer} of {LAYERS}
            <span className="eat-meter" aria-hidden="true">
              {Array.from({ length: LAYERS }, (_, i) => (
                <span key={i} className={i < layer ? 'is-on' : ''} />
              ))}
            </span>
          </span>
          <span>Hits {snap.hits ?? 0} · Escaped {snap.escapes ?? 0}</span>
          <span>Gold {snap.bonusHits ?? 0}</span>
        </div>

        <TargetGame
          hooks={hooks}
          onChange={setSnap}
          overText="Game ended"
          overExtra={
            snap.hits != null && (
              <p className="tg-over-sub">
                You changed the difficulty {snap.choices} time{snap.choices === 1 ? '' : 's'} without
                leaving the game, finished on layer {layer}, and caught {snap.bonusHits} of{' '}
                {snap.bonusSeen} optional gold targets.
              </p>
            )
          }
        />

        <p className="dda-legend">
          <span><span className="eat-key is-blue" /> Easier (rise)</span>
          <span><span className="eat-key is-red" /> Harder (dive)</span>
          <span><span className="eat-key is-gold" /> Optional bonus</span>
        </p>
      </div>
    </Interactive>
  )
}
