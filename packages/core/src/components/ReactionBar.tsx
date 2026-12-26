'use client'

import { SmilePlus } from 'lucide-react'
import { useState, type KeyboardEvent, type ReactElement, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { POPUP } from '../lib/popup'
import { useWords } from '../lib/words'
import {
    EmojiPickerPopover,
    loadEmojiData,
    type EmojiPickerPopoverProps,
    type EmojiPickerProps,
    type EmojiPickerWords,
} from './EmojiPicker'
import { Popover, PopoverContent, PopoverTrigger, type PopoverContentProps } from './ui/popover'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'
import { QUICK_REACTIONS, REACTION_BAR_PART, REACTION_CHIPS_PART, mineOf } from './ReactionBar.shared'

export {
    QUICK_REACTIONS,
    REACTION_BAR_PART,
    REACTION_BAR_WORDS,
    REACTION_CHIPS_MESSAGES,
    REACTION_CHIPS_PART,
    REACTION_CHIPS_WORDS,
    mineOf,
    toggleReaction,
} from './ReactionBar.shared'

/** A reaction to a message: what it is, how many people gave it, and whether you are one of them. */
export interface ChatReaction {
    id: string
    /** An emoji, or an icon. */
    icon: ReactNode
    /** What the reaction means. It shows on hover, and a screen reader reads it. */
    label: string
    count: number
    mine?: boolean
}

/** A quick reaction: the emoji and its name. The name shows on hover, and a screen reader reads it. */
export interface QuickReaction {
    emoji: string
    name: string
}

/** The words of a reaction bar. */
export interface ReactionBarWords {
    /** The name of the bar. */
    label: string
    /** The name of the more button, which opens the full list. */
    more: string
    /** The words of the full list. */
    picker: Partial<EmojiPickerWords>
}

/** The options that the bar gives to its full emoji list. */
export type ReactionPickerOptions = Omit<EmojiPickerProps, 'onSelect' | 'onOpenChange' | 'className' | 'autoFocus' | 'words'>

const QUICK_NAMES = new Map(QUICK_REACTIONS.map((reaction) => [reaction.emoji, reaction.name]))

const quick = (reaction: string | QuickReaction): QuickReaction =>
    typeof reaction === 'string' ? { emoji: reaction, name: QUICK_NAMES.get(reaction) ?? reaction } : reaction

export interface ReactionBarProps {
    /** Called with the chosen emoji and its English name, from the row or from the full list. */
    onReact: (emoji: string, name: string) => void
    /** The quick reactions, as emoji alone or with their names. The default is `QUICK_REACTIONS`. */
    reactions?: readonly (string | QuickReaction)[]
    /** The emoji that the person already gave. They show as pressed. */
    selected?: readonly string[]
    /** Adds the more button at the end, which opens the full list of emoji. */
    more?: boolean
    /** Whether the full list is open, when the app controls it. */
    moreOpen?: boolean
    defaultMoreOpen?: boolean
    onMoreOpenChange?: (open: boolean) => void
    /** The options of the full list: its recent emoji, its skin tone and where it keeps them. */
    picker?: ReactionPickerOptions
    /** The popover of the full list: its distance from the bar and its corners, for a bar inside its own surface. */
    pickerPopup?: Pick<EmojiPickerPopoverProps, 'sideOffset' | 'className'>
    /** Use `sm` for a bar in the hover bar of a message or in a small toolbar. */
    size?: 'sm' | 'md'
    /**
     * Gives the bar the background, edge and shadow of a popup, to float over a video or a message.
     * Set it to false inside a popover or a toolbar.
     */
    framed?: boolean
    className?: string
    words?: Partial<ReactionBarWords>
}

/**
 * A row of quick reactions as round buttons with large emoji. A more button at the end opens the
 * full `EmojiPicker` in a popover. In both cases, `onReact` gets the emoji. The reactions that the
 * person already gave (`selected`) show as pressed.
 *
 * With `framed`, the bar floats over a video or a message on the background of a popup. Without it,
 * the bar is for a toolbar or a popover. In a narrow space, the reactions scroll sideways inside
 * the bar, and the more button stays at the end. The arrow keys move between the buttons.
 */
export function ReactionBar({
    onReact,
    reactions = QUICK_REACTIONS,
    selected = [],
    more = true,
    moreOpen,
    defaultMoreOpen,
    onMoreOpenChange,
    picker,
    pickerPopup,
    size = 'md',
    framed = true,
    className,
    words: given,
}: ReactionBarProps) {
    const words = useWords(REACTION_BAR_PART, given)
    const button = cn(
        'flex shrink-0 items-center justify-center rounded-full font-emoji outline-none hover:bg-hover focus-visible:outline-focus focus-visible:outline-offset-focus-inset focus-visible:outline-ring focus-visible:outline-solid aria-pressed:bg-primary/12 aria-pressed:ring-1 aria-pressed:ring-primary/60',
        size === 'md' ? 'size-9 text-emoji' : 'size-7 text-base',
    )
    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
        if (step === 0) return
        const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('[data-reaction]')]
        const at = buttons.indexOf(event.target as HTMLButtonElement)
        if (at < 0) return
        event.preventDefault()
        // Like every list of choices, the row stops at its first and last button.
        buttons[Math.min(Math.max(at + step, 0), buttons.length - 1)]?.focus()
    }
    return (
        <div
            role="toolbar"
            aria-label={words.label}
            data-slot="reaction-bar"
            onKeyDown={onKeyDown}
            className={cn('flex max-w-full min-w-0 items-center gap-0.5', framed && cn(POPUP, 'p-1'), className)}
        >
            <div className="flex min-w-0 [scrollbar-width:none] items-center gap-0.5 overflow-x-auto">
                {reactions.map((reaction) => {
                    const { emoji, name } = quick(reaction)
                    return (
                        <button
                            key={emoji}
                            type="button"
                            data-reaction
                            aria-label={name}
                            title={name}
                            aria-pressed={selected.includes(emoji)}
                            onClick={() => onReact(emoji, name)}
                            className={button}
                        >
                            {emoji}
                        </button>
                    )
                })}
            </div>
            {more && (
                <EmojiPickerPopover
                    {...picker}
                    open={moreOpen}
                    defaultOpen={defaultMoreOpen}
                    onOpenChange={onMoreOpenChange}
                    side="top"
                    align="end"
                    {...pickerPopup}
                    words={words.picker}
                    onSelect={onReact}
                    trigger={
                        <button
                            type="button"
                            data-reaction
                            aria-label={words.more}
                            title={words.more}
                            className={cn(button, 'text-muted-foreground hover:text-foreground data-popup-open:bg-hover [&_svg]:size-5')}
                        >
                            <SmilePlus aria-hidden />
                        </button>
                    }
                />
            )}
        </div>
    )
}

