'use client'

import { ArrowUpRight, ChevronDown, X } from 'lucide-react'
import type { ComponentProps, KeyboardEvent, MouseEvent, ReactNode } from 'react'

import { cn } from '../lib/cn'
import { FINGER_TALL } from '../lib/finger'
import { KIND_CHIP, type KindColor } from '../lib/kind'
import { useWords } from '../lib/words'
import { Link } from './Link'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLinkItem, DropdownMenuTrigger } from './ui/dropdown-menu'
import { CHIP_PART } from './Chip.shared'

export { CHIP_PART, CHIP_WORDS } from './Chip.shared'

/**
 * The tone of a chip. It is neutral, or a semantic color as a light ground with its own ink. `outline` is a
 * thin edge with no ground. `absent` is a dashed edge around muted words, for a value that is not there.
 */
export type ChipTone = 'neutral' | 'good' | 'critical' | 'warning' | 'info' | 'outline' | 'absent'

// Each look's `data-selected` wash is the stronger one a chosen toggle wears.
const TONE: Record<ChipTone, string> = {
    neutral: 'bg-faint/15 text-muted-foreground data-selected:bg-faint/35 data-selected:text-foreground',
    good: 'bg-good/15 text-good-ink data-selected:bg-good/30',
    critical: 'bg-critical/15 text-critical-ink data-selected:bg-critical/30',
    warning: 'bg-warning/15 text-warning-ink data-selected:bg-warning/30',
    info: 'bg-info/15 text-info-ink data-selected:bg-info/30',
    outline: 'border-border text-foreground data-selected:bg-faint/25',
    absent: 'border-dashed border-border-strong text-muted-foreground',
}

/**
 * The hue of a category, for a chip that shows a kind and not a state. Examples are the category of a block
 * or the group of a tag. It is one of the five hues of the chart palette (1 to 5), which a theme sets with
 * those of the charts. Or it is a kind color by name (`blue`, `violet`, `green`, `pink`, `teal`, `jade`), as
 * for a label, a calendar or a person.
 */
export type ChipHue = 1 | 2 | 3 | 4 | 5 | KindColor

const HUE: Record<ChipHue, string> = {
    1: 'border-chart-1/30 bg-chart-1/12 text-chart-1-ink',
    2: 'border-chart-2/30 bg-chart-2/12 text-chart-2-ink',
    3: 'border-chart-3/30 bg-chart-3/12 text-chart-3-ink',
    4: 'border-chart-4/30 bg-chart-4/12 text-chart-4-ink',
    5: 'border-chart-5/30 bg-chart-5/12 text-chart-5-ink',
    ...KIND_CHIP,
}

/** A hue's chosen wash, the stronger one a toggle wears while on. */
const HUE_SELECTED = 'data-selected:bg-current/20'

/**
 * How tall a chip is. `sm` fits in a line of text or a table cell. `md` is a separate control, as tall as a
 * field or a button, and tall enough for a finger below md.
 */
export type ChipSize = 'sm' | 'md'

// An icon given its own size class keeps it, so a 16px mark is not drawn at 14px.
const SIZE: Record<ChipSize, string> = {
    sm: "h-5 text-badge [&_svg:not([class*='size-'])]:size-3",
    md: "h-(--density-control) text-xs max-md:h-finger [&_svg:not([class*='size-'])]:size-3.5",
}

/** Where the menu of a chip aligns with the chip. */
export type ChipMenuAlign = 'start' | 'center' | 'end'

const RING = 'focus-visible:outline-focus focus-visible:outline-offset-1 focus-visible:outline-ring focus-visible:outline-solid'

export interface ChipWords {
    /** The name and tooltip of the remove button, or a function of the chip's words ("Remove harbor"). */
    remove: string | ((text: string) => string)
    /** The words after those of a chip with an external link, for a screen reader. */
    newTab: string
}

/** The chip's words as text, for a name that says them; empty when they are not plain text. */
function textOf(children: ReactNode): string {
    if (typeof children === 'string' || typeof children === 'number') return String(children)
    if (Array.isArray(children)) return children.map(textOf).join('')
    return ''
}

/** Keeps a press of a chip's button from also pressing a row or a card around the chip. */
function holdKeys(event: KeyboardEvent<HTMLElement>) {
    if (event.key === 'Enter' || event.key === ' ') event.stopPropagation()
}

/** Keeps a press inside a chip's menu, which React bubbles through the portal, from pressing a row around the chip. */
function holdPress(event: MouseEvent<HTMLElement>) {
    event.stopPropagation()
}

