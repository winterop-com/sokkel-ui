'use client'

import { Phone } from 'lucide-react'

import { cn } from '../lib/cn'
import { FINGER_TALL } from '../lib/finger'
import { useWords } from '../lib/words'
import { Link } from './Link'
import { PHONE_NUMBER_PART, telHref } from './PhoneNumber.shared'

export { PHONE_NUMBER_MESSAGES, PHONE_NUMBER_PART, PHONE_NUMBER_WORDS, telHref } from './PhoneNumber.shared'

/** The words a phone number says. */
export interface PhoneNumberWords {
    /** The link's name for a screen reader: "Call +47 22 33 44 55". */
    call: (phone: string) => string
}

export interface PhoneNumberProps {
    /** The number as it is written for a reader, such as `+47 22 33 44 55`; it is drawn as given. */
    value: string
    /** Where a press goes; the number's `tel:` address by default, its separators taken out. */
    href?: string
    /** Drawn as text without the link, such as for a number that cannot be called from here. */
    plain?: boolean
    words?: Partial<PhoneNumberWords>
    className?: string
}

/**
 * A phone number as a value: written as given, in tabular figures and never broken across lines,
 * after a phone glyph, and a `tel:` link that calls it on a phone, named "Call" and the number for
 * a screen reader. On a phone its hit area is a finger tall, the line keeping its height. It is the value of a `DescriptionList`'s
 * fact, a table's cell or a card's line; `plain` draws it without the link.
 */
export function PhoneNumber({ value, href, plain = false, words: said, className }: PhoneNumberProps) {
    const words = useWords(PHONE_NUMBER_PART, said)
    const face = (
        <>
            <Phone className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
            <span className="tabular-nums">{value}</span>
        </>
    )
    if (plain) return <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap', className)}>{face}</span>
    return (
        <Link
            href={href ?? telHref(value)}
            aria-label={words.call(value)}
            className={cn(
                'inline-flex items-center gap-1.5 rounded-mini whitespace-nowrap text-foreground underline decoration-muted-foreground decoration-dotted underline-offset-2 outline-none hover:text-primary-ink hover:decoration-current hover:decoration-solid focus-visible:outline-focus focus-visible:outline-ring focus-visible:outline-solid',
                FINGER_TALL,
                className,
            )}
        >
            {face}
        </Link>
    )
}
