'use client'

import { ArrowUpRight } from 'lucide-react'
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, MouseEvent, ReactNode } from 'react'

import { cn } from '../lib/cn'
import { Link } from './Link'
import { useWords } from '../lib/words'
import { TEXT_LINK_PART } from './TextLink.shared'

export { TEXT_LINK_PART, TEXT_LINK_WORDS } from './TextLink.shared'

/**
 * The look of a link in its surroundings.
 *
 * - `default`: the primary color, with an underline on hover.
 * - `inline`: the color of the text, always with an underline, for a link inside a paragraph.
 * - `data`: the color of the text with a dotted underline, for a link that is a value in a table or
 *   a list.
 * - `aside`: the muted color, for a link to more information beside the main content.
 * - `quiet`: the color of the text around it, with no underline until hover. Use it for the title
 *   of a row or a heading that opens the thing it names. Also use it for a link on a different
 *   background, such as the source of a log on that of the terminal.
 */
export type TextLinkVariant = 'default' | 'inline' | 'data' | 'aside' | 'quiet'

/** The words of a text link. */
export interface TextLinkWords {
    /** The text that a screen reader reads after the text of an external link. */
    newTab: string
}

const VARIANT: Record<TextLinkVariant, string> = {
    default: 'text-primary-ink hover:underline',
    inline: 'text-foreground underline decoration-muted-foreground hover:decoration-foreground',
    data: 'text-foreground underline decoration-muted-foreground decoration-dotted hover:text-primary-ink hover:decoration-current hover:decoration-solid',
    aside: 'text-muted-foreground hover:text-foreground hover:underline',
    quiet: 'hover:underline',
}

/** U+2060, which holds the external mark to the word before it where the words are not plain text. */
const WORD_JOINER = '\u2060'

/**
 * The words with the external mark held to the last of them, so a narrow line breaks before that
 * word rather than leaving the mark alone on the next line.
 */
function withMark(children: ReactNode, mark: ReactNode): ReactNode {
    if (typeof children === 'string' || typeof children === 'number') {
        const text = String(children)
        // Where the last word starts: after the space before it, or 0 when no space comes before it.
        const cut = text.search(/\s\S+\s*$/) + 1
        return (
            <>
                {text.slice(0, cut)}
                <span className="whitespace-nowrap">
                    {text.slice(cut)}
                    {mark}
                </span>
            </>
        )
    }
    return (
        <>
            {children}
            <span className="whitespace-nowrap">
                {WORD_JOINER}
                {mark}
            </span>
        </>
    )
}

interface TextLinkCommon {
    children: ReactNode
    variant?: TextLinkVariant
    /** Shows the link in the code face, as for an id or a code. */
    code?: boolean
    className?: string
}

/** A link to an address, through the app's `LinkProvider`. */
export interface TextLinkAnchorProps
    extends TextLinkCommon, Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'children' | 'className'> {
    href: string
    /** Opens the address safely in a new tab, with a mark at the end and words that tell this. */
    external?: boolean
    words?: Partial<TextLinkWords>
    onPress?: never
}

/** A button with the look of a link, for one that opens something on the same page: a panel, or the detail of a row. */
export interface TextLinkButtonProps
    extends TextLinkCommon, Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'children' | 'className' | 'type'> {
    onPress: (event: MouseEvent<HTMLButtonElement>) => void
    href?: never
    external?: never
    words?: never
}

export type TextLinkProps = TextLinkAnchorProps | TextLinkButtonProps

const BASE =
    'rounded-mini underline-offset-2 outline-none focus-visible:outline-focus focus-visible:outline-solid focus-visible:outline-ring'

/**
 * A link inside a text or a value, such as the name of a job in a sentence, or a host in a table.
 * `variant` sets its look in its surroundings (`TextLinkVariant`), and `code` shows it in the code
 * face for an id.
 *
 * With `href`, it is a link through the app's `LinkProvider`. `external` opens it in a new tab as a
 * plain anchor. The mark at its end stays with the last word, and a screen reader reads extra
 * words. With `onPress`, it is a button with the same look, for a link that opens something on the
 * same page. Its attributes, such as `aria-expanded`, go to the button.
 */
export function TextLink(props: TextLinkProps) {
    if (props.onPress !== undefined) {
        const { children, variant = 'default', code = false, className, onPress, ...rest } = props
        return (
            <button
                type="button"
                {...rest}
                onClick={onPress}
                className={cn(BASE, 'inline cursor-pointer text-start', VARIANT[variant], code && 'font-mono', className)}
            >
                {children}
            </button>
        )
    }
    const { children, variant = 'default', code = false, className, href, external = false, words: given, ...rest } = props
    const words = useWords(TEXT_LINK_PART, given)
    return (
        <Link
            {...rest}
            href={href}
            target={external ? '_blank' : rest.target}
            rel={external ? 'noopener noreferrer' : rest.rel}
            className={cn(BASE, VARIANT[variant], code && 'font-mono', className)}
        >
            {external ? (
                <>
                    {withMark(
                        children,
                        <ArrowUpRight data-slot="external-mark" className="ms-0.5 inline size-3 align-baseline" aria-hidden />,
                    )}
                    <span className="sr-only"> ({words.newTab})</span>
                </>
            ) : (
                children
            )}
        </Link>
    )
}
