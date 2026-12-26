'use client'

import { Phone } from 'lucide-react'

import { cn } from '../lib/cn'
import { FINGER_TALL } from '../lib/finger'
import { useWords } from '../lib/words'
import { Link } from './Link'
import { PHONE_NUMBER_PART, telHref } from './PhoneNumber.shared'

export { PHONE_NUMBER_MESSAGES, PHONE_NUMBER_PART, PHONE_NUMBER_WORDS, telHref } from './PhoneNumber.shared'

/** The words of a phone number. */
export interface PhoneNumberWords {
    /** The link's name for a screen reader: "Call +47 22 33 44 55". */
    call: (phone: string) => string
}

export interface PhoneNumberProps {
    /** The number in the form that people read, such as `+47 22 33 44 55`. It shows as given. */
    value: string
    /** The address of a press. The default is the number's `tel:` address, without its separators. */
    href?: string
    /** Shows text without the link, such as for a number that a person cannot call from here. */
    plain?: boolean
    words?: Partial<PhoneNumberWords>
    className?: string
}

/**
 * A phone number as a value, with a `tel:` link that calls the number on a phone. It shows as
 * given, in tabular figures, never breaks across lines, and has a phone icon before it. For a
 * screen reader, its name is "Call" and the number. On a phone, its hit area has the height of a
 * touch target, and the line keeps its height.
 *
 * Use it as the value of a fact in a `DescriptionList`, a table's cell or a card's line. `plain`
 * shows it without the link.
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
