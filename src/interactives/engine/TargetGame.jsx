import { useEffect, useRef, useState } from 'react'

/*
  Shared target game used by the three DDA approach sections.

  Click the moving target before it escapes (the ring around it shows the time
  left). Each approach plugs its own difficulty logic in through `hooks`:

    init(g)                  add custom fields to a new game
    params(g)                { speed, radius, lifetime } for the next target
    timeScale(g)             slow the game down (1 = normal)
    invincible(g)            escapes cost no lives
    onResult(g, kind)        after 'hit' | 'miss' | 'escape'
    tick(g, dt, w, h)        every frame (real seconds)
    click(g, x, y)           return true to consume the click
    onOutOfLives(g)          may refill lives; if not, the game ends
    isDone(g)                return true to end the game
    draw(ctx, g, colors, w, h)
    snapshot(g)              extra values to pass to onChange

  The parent renders the HUD from the snapshots passed to onChange.
  `apiRef.current` exposes { game(), notify() } for buttons outside the canvas.
*/

const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

export default function TargetGame({
  hooks,
  lives = null,
  roundSeconds = null,
  paused = false,
  onChange,
  apiRef,
  overText = 'Round over',
  overExtra = null,
  label = 'Moving target to click',
}) {
  const canvasRef = useRef(null)
  const game = useRef(null)
  const hooksRef = useRef(hooks)
  const pausedRef = useRef(paused)
  const onChangeRef = useRef(onChange)
  const [status, setStatus] = useState('idle') // idle | running | paused | over
  const [runKey, setRunKey] = useState(0)

  hooksRef.current = hooks
  pausedRef.current = paused
  onChangeRef.current = onChange

  const newGame = () => {
    const g = { t: 0, hits: 0, misses: 0, escapes: 0, lives, streak: 0, target: null, effects: [], endReason: null }
    hooksRef.current.init?.(g)
    return g
  }

  const notify = (st) => {
    const g = game.current
    if (!g) return onChangeRef.current?.({ status: st ?? 'idle' })
    onChangeRef.current?.({
      status: st,
      t: g.t,
      hits: g.hits,
      misses: g.misses,
      escapes: g.escapes,
      lives: g.lives,
      endReason: g.endReason,
      ...(hooksRef.current.snapshot?.(g) ?? {}),
    })
  }

  if (apiRef) apiRef.current = { game: () => game.current, notify: () => notify(status) }

  // Report status changes to the parent.
  useEffect(() => {
    notify(status)
  }, [status]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (status !== 'running') return
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const colors = {
      target: cssVar('--flow'),
      white: cssVar('--white'),
      muted: cssVar('--muted'),
      red: cssVar('--frustrated'),
      blue: cssVar('--bored'),
      gold: cssVar('--bonus'),
    }
    let w = 0
    let h = 0
    let raf = 0
    let last = performance.now()
    let sinceNotify = 0
    if (!game.current) game.current = newGame()
    const g = game.current
    const H = () => hooksRef.current

    const resize = () => {
      const r = canvas.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1
      w = r.width
      h = r.height
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)

    const spawn = () => {
      const p = H().params(g)
      const a = Math.random() * Math.PI * 2
      g.target = {
        x: p.radius + Math.random() * (w - 2 * p.radius),
        y: p.radius + 40 + Math.random() * Math.max(1, h - 2 * p.radius - 40),
        vx: Math.cos(a),
        vy: Math.sin(a),
        speed: p.speed,
        radius: p.radius,
        lifetime: p.lifetime,
        age: 0,
      }
    }

    const end = (reason) => {
      g.endReason = reason
      setStatus('over')
    }

    const loseLife = () => {
      if (g.lives == null || H().invincible?.(g)) return
      g.lives -= 1
      if (g.lives <= 0) {
        H().onOutOfLives?.(g)
        if (g.lives <= 0) end('lives')
      }
    }

    const result = (kind) => {
      H().onResult?.(g, kind)
      if (H().isDone?.(g)) end('done')
      notify('running')
    }

    const onPointer = (e) => {
      if (pausedRef.current) return
      const r = canvas.getBoundingClientRect()
      const x = e.clientX - r.left
      const y = e.clientY - r.top
      if (H().click?.(g, x, y)) return notify('running')
      const t = g.target
      if (t && Math.hypot(x - t.x, y - t.y) <= t.radius + 4) {
        g.hits++
        g.streak++
        g.effects.push({ x: t.x, y: t.y, r: t.radius, t: 0, kind: 'hit' })
        g.target = null
        result('hit')
      } else {
        g.misses++
        g.streak = 0
        g.effects.push({ x, y, t: 0, kind: 'miss' })
        result('miss')
      }
    }
    canvas.addEventListener('pointerdown', onPointer)

    const draw = () => {
      ctx.clearRect(0, 0, w, h)
      H().drawBack?.(ctx, g, colors, w, h)
      const t = g.target
      if (t) {
        ctx.beginPath()
        ctx.arc(t.x, t.y, t.radius, 0, Math.PI * 2)
        ctx.fillStyle = colors.target
        ctx.fill()
        ctx.beginPath()
        ctx.arc(t.x, t.y, t.radius * 0.45, 0, Math.PI * 2)
        ctx.fillStyle = '#0b0b0b'
        ctx.fill()
        // Time left before the target escapes
        const left = Math.max(0, 1 - t.age / t.lifetime)
        ctx.beginPath()
        ctx.arc(t.x, t.y, t.radius + 5, -Math.PI / 2, -Math.PI / 2 + left * Math.PI * 2)
        ctx.strokeStyle = left < 0.3 ? colors.red : colors.white
        ctx.lineWidth = 2
        ctx.stroke()
      }
      for (const e of g.effects) {
        const k = e.t / 0.5
        ctx.globalAlpha = 1 - k
        if (e.kind === 'hit') {
          ctx.beginPath()
          ctx.arc(e.x, e.y, e.r + k * 24, 0, Math.PI * 2)
          ctx.strokeStyle = colors.white
          ctx.lineWidth = 2
          ctx.stroke()
        } else if (e.kind === 'escape') {
          ctx.beginPath()
          ctx.arc(e.x, e.y, e.r * (1 - k), 0, Math.PI * 2)
          ctx.strokeStyle = colors.red
          ctx.lineWidth = 2
          ctx.stroke()
        } else {
          ctx.strokeStyle = colors.muted
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.moveTo(e.x - 6, e.y - 6); ctx.lineTo(e.x + 6, e.y + 6)
          ctx.moveTo(e.x + 6, e.y - 6); ctx.lineTo(e.x - 6, e.y + 6)
          ctx.stroke()
        }
        ctx.globalAlpha = 1
      }
      H().draw?.(ctx, g, colors, w, h)
    }

    const step = (dt) => {
      if (H().isDone?.(g)) return end('done')
      g.t += dt
      const sdt = dt * (H().timeScale?.(g) ?? 1)
      if (!g.target) spawn()
      const t = g.target
      t.x += t.vx * t.speed * sdt
      t.y += t.vy * t.speed * sdt
      if (t.x < t.radius || t.x > w - t.radius) { t.vx *= -1; t.x = Math.max(t.radius, Math.min(w - t.radius, t.x)) }
      if (t.y < t.radius || t.y > h - t.radius) { t.vy *= -1; t.y = Math.max(t.radius, Math.min(h - t.radius, t.y)) }
      t.age += sdt
      if (t.age >= t.lifetime) {
        g.escapes++
        g.streak = 0
        g.effects.push({ x: t.x, y: t.y, r: t.radius, t: 0, kind: 'escape' })
        g.target = null
        loseLife()
        result('escape')
      }
      g.effects = g.effects.filter((e) => (e.t += dt) < 0.5)
      H().tick?.(g, dt, w, h, sdt)
      if (roundSeconds && g.t >= roundSeconds) end('time')
    }

    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!pausedRef.current && !g.endReason) {
        step(dt)
        sinceNotify += dt
        if (sinceNotify > 0.25) {
          sinceNotify = 0
          notify('running')
        }
      }
      draw()
      if (!g.endReason) raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    // Pause when scrolled out of view.
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) setStatus((s) => (s === 'running' ? 'paused' : s))
    })
    io.observe(canvas)

    return () => {
      cancelAnimationFrame(raf)
      canvas.removeEventListener('pointerdown', onPointer)
      ro.disconnect()
      io.disconnect()
    }
  }, [status, runKey]) // eslint-disable-line react-hooks/exhaustive-deps

  const clearCanvas = () => {
    const c = canvasRef.current
    c?.getContext('2d').clearRect(0, 0, c.width, c.height)
  }

  const start = () => {
    game.current = null
    clearCanvas()
    setRunKey((k) => k + 1)
    setStatus('running')
  }

  const endGame = () => {
    const g = game.current
    if (g) g.endReason = 'ended'
    setStatus('over')
  }

  return (
    <div className="tg">
      <div className="tg-canvas-wrap">
        <canvas ref={canvasRef} className="tg-canvas" aria-label={label} />
        {status !== 'running' && (
          <div className="tg-overlay">
            {status === 'over' && <p className="tg-over">{overText}</p>}
            {status === 'over' && overExtra}
            <button
              type="button"
              onClick={() => (status === 'paused' ? setStatus('running') : start())}
            >
              {status === 'idle' ? 'Start' : status === 'paused' ? 'Resume' : 'Play again'}
            </button>
          </div>
        )}
      </div>
      {status === 'running' && (
        <div className="tg-actions">
          <button type="button" onClick={start}>Restart game</button>
          <button type="button" onClick={endGame}>End game</button>
        </div>
      )}
    </div>
  )
}
