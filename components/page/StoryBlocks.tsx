import { Fragment, type ReactNode } from 'react'

import { Button } from '@/components/ui/Button'
import { SmartLink } from '@/components/ui/SmartLink'

/** `[label](/href)` inside a line becomes a link; everything else is text. */
export function inline(text: string): ReactNode {
  const parts = text.split(/(\[[^\]]+\]\([^)\s]+\))/g)
  return parts.map((part, i) => {
    const match = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part)
    if (!match?.[1] || !match[2]) return <Fragment key={i}>{part}</Fragment>
    return (
      <SmartLink key={i} href={match[2]} className="story-link">
        {match[1]}
      </SmartLink>
    )
  })
}

/**
 * Long-form text from the admin or content files. Each block is one of:
 * - `## Heading` → a subheading
 * - lines starting with `- ` → a bulleted list (an optional lead-in line
 *   above the bullets stays a paragraph)
 * - lines starting with `=> [label](/href)` → a row of buttons (the first stands out)
 * - anything else → a paragraph
 * `[label](/href)` anywhere becomes a link.
 */
export function StoryBlocks({ blocks }: { blocks: string[] }) {
  return blocks.map((block, i) => {
    const lines = block
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
    const [first] = lines
    if (lines.length === 1 && first?.startsWith('## ')) {
      return <h2 key={i}>{inline(first.slice(3))}</h2>
    }
    if (first?.startsWith('=> ') && lines.every((line) => line.startsWith('=> '))) {
      const buttons = lines.flatMap((line) => {
        const match = /^=> \[([^\]]+)\]\(([^)\s]+)\)$/.exec(line)
        return match?.[1] && match[2] ? [{ label: match[1], href: match[2] }] : []
      })
      return (
        <p key={i} className="story-actions">
          {buttons.map((button, j) => (
            <Button key={j} href={button.href} variant={j === 0 ? 'primary' : 'light'}>
              {button.label}
            </Button>
          ))}
        </p>
      )
    }
    const bullets = lines.filter((line) => line.startsWith('- ')).map((line) => line.slice(2))
    const text = lines.filter((line) => !line.startsWith('- ')).join(' ')
    if (bullets.length === 0) return <p key={i}>{inline(text)}</p>
    return (
      <Fragment key={i}>
        {text && <p>{inline(text)}</p>}
        <ul className="story-list">
          {bullets.map((item, j) => (
            <li key={j}>{inline(item)}</li>
          ))}
        </ul>
      </Fragment>
    )
  })
}
