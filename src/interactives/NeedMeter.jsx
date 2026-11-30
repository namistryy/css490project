import { useState } from 'react'
import Interactive from '../components/Interactive.jsx'

/*
  "Need-satisfaction meter": switch the design features Ryan et al. (2006, p. 349)
  name and watch perceived autonomy and competence rise or fall. The weights are
  illustrative, not measured values from the study.
*/

const FEATURES = [
  {
    need: 'autonomy',
    key: 'tasks',
    name: 'Tasks and goals',
    options: [
      { value: 'choose', label: 'Player chooses', score: 22 },
      { value: 'assign', label: 'Game assigns', score: 0 },
    ],
  },
  {
    need: 'autonomy',
    key: 'movement',
    name: 'Movement and strategy',
    options: [
      { value: 'flexible', label: 'Flexible', score: 22 },
      { value: 'fixed', label: 'One set path', score: 0 },
    ],
  },
  {
    need: 'autonomy',
    key: 'rewards',
    name: 'Rewards',
    options: [
      { value: 'feedback', label: 'Give feedback', score: 23 },
      { value: 'control', label: 'Control behavior', score: 0 },
    ],
  },
  {
    need: 'autonomy',
    key: 'instructions',
    name: 'Instructions',
    options: [
      { value: 'suggest', label: 'Suggestions', score: 23 },
      { value: 'command', label: 'Commands', score: 0 },
    ],
  },
  {
    need: 'competence',
    key: 'controls',
    name: 'Controls',
    options: [
      { value: 'intuitive', label: 'Intuitive', score: 28 },
      { value: 'clunky', label: 'Hard to master', score: 0 },
    ],
  },
  {
    need: 'competence',
    key: 'challenge',
    name: 'Challenge',
    dda: true,
    options: [
      { value: 'easy', label: 'Too easy', score: 12 },
      { value: 'matched', label: 'Matched to skill', score: 34 },
      { value: 'hard', label: 'Too hard', score: 4 },
    ],
  },
  {
    need: 'competence',
    key: 'feedback',
    name: 'Positive feedback',
    options: [
      { value: 'often', label: 'Often', score: 28 },
      { value: 'rarely', label: 'Rarely', score: 0 },
    ],
  },
]

const BASE = 10

const NEEDS = [
  {
    key: 'autonomy',
    name: 'Autonomy',
    meaning: 'A sense of choice and volition',
    flow: 'Sense of potential and control',
  },
  {
    key: 'competence',
    name: 'Competence',
    meaning: 'Feeling challenged and effective',
    flow: 'Match of challenges and skills',
  },
]

const START = { tasks: 'assign', movement: 'fixed', rewards: 'control', instructions: 'command', controls: 'clunky', challenge: 'hard', feedback: 'rarely' }
const BEST = { tasks: 'choose', movement: 'flexible', rewards: 'feedback', instructions: 'suggest', controls: 'intuitive', challenge: 'matched', feedback: 'often' }

function level(v) {
  if (v >= 70) return { word: 'High', tone: 'is-high' }
  if (v >= 40) return { word: 'Moderate', tone: 'is-mid' }
  return { word: 'Low', tone: 'is-low' }
}

export default function NeedMeter() {
  const [choice, setChoice] = useState(START)

  const score = (need) =>
    FEATURES.filter((f) => f.need === need).reduce(
      (sum, f) => sum + f.options.find((o) => o.value === choice[f.key]).score,
      BASE,
    )

  const set = (key, value) => setChoice((prev) => ({ ...prev, [key]: value }))

  return (
    <Interactive
      title="Need-satisfaction meter"
      caption="This game starts out controlling and frustrating. Change its design features one at a time and watch how each one moves the player's sense of autonomy or competence."
      note="Illustration of the concept"
      sources="Design features from Ryan et al. (2006, p. 349). Mapping to flow from Smeddinck et al. (2016, p. 5597). Bar levels are illustrative, not measured results."
    >
      <div className="nm">
        <div className="nm-features">
          {NEEDS.map((need) => (
            <fieldset key={need.key} className="nm-group">
              <legend>Supports {need.name.toLowerCase()}</legend>
              {FEATURES.filter((f) => f.need === need.key).map((f) => (
                <div key={f.key} className="nm-row">
                  <span className="nm-name">
                    {f.name}
                    {f.dda && <span className="btf-badge">What DDA adjusts</span>}
                  </span>
                  <div className="nm-options" role="group" aria-label={f.name}>
                    {f.options.map((o) => (
                      <button
                        key={o.value}
                        type="button"
                        aria-pressed={choice[f.key] === o.value}
                        onClick={() => set(f.key, o.value)}
                      >
                        {o.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </fieldset>
          ))}
        </div>

        <div className="nm-meters" aria-live="polite">
          {NEEDS.map((need) => {
            const v = score(need.key)
            const { word, tone } = level(v)
            return (
              <div key={need.key} className={`nm-meter ${tone}`}>
                <div className="nm-meter-head">
                  <strong>{need.name}</strong>
                  <span className="nm-level">{word}</span>
                </div>
                <div className="nm-bar" role="img" aria-label={`${need.name}: ${word}`}>
                  <span style={{ width: `${v}%` }} />
                </div>
                <p className="nm-meaning">{need.meaning}</p>
                <p className="nm-flow">
                  Flow condition it supports: <span>{need.flow}</span>
                </p>
              </div>
            )
          })}
          <div className="nm-buttons">
            <button type="button" onClick={() => setChoice(BEST)}>
              Support both needs
            </button>
            <button type="button" onClick={() => setChoice(START)}>
              Reset
            </button>
          </div>
        </div>
      </div>
    </Interactive>
  )
}