export interface ReactionPopoverProps extends Omit<ReactionBarProps, 'framed' | 'className'> {
    /** The button that opens the bar. Leave it out if the app opens the bar at `anchor`. */
    trigger?: ReactElement
    /** The element that the bar opens beside, when it is not the trigger. */
    anchor?: PopoverContentProps['anchor']
    open?: boolean
    defaultOpen?: boolean
    onOpenChange?: (open: boolean) => void
    side?: PopoverContentProps['side']
    align?: PopoverContentProps['align']
}

/**
 * The reaction bar in a popover, for the react button of a message. A quick reaction, or one from
 * the full list, goes to `onReact` and closes the popover.
 */
export function ReactionPopover({
    trigger,
    anchor,
    open,
    defaultOpen = false,
    onOpenChange,
    side = 'top',
    align = 'end',
    onReact,
    words,
    ...bar
}: ReactionPopoverProps) {
    const [own, setOwn] = useState(defaultOpen)
    const shown = open ?? own
    const setOpen = (next: boolean) => {
        if (open === undefined) setOwn(next)
        onOpenChange?.(next)
    }
    const preload = () => void loadEmojiData().catch(() => undefined)
    const label = useWords(REACTION_BAR_PART).label
    return (
        <Popover open={shown} onOpenChange={setOpen}>
            {trigger !== undefined && <PopoverTrigger render={trigger} onPointerEnter={preload} onFocus={preload} />}
            <PopoverContent
                anchor={anchor}
                side={side}
                align={align}
                collisionPadding={8}
                aria-label={words?.label ?? label}
                className="w-auto max-w-[calc(100vw-1rem)] gap-0 p-1"
            >
                <ReactionBar
                    {...bar}
                    words={words}
                    framed={false}
                    onReact={(emoji, name) => {
                        onReact(emoji, name)
                        setOpen(false)
                    }}
                />
            </PopoverContent>
        </Popover>
    )
}

