import AiNote from '../components/AiNote.jsx'
import AssistMode from '../interactives/AssistMode.jsx'

// DRAFT: written with AI assistance. Revise in your own words, or list it in the AI footnotes.
export default function ExplicitSettings() {
  return (
    <>
      <p>
        The second approach hands the decision to the player. In the menu-based version studied by
        Smeddinck et al. (2016), "players select one option from multiple levels of a single
        difficulty parameter" through a standard menu interface (p. 5597). <i>Celeste</i>'s Assist
        Mode takes this idea further. It "allows players to modify the game's rules to reduce its
        difficulty," with options to slow the game down, become invincible, get infinite stamina,
        or skip chapters entirely (Game Developer Staff, 2018). The game still "recommends that
        players avoid implementing assist mode during their first playthrough," because its
        difficulty is "essential to the experience" (Game Developer Staff, 2018). This approach
        gives the player full control, but it raises a question the hidden approach avoids: if the
        player can lower the challenge at any time, does clearing it still feel earned?
      </p>

      <AssistMode />

      <AiNote>
        Using my outline, write one paragraph on explicit, player-controlled adjustment (Smeddinck et al., 2016, p. 5597; Game Developer Staff, 2018) and build an ‘Assist Mode’ game demo modeled on Celeste’s assist options.
      </AiNote>
    </>
  )
}