/** One item in the menu of a chip: filter by the chip, copy it, or open what it names. */
export interface ChipMenuItem {
    label: ReactNode
    icon?: ReactNode
    /** Called on a press, for an item that is not a link. */
    onSelect?: () => void
    /** Makes the item a link through the app's `LinkProvider`. Thus it can open in a new tab as other links do. */
    href?: string
    disabled?: boolean
    destructive?: boolean
}

/**
 * The props of a chip. Any other attribute of a `span` (`data-*`, `aria-*`, a handler) and `ref` go to the
 * root of the chip. Thus a chip can be the `render` target of the trigger of a tooltip or a popover.
 */
export interface ChipProps extends Omit<ComponentProps<'span'>, 'children' | 'title' | 'onSelect' | 'className'> {
    children: ReactNode
    /** The default is neutral. */
    tone?: ChipTone
    /**
     * The hue of a category, from the chart palette or a kind color, in place of the tone. The chip has a
     * light ground, its ink, and a faint edge in the color, as a kind badge does.
     */
    hue?: ChipHue
    /** Puts the words in the code face, for an id, a tag or a key. */
    mono?: boolean
    /** `sm` for a chip in a line or a cell, `md` for a chip that is a separate control. The default is `sm`. */
    size?: ChipSize
    /** Shows before the words. Its size is the chip's icon size, or its own if it has a `size-*` class. */
    icon?: ReactNode
    /** The text on hover: the full value when the chip cuts it, or what the value means. */
    title?: string
    /**
     * Makes the chip a button, for example to open or to filter by its value. The press does not reach a row
     * or a card around the chip.
     */
    onSelect?: (event: MouseEvent<HTMLButtonElement>) => void
    /**
     * The name and tooltip of the select button or the link, which tell what a press does ("Filter by
     * harbor"). The default is the chip's words.
     */
    selectLabel?: string
    /**
     * The state of a toggle chip. The select button says that it is pressed, and the chip has an edge in its
     * own ink on a stronger ground. Give it with `onSelect`, for one of many chips that the user turns on and
     * off separately.
     */
    selected?: boolean
    /**
     * Makes the chip the trigger of a menu. A press opens these items below it, and a chevron after the words
     * shows this. It replaces `onSelect`. A press on the chip or on an item does not reach a row or a card
     * around the chip.
     */
    menu?: readonly ChipMenuItem[]
    /** Where the menu aligns below the chip: at its start edge (the default), its center or its end. */
    menuAlign?: ChipMenuAlign
    /**
     * Makes the chip a link to what it names, through the app's `LinkProvider`. It replaces `onSelect`, and
     * `menu` replaces it.
     *
     * A press on the link does not reach a row or a card around the chip. Thus an app that routes plain
     * anchors from a click listener on the document never gets the press. Such an app must route it through a
     * `LinkProvider` whose `render` calls the given `onClick` and then routes.
     */
    href?: string
    /** Opens `href` in a new tab, safely. A mark at the end and words for a screen reader say so, as in `TextLink`. */
    external?: boolean
    /** Whether the menu is open, when the app controls it. Without it, the chip controls the menu. */
    open?: boolean
    defaultOpen?: boolean
    onOpenChange?: (open: boolean) => void
    /**
     * Adds a remove button at the end of the chip, with the name from `words.remove`. The press does not
     * reach a row or a card around the chip, as with `onSelect`.
     */
    onRemove?: (event: MouseEvent<HTMLButtonElement>) => void
    words?: Partial<ChipWords>
    className?: string
}

/**
 * A short value as a chip: a tag on a job, a state that has no run color, or a value that is absent. The tone
 * is neutral, or a light ground in a semantic color with its own ink. It can also be `outline` with a thin
 * edge, or `absent` with a dashed edge. `hue` gives the chip the color of a category in place of the tone,
 * with a faint edge. The color comes from the chart palette or is a kind color.
 *
 * `mono` puts the words in the code face, and `icon` goes before them. An icon with its own `size-*` class
 * keeps that size. `size="md"` makes a chip as tall as a control, and tall enough for a finger on a phone. A
 * value that is too long ends in an ellipsis.
 *
 * - With `onSelect`, the chip is a button. `selectLabel` names it when a press does more than its words say.
 * - With `selected`, that button is a toggle. While it is on, it shows as pressed, with an edge in its ink
 *   and a stronger ground.
 * - With `href`, it is a link through the app's `LinkProvider`. `external` opens the link in a new tab and
 *   adds a mark at the end.
 * - With `menu`, it is the trigger of a menu, which opens its items below it at `menuAlign`.
 * - With `onRemove`, it ends in a remove button. This is a separate stop in the tab order, with its own focus
 *   ring.
 *
 * No press reaches a row or a card around the chip. Any other `span` attribute and `ref` go to its root, so
 * it can be the `render` target of a tooltip trigger.
 */
