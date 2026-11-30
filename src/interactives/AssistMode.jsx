import { useMemo, useRef, useState } from 'react'
import Interactive from '../components/Interactive.jsx'
import TargetGame from './engine/TargetGame.jsx'

/*
  "Assist Mode": explicit, player-controlled difficulty, modeled on the kinds
  of options Celeste's Assist Mode offers (game speed, invincibility, skipping
  chapters). Opening the panel pauses the game, like a settings menu.
  Chapters and numbers are illustrative.
*/

const CHAPTERS = [3, 4.5, 6, 7.5, 9] // difficulty of each chapter
const PER_CHAPTER = 5 // hits to clear a chapter

const params = (d) => ({
  speed: Math.round(70 + d * 38),
  radius: Math.round(34 - d * 1.8),
  lifetime: 3.6 - d * 0.2,
})

export default function AssistMode() {
  const [snap, setSnap] = useState({ status: 'idle' })
  const [open, setOpen] = useState(false)
  const [seenWarning, setSeenWarning] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [invincible, setInvincible] = useState(false)
  const assist = useRef({ speed: 1, invincible: false })
  const api = useRef(null)

  assist.current = { speed, invincible }

  const hooks = useMemo(
    () => ({
      init(g) {
        g.chapter = 0
        g.progress = 0
        g.deaths = 0
        g.assisted = false
        g.results = []
        g.banner = 1.5
      },
      params: (g) => params(CHAPTERS[g.chapter]),
      timeScale: () => assist.current.speed,
      invincible: () => assist.current.invincible,
      tick(g, dt) {
        if (assist.current.speed < 1 || assist.current.invincible) g.assisted = true
        if (g.banner > 0) g.banner -= dt
      },
      onResult(g, kind) {
        if (kind !== 'hit') return
        g.progress++
        if (g.progress >= PER_CHAPTER) nextChapter(g, g.assisted ? 'assisted' : 'cleared')
      },
      onOutOfLives(g) {
        // Like a checkpoint: restart the chapter instead of ending the game.
        g.deaths++
        g.lives = 3
        g.progress = 0
        g.banner = 1.2
        g.restarted = true
      },
      isDone: (g) => g.chapter >= CHAPTERS.length,
      draw(ctx, g, c, w) {
        if (g.banner > 0 && g.chapter < CHAPTERS.length) {
          ctx.globalAlpha = Math.min(1, g.banner)
          ctx.fillStyle = c.white
          ctx.font = '600 16px Poppins, sans-serif'
          ctx.textAlign = 'center'
          ctx.fillText(g.restarted ? `Chapter ${g.chapter + 1} · try again` : `Chapter ${g.chapter + 1}`, w / 2, 28)
          ctx.globalAlpha = 1
        }
      },
      snapshot: (g) => ({ chapter: g.chapter, progress: g.progress, deaths: g.deaths, results: [...g.results] }),
    }),
    [],
  )

  const skip = () => {
    const g = api.current?.game()
    if (!g || g.chapter >= CHAPTERS.length) return
    nextChapter(g, 'skipped')
    api.current.notify()
    if (g.chapter >= CHAPTERS.length) g.target = null
  }

  const openPanel = () => {
    setOpen(true)
    setSeenWarning(true)
  }

  const running = snap.status === 'running'
  const over = snap.status === 'over'
  const results = snap.results ?? []
  const chapter = Math.min((snap.chapter ?? 0) + 1, CHAPTERS.length)

  return (
    <Interactive
      title="Assist Mode"
      caption="Clear five chapters by hitting five targets in each. Each chapter is harder than the last, and losing all three lives restarts the chapter. If it gets too hard, open Assist Mode and change the rules yourself."
      note="Illustration of the concept"
      sources="Assist options modeled on Celeste as described by Game Developer Staff (2018). Menu-based choice as defined by Smeddinck et al. (2016, p. 5597). Chapters and numbers are illustrative."
    >
      <div className="dda">
        <div className="dda-hud" aria-live="polite">
          <span>
            Chapter {chapter} of {CHAPTERS.length} · {snap.progress ?? 0}/{PER_CHAPTER}
          </span>
          <span>Lives {'●'.repeat(Math.max(0, snap.lives ?? 3))}{'○'.repeat(Math.max(0, 3 - (snap.lives ?? 3)))}</span>
          <span>Deaths {snap.deaths ?? 0}</span>
        </div>

        <div className="assist-wrap">
          <TargetGame
            hooks={hooks}
            lives={3}
            paused={open}
            apiRef={api}
            onChange={setSnap}
            overText={snap.endReason === 'done' ? 'All chapters complete' : 'Game ended'}
            overExtra={
              results.length > 0 && (
                <ul className="assist-results">
                  {results.map((r, i) => (
                    <li key={i} className={`is-${r}`}>
                      Chapter {i + 1}: {r === 'cleared' ? 'Cleared' : r === 'assisted' ? 'Cleared with Assist Mode' : 'Skipped'}
                    </li>
                  ))}
                </ul>
              )
            }
          />

          {open && (
            <div className="assist-panel" role="dialog" aria-label="Assist Mode">
              <h5>Assist Mode</h5>
              <p className="assist-warning">
                Celeste recommends playing without Assist Mode on your first playthrough, because the
                challenge is meant to be part of the experience. The game is paused.
              </p>
              <label className="assist-row" htmlFor="assist-speed">
                <span>
                  Game speed <output>{Math.round(speed * 100)}%</output>
                </span>
                <input
                  id="assist-speed"
                  type="range"
                  min="0.5"
                  max="1"
                  step="0.1"
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                />
              </label>
              <div className="assist-row">
                <span>Invincibility</span>
                <button type="button" aria-pressed={invincible} onClick={() => setInvincible((v) => !v)}>
                  {invincible ? 'On' : 'Off'}
                </button>
              </div>
              <div className="assist-row">
                <span>Skip this chapter</span>
                <button type="button" onClick={skip} disabled={!running}>
                  Skip
                </button>
              </div>
              <button type="button" className="assist-close" onClick={() => setOpen(false)}>
                Back to game
              </button>
            </div>
          )}
        </div>

        <div className="dda-row">
          <button type="button" onClick={openPanel} disabled={open}>
            Open Assist Mode
          </button>
          {(speed < 1 || invincible) && (
            <span className="dda-hint">
              Active: {[speed < 1 && `${Math.round(speed * 100)}% speed`, invincible && 'invincibility'].filter(Boolean).join(', ')}
            </span>
          )}
          {!seenWarning && <span className="dda-hint">Try it without assists first.</span>}
        </div>

        {over && results.length > 0 && (
          <p className="dda-note">
            Look at your results. Does a chapter cleared with Assist Mode feel as earned as one
            cleared without it?
          </p>
        )}
      </div>
    </Interactive>
  )
}

function nextChapter(g, result) {
  g.results.push(result)
  g.chapter++
  g.progress = 0
  g.lives = 3
  g.assisted = false
  g.restarted = false
  g.banner = 1.5
}
