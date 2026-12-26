'use client'

import { Paperclip } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { useLocale, useWords } from '../lib/words'
import { cn } from '../lib/cn'
import { PersonAvatar } from './PersonAvatar'
import { LETTER_PART } from './Letter.shared'

export { LETTER_MESSAGES, LETTER_PART, LETTER_WORDS } from './Letter.shared'

/** The sender of a letter: a name, an email address and a picture. */
export interface LetterSender {
    name: string
    address?: string
    image?: string
}

/** The words of a letter. `to` writes the recipients as one line, from their names listed in the locale ("me, linus, margaret"). */
export interface LetterWords {
    attached: string
    to: (names: string) => string
}

export interface LetterProps {
    from: LetterSender
    /** The recipients' names, under the sender while the letter is open. */
    to?: readonly string[]
    /** The time when it was sent, at the end of the head. */
    time: ReactNode
    /** Whether the letter has files. A paperclip before the time shows it. */
    attached?: boolean
    /** The line under the sender while the letter is folded: its first words. */
    snippet?: ReactNode
    open?: boolean
    onOpenChange?: (open: boolean) => void
    defaultOpen?: boolean
    /** Whether a press on the head folds the letter. `false` keeps it open, and the head is not a button. */
    foldable?: boolean
    /** The letter's body, its files and its replies, which show while it is open. */
    children?: ReactNode
    className?: string
    words?: Partial<LetterWords>
}

/**
 * One letter in a thread of mail. Its head has the sender's picture and name, and the address while
 * the letter is open. The time is at the end, with a paperclip before it when the letter has files.
 * Under the name are the recipients while the letter is open, or its first words while it is
 * folded. The body is under the head. It aligns with the name on screens wider than a phone.
 *
 * The head is a button that folds and unfolds the letter, so that a thread can fold the letters
 * that are already read. Without `open`, the letter keeps its own state and starts at
 * `defaultOpen`. With `open` and `onOpenChange`, the app controls it. `foldable={false}` keeps the
 * letter open, such as the latest letter in a thread, and its head is not a button.
 */
export function Letter({
    from,
    to,
    time,
    attached = false,
    snippet,
    open: held,
    onOpenChange,
    defaultOpen = false,
    foldable = true,
    children,
    className,
    words: given,
}: LetterProps) {
    const words = useWords(LETTER_PART, given)
    const locale = useLocale()
    const [own, setOwn] = useState(defaultOpen)
    const open = !foldable || (held ?? own)
    const head = (
        <span className="flex min-w-0 items-start gap-3">
            <PersonAvatar name={from.name} image={from.image} size="md" />
            <span className="flex min-w-0 flex-1 flex-col">
                <span className="flex min-w-0 items-baseline gap-2">
                    <span className="truncate text-sm font-medium">{from.name}</span>
                    {open && from.address !== undefined && (
                        <span className="truncate text-xs text-muted-foreground max-sm:hidden">{from.address}</span>
                    )}
                    <span className="ml-auto flex shrink-0 items-center gap-1 text-xs text-muted-foreground tabular-nums">
                        {attached && <Paperclip className="size-3.5" role="img" aria-label={words.attached} />}
                        {time}
                    </span>
                </span>
                {open
                    ? to !== undefined &&
                      to.length > 0 && (
                          <span className="truncate text-sm text-muted-foreground">
                              {words.to(new Intl.ListFormat(locale, { type: 'unit', style: 'short' }).format(to))}
                          </span>
                      )
                    : snippet !== undefined && <span className="truncate text-sm text-muted-foreground">{snippet}</span>}
            </span>
        </span>
    )
    return (
        <article className={cn('border-b border-border px-4 py-3 md:px-6', open && 'pb-5', className)}>
            {foldable ? (
                <button
                    type="button"
                    aria-expanded={open}
                    className="block w-full min-w-0 rounded-control text-left outline-none focus-visible:ring-focus focus-visible:ring-ring"
                    onClick={() => {
                        setOwn(!open)
                        onOpenChange?.(!open)
                    }}
                >
                    {head}
                </button>
            ) : (
                head
            )}
            {open && children !== undefined && <div className="mt-3 flex min-w-0 flex-col gap-4 sm:pl-11">{children}</div>}
        </article>
    )
}