/** The words of a row of reactions. */
export interface ReactionChipsWords {
    /** The name of the add-reaction button. */
    react: string
    /** The name of a reaction with its count. */
    count: (label: string, count: number) => string
}

export interface ReactionChipsProps {
    reactions: readonly ChatReaction[]
    /** Called with the id of a reaction when the user presses it, to add or remove your reaction. */
    onReact?: (id: string) => void
    /** Adds the add-reaction button, which opens the reaction bar and its full list. Called with the chosen emoji. */
    onReaction?: (emoji: string, name: string) => void
    /** Adds the add-reaction button, and the app handles its press. `onReaction` opens the bar instead. */
    onAddReaction?: () => void
    /** The options of the reaction bar: its quick reactions, words and full list. */
    bar?: Omit<ReactionBarProps, 'onReact' | 'selected' | 'framed' | 'className'>
    className?: string
    words?: Partial<ReactionChipsWords>
}

/**
 * The reactions under a message or a comment. Each one shows its emoji and how many people gave it,
 * and yours have a mark. A press adds or removes yours. A button at the end opens the reaction bar
 * (`onReaction`) or calls the app (`onAddReaction`). Nothing shows while there are no reactions and
 * no way to add one.
 */
export function ReactionChips({ reactions, onReact, onReaction, onAddReaction, bar, className, words: given }: ReactionChipsProps) {
    const words = useWords(REACTION_CHIPS_PART, given)
    const canAdd = onReaction !== undefined || onAddReaction !== undefined
    if (reactions.length === 0 && !canAdd) return null
    const add = (
        <button
            type="button"
            aria-label={words.react}
            onClick={onReaction === undefined ? onAddReaction : undefined}
            className="flex h-6 items-center rounded-control border border-transparent bg-muted px-1.5 text-muted-foreground outline-none hover:border-border-strong hover:text-foreground focus-visible:outline-focus focus-visible:outline-offset-focus-inset focus-visible:outline-ring focus-visible:outline-solid data-popup-open:border-border-strong"
        />
    )
    return (
        <div data-slot="reaction-chips" className={cn('flex flex-wrap items-center gap-1', className)}>
            {reactions.map((reaction) => (
                <button
                    key={reaction.id}
                    type="button"
                    aria-pressed={reaction.mine === true}
                    title={reaction.label}
                    aria-label={words.count(reaction.label, reaction.count)}
                    onClick={() => onReact?.(reaction.id)}
                    className={cn(
                        'flex h-6 items-center gap-1 rounded-control border px-1.5 font-emoji text-sm leading-none outline-none focus-visible:outline-focus focus-visible:outline-offset-focus-inset focus-visible:outline-ring focus-visible:outline-solid [&_svg]:size-3.5',
                        reaction.mine === true
                            ? 'border-primary/60 bg-primary/12 text-primary-ink'
                            : 'border-transparent bg-muted text-muted-foreground hover:border-border-strong',
                    )}
                >
                    {reaction.icon}
                    <span className="font-sans text-xs font-medium tabular-nums">{reaction.count}</span>
                </button>
            ))}
            {canAdd && (
                <Tooltip>
                    {onReaction !== undefined ? (
                        <ReactionPopover
                            {...bar}
                            selected={mineOf(reactions)}
                            onReact={onReaction}
                            side="top"
                            align="start"
                            trigger={
                                <TooltipTrigger render={add}>
                                    <SmilePlus className="size-3.5" aria-hidden />
                                </TooltipTrigger>
                            }
                        />
                    ) : (
                        <TooltipTrigger render={add}>
                            <SmilePlus className="size-3.5" aria-hidden />
                        </TooltipTrigger>
                    )}
                    <TooltipContent>{words.react}</TooltipContent>
                </Tooltip>
            )}
        </div>
    )
}