export function Chip({
    children,
    tone = 'neutral',
    hue,
    mono = false,
    size = 'sm',
    icon,
    title,
    onSelect,
    selectLabel,
    selected,
    menu,
    menuAlign = 'start',
    href,
    external = false,
    open,
    defaultOpen,
    onOpenChange,
    onRemove,
    words: given,
    className,
    ...rest
}: ChipProps) {
    const words = useWords(CHIP_PART, given)
    const remove = typeof words.remove === 'function' ? words.remove(textOf(children)) : words.remove
    const control = size === 'md'
    const start = control ? 'pl-2.5' : 'pl-1.5'
    const end = onRemove === undefined && (control ? 'pr-2.5' : 'pr-1.5')
    // Over the chip's 1px edge too, so a control chip's link or button is as tall as the chip.
    // A small chip's link or button, and its remove, each take a hit area a finger tall below md, meeting at their edges.
    const press = cn(
        '-my-px flex h-[calc(100%+2px)] min-w-0 cursor-pointer items-center gap-1 rounded-chip hover:underline hover:underline-offset-2',
        start,
        end,
        RING,
        !control && FINGER_TALL,
    )
    const face = (
        <>
            {icon}
            <span className="min-w-0 truncate">{children}</span>
        </>
    )
    return (
        <span
            {...rest}
            data-slot="chip"
            data-selected={selected === true ? '' : undefined}
            title={title}
            className={cn(
                'inline-flex w-fit max-w-full min-w-0 shrink-0 items-center rounded-chip border border-transparent whitespace-nowrap [&_svg]:shrink-0',
                SIZE[size],
                mono && 'font-mono',
                hue === undefined ? TONE[tone] : [HUE[hue], HUE_SELECTED],
                selected === true && 'border-current',
                className,
            )}
        >
            {menu !== undefined ? (
                <DropdownMenu open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
                    <DropdownMenuTrigger
                        data-slot="chip-select"
                        aria-label={selectLabel}
                        title={selectLabel}
                        onClick={holdPress}
                        onKeyDown={holdKeys}
                        className={press}
                    >
                        {face}
                        <ChevronDown aria-hidden className="opacity-70" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align={menuAlign} className="w-auto" onClick={holdPress} onKeyDown={holdKeys}>
                        {menu.map((item, index) =>
                            item.href !== undefined && item.disabled !== true ? (
                                <DropdownMenuLinkItem key={index} render={<Link href={item.href} />}>
                                    {item.icon}
                                    {item.label}
                                </DropdownMenuLinkItem>
                            ) : (
                                <DropdownMenuItem
                                    key={index}
                                    disabled={item.disabled}
                                    variant={item.destructive === true ? 'destructive' : 'default'}
                                    onClick={item.onSelect}
                                >
                                    {item.icon}
                                    {item.label}
                                </DropdownMenuItem>
                            ),
                        )}
                    </DropdownMenuContent>
                </DropdownMenu>
            ) : href !== undefined ? (
                <Link
                    href={href}
                    data-slot="chip-link"
                    title={selectLabel}
                    aria-label={selectLabel}
                    target={external ? '_blank' : undefined}
                    rel={external ? 'noopener noreferrer' : undefined}
                    onClick={holdPress}
                    onKeyDown={holdKeys}
                    className={press}
                >
                    {face}
                    {external && (
                        <>
                            <ArrowUpRight data-slot="external-mark" aria-hidden className="opacity-70" />
                            <span className="sr-only"> ({words.newTab})</span>
                        </>
                    )}
                </Link>
            ) : onSelect === undefined ? (
                <span className={cn('flex min-w-0 items-center gap-1', start, end)}>{face}</span>
            ) : (
                <button
                    type="button"
                    data-slot="chip-select"
                    aria-label={selectLabel}
                    aria-pressed={selected}
                    title={selectLabel}
                    onClick={(event) => {
                        event.stopPropagation()
                        onSelect(event)
                    }}
                    onKeyDown={holdKeys}
                    className={press}
                >
                    {face}
                </button>
            )}
            {onRemove !== undefined && (
                <button
                    type="button"
                    data-slot="chip-remove"
                    aria-label={remove}
                    title={remove}
                    onClick={(event) => {
                        event.stopPropagation()
                        onRemove(event)
                    }}
                    onKeyDown={holdKeys}
                    className={cn(
                        'mx-0.5 flex shrink-0 cursor-pointer items-center rounded-mini p-0.5 opacity-70 hover:bg-hover hover:opacity-100',
                        RING,
                        !control && [FINGER_TALL, 'max-md:after:-inset-x-0.5'],
                    )}
                >
                    <X aria-hidden />
                </button>
            )}
        </span>
    )
}
