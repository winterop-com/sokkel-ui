'use client'

import { ChevronDown } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'

import { cn } from '../lib/cn'
import { Chip, type ChipTone } from './Chip'
import { useTableCell } from './table-cell'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'
import { useLocale, useWords } from '../lib/words'
import { TAG_CHIPS_PART, fitCount } from './TagChips.shared'

export { TAG_CHIPS_MESSAGES, TAG_CHIPS_PART, TAG_CHIPS_WORDS, fitCount } from './TagChips.shared'

export interface TagChipsWords {
    /** The chip for the tags that do not show. It gets their number. */
    more: (count: number) => string
    /** The name and tooltip of a tag where a press does more than its words tell ("Filter by harbor"). */
    select?: (tag: string) => string
    /**
     * The name of the chip for the tags that do not show. It gets their number and a list of their
     * names in the locale, so that the name tells which tags they are.
     */
    rest: (count: number, tags: string) => string
}

const RING =
    'rounded-chip outline-none focus-visible:outline-focus focus-visible:outline-offset-1 focus-visible:outline-ring focus-visible:outline-solid'

/** The gap between chips, in pixels; `gap-1` below. */
const GAP = 4

export interface TagChipsProps {
    tags: readonly string[]
    max?: number
    /** `secondary` puts each tag on a light tint, and `outline` gives it a thin edge. */
    variant?: 'secondary' | 'outline'
    /** Shows the tags in the code face, as `mono` of a chip. The default is true. */
    mono?: boolean
    /**
     * Makes each tag a button that opens the tag or filters by it. The +N chip becomes a menu of the
     * other tags, which do the same on a press. The press events stop there, so that a row around
     * the tags does not get them.
     */
    onSelect?: (tag: string, index: number) => void
    /**
     * Makes each tag a link to the address that this returns, through the app's `LinkProvider`. The
     * +N chip becomes a menu with the other tags as links, so that a modified or middle click opens
     * one in a new tab. A tag without an address uses `onSelect`.
     *
     * As for `href` of `Chip`, a press stops at the link. Thus an app that routes from a click
     * listener on the document must route these links through a `LinkProvider`.
     */
    href?: (tag: string, index: number) => string | undefined
    className?: string
    words?: Partial<TagChipsWords>
}

/**
 * A row of tags as chips. It shows as many as fit its space, and a +N chip for the others. The name
 * of the +N chip lists its tags, and they show on hover and focus.
 *
 * The row takes the remaining width of the row that contains it, so it can be beside a title or a
 * name. It measures its chips again when that width changes. In a cell of a `DataTable`, it fits the
 * space of its column. On a card, it wraps onto more lines and shows every tag. `max` limits the
 * number of shown tags, also when more would fit.
 *
 * With `onSelect`, each tag is a button, and the +N chip opens a menu with the others. They are
 * chips there too, and the user can press them in the same way. With `href`, each one is a link
 * instead.
 */
export function TagChips({ tags, max, variant = 'secondary', mono = true, onSelect, href, className, words: given }: TagChipsProps) {
    const words = useWords(TAG_CHIPS_PART, given)
    const locale = useLocale()
    const tone: ChipTone = variant === 'outline' ? 'outline' : 'neutral'
    const cell = useTableCell()
    const stacked = cell.stacked
    const column = stacked ? 0 : cell.columnWidth
    const box = useRef<HTMLDivElement>(null)
    const ruler = useRef<HTMLDivElement>(null)
    const cap = Math.min(max ?? tags.length, tags.length)
    const [shown, setShown] = useState(cap)

    useLayoutEffect(() => {
        if (stacked) {
            setShown(cap)
            return
        }
        const node = box.current
        const measure = ruler.current
        if (node === null || measure === null) return
        const fit = () => {
            const chips = [...measure.children] as HTMLElement[]
            const more = chips.pop()?.offsetWidth ?? 0
            const count = fitCount(
                chips.map((chip) => chip.offsetWidth),
                column > 0 ? column : node.clientWidth,
                GAP,
                more,
            )
            setShown(Math.min(count, cap))
        }
        fit()
        if (typeof ResizeObserver === 'undefined') return
        const observer = new ResizeObserver(fit)
        observer.observe(node)
        return () => observer.disconnect()
    }, [tags, cap, stacked, column])

    const pressable = onSelect !== undefined || href !== undefined
    const rest = tags.slice(shown)
    const restName = words.rest(rest.length, new Intl.ListFormat(locale, { type: 'unit', style: 'short' }).format(rest))
    return (
        <div
            ref={box}
            data-slot="tag-chips"
            className={cn('relative flex min-w-0 flex-1 items-center gap-1', stacked ? 'flex-wrap' : 'overflow-hidden', className)}
        >
            {/* Only where the row clips it: on a wrapping card it would widen whatever scrolls around it. */}
            {!stacked && (
                <div ref={ruler} aria-hidden className="invisible absolute top-0 left-0 flex gap-1">
                    {tags.map((tag, index) => (
                        <Chip key={index} mono={mono} tone={tone}>
                            {tag}
                        </Chip>
                    ))}
                    <Chip mono={mono} tone="outline">
                        {words.more(tags.length)}
                        {/* The menu chip's chevron, after the words' gap. */}
                        {pressable && <ChevronDown className="ms-1 inline" />}
                    </Chip>
                </div>
            )}
            {tags.slice(0, shown).map((tag, index) => {
                const address = href?.(tag, index)
                return (
                    <Chip
                        key={index}
                        mono={mono}
                        tone={tone}
                        href={address}
                        onSelect={onSelect === undefined ? undefined : () => onSelect(tag, index)}
                        selectLabel={address === undefined && onSelect === undefined ? undefined : words.select?.(tag)}
                        className="shrink"
                    >
                        {tag}
                    </Chip>
                )
            })}
            {rest.length > 0 &&
                (!pressable ? (
                    <Tooltip>
                        <TooltipTrigger render={<span tabIndex={0} aria-label={restName} className={cn('inline-flex shrink-0', RING)} />}>
                            <Chip mono={mono} tone="outline" className="text-muted-foreground">
                                {words.more(rest.length)}
                            </Chip>
                        </TooltipTrigger>
                        <TooltipContent>{rest.join(', ')}</TooltipContent>
                    </Tooltip>
                ) : (
                    <Chip
                        mono={mono}
                        tone="outline"
                        selectLabel={restName}
                        menuAlign="end"
                        menu={rest.map((tag, index) => ({
                            label: (
                                <Chip mono={mono} tone={tone}>
                                    {tag}
                                </Chip>
                            ),
                            href: href?.(tag, shown + index),
                            onSelect: onSelect === undefined ? undefined : () => onSelect(tag, shown + index),
                        }))}
                        className="text-muted-foreground"
                    >
                        {words.more(rest.length)}
                    </Chip>
                ))}
        </div>
    )
}
