import type React from "react"

import "./styles.css"

interface HighlightedTextProps extends React.ComponentPropsWithRef<"span"> {
  text: string
  highlight: string
}

/** A search term is typed by a person, not written as a pattern: "1.0" and "(" must stay literal. */
const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

const HighlightedText: React.FC<HighlightedTextProps> = ({ text, highlight, ...rest }) => {
  const term = highlight.trim()
  if (!term) {
    return <span {...rest}>{text}</span>
  }

  const parts = text.split(new RegExp(`(${escapeRegExp(term)})`, "gi"))
  const lower = term.toLowerCase()

  return (
    <span {...rest}>
      {parts.map((part, index) =>
        part.toLowerCase() === lower ? (
          // the same word can appear twice, so the index is what keeps the pieces apart
          // biome-ignore lint/suspicious/noArrayIndexKey: split() output is positional
          <mark key={index} className="highlighted-text-mark">
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </span>
  )
}

export default HighlightedText
