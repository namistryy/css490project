// Footnote disclosing the AI prompt used to draft the content above it.
export default function AiNote({ children }) {
  return (
    <p className="ai-note">
      <span className="ai-note-label">AI use:</span> “{children}”
    </p>
  )
}
