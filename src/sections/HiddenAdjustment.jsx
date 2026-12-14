import AiNote from '../components/AiNote.jsx'
import HamletWatching from '../interactives/HamletWatching.jsx'

// DRAFT: written with AI assistance. Revise in your own words, or list it in the AI footnotes.
export default function HiddenAdjustment() {
  return (
    <>
      <p>
        In the first approach, the game changes its own difficulty and never tells the player.
        Hunicke and Chapman's (2004) Hamlet system watches the player's performance and tries "to
        predict when the player is 'flailing'" (p. 2) so that it can step in. How often it steps in
        depends on its policy. A comfort zone policy acts "much like a benevolent babysitter, it
        intervenes frequently, but leaves room for mistakes," while a discomfort zone policy "is
        much more like an aggressive drill sergeant or boxing coach" (Hunicke &amp; Chapman, 2004,
        p. 5). Changes can also be reactive, adjusting what is already in play, or proactive,
        adjusting what has not appeared yet. Hunicke and Chapman (2004) warn that "reactive changes
        run the risk of disrupting the player's sense of disbelief," while proactive changes,
        "because they happen 'in the wings', are less likely to interrupt the player's suspension
        of disbelief" (p. 4). Either way, the player makes no decisions. As Smeddinck et al. (2016)
        put it, "control over difficulty is executed by the system" (p. 5597).
      </p>

      <HamletWatching />

      <AiNote>
        Using my outline, write one paragraph on hidden, system-driven adjustment (Hunicke &amp; Chapman, 2004, pp. 2–5) and build a ‘Hamlet is watching’ game demo with comfort and discomfort zone policies and reactive or proactive adjustment, revealing every hidden change after the round.
      </AiNote>
    </>
  )
}
