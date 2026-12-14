import AiNote from '../components/AiNote.jsx'
import EatToChoose from '../interactives/EatToChoose.jsx'

// DRAFT: written with AI assistance. Revise in your own words, or list it in the AI footnotes.
export default function EmbeddedChoice() {
  return (
    <>
      <p>
        The third approach keeps the player in charge without sending them to a menu. Chen (2007)
        argues that "the best way for game designers to avoid these counterproductive situations is
        to embed the player's choices into the core activities of the interactive experience" (p.
        33), so that "the Flow is never interrupted" (p. 34). In this embedded approach, "players
        make explicit difficulty choices by interacting with the game world" (Smeddinck et al.,
        2016, p. 5597), as in Chen's game <i>fl0w</i>, which was "specifically designed to implement
        embedded difficulty choices" (Smeddinck et al., 2016, p. 5597). Venturelli (2016) makes a
        similar case against difficulty menus, which ask players "to make a crucial decision that
        will impact their entire experience" before they know the game. He argues instead that
        "players should be making these choices continuously throughout the game," for example
        through optional challenges that let them take on harder content "when they feel ready"
        (Venturelli, 2016).
      </p>

      <EatToChoose />

      <AiNote>
        Using my outline, write one paragraph on embedded, player-driven choice (Chen, 2007, pp. 33–34; Smeddinck et al., 2016; Venturelli, 2016) and build an ‘Eat to choose’ game demo where eating orbs makes the game easier or harder.
      </AiNote>
    </>
  )
}
