'use client'

import type { LucideIcon } from 'lucide-react'

import { cn } from '../lib/cn'
import { Dot } from './Dot'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'

/**
 * The look of a segmented control:
 *
 * - `track`: a recessed track with the selected option raised on it as a thumb. This is the default.
 * - `tint`: options without a frame, with the selected one on an accent tint.
 * - `outline`: a group with a border and dividers, with the selected option on a neutral tint.
 * - `solid`: a group with a border, with the selected option filled with the accent.
 */
export type SegmentedVariant = 'track' | 'tint' | 'outline' | 'solid'

/**
 * The width of each option:
 *
 * - `equal`: every option is as wide as the widest label. This is the default.
 * - `content`: each option is as wide as its own label, with the same padding around every label.
 */
export type SegmentedOptionWidth = 'equal' | 'content'

const FRAME: Record<SegmentedVariant, string> = {
    track: 'rounded-control border border-border bg-muted p-px dark:border-border-strong dark:bg-background',
    tint: 'gap-0.5',
    outline: 'overflow-hidden rounded-control border border-border-strong divide-x divide-border-strong',
    solid: 'overflow-hidden rounded-control border border-border',
}

const OPTION: Record<SegmentedVariant, string> = {
    track: 'rounded-mini',
    tint: 'rounded-control',
    outline: '',
    solid: '',
}

/** A small option's least height: a finger tall below `md`, where each option is pressed, and a line of options with its frame a small control's height from `md`. */
const LINE: Record<SegmentedVariant, string> = {
    track: 'min-h-finger md:min-h-[calc(var(--density-control-sm)-4px)]',
    tint: 'min-h-finger md:min-h-(--density-control-sm)',
    outline: 'min-h-finger md:min-h-[calc(var(--density-control-sm)-2px)]',
    solid: 'min-h-finger md:min-h-[calc(var(--density-control-sm)-2px)]',
}

const CHOSEN: Record<SegmentedVariant, string> = {
    track: 'bg-card font-medium text-foreground shadow-node ring-1 ring-border-strong dark:bg-input/50 dark:shadow-none dark:ring-input',
    tint: 'bg-primary/15 font-medium text-primary-ink',
    outline: 'bg-secondary font-medium text-foreground',
    solid: 'bg-primary font-medium text-primary-foreground',
}

const HOVER: Record<SegmentedVariant, string> = {
    track: 'hover:bg-foreground/5 hover:text-foreground',
    tint: 'hover:bg-hover hover:text-foreground',
    outline: 'hover:bg-hover hover:text-foreground',
    solid: 'hover:bg-hover hover:text-foreground',
}

/** One option of a segmented control: its value and its name. */
export interface Segment<T extends string> {
    value: T
    label: string
    /** The option shows but the user cannot select it. It can still have the focus, so that its `hint` can give the reason. */
    disabled?: boolean
    /** A tooltip on hover and focus, such as why the option is disabled. */
    hint?: string
    /** The number of things in the option, after its label: the rows in a state, the codes of a type. */
    count?: number
    /** The CSS color of a dot before the label, such as `var(--status-failed)`: the state that the option filters to. */
    dot?: string
    /** An icon before the label, such as that of a kind that the option filters to. */
    icon?: LucideIcon
    /** Shows only the `icon`. The label still names the option, for a screen reader and in a tooltip. */
    iconOnly?: boolean
}

export interface SegmentedProps<T extends string> {
    /** The id of the group, so that the label of a `Field` around it can refer to it. */
    id?: string
    /** The name of the group for a screen reader. */
    label: string
    value: T
    options: readonly Segment<T>[]
    size?: 'sm' | 'md'
    variant?: SegmentedVariant
    /** `equal` (each option as wide as the widest label) or `content` (each as wide as its own label). */
    optionWidth?: SegmentedOptionWidth
    disabled?: boolean
    fill?: boolean
    onValueChange: (value: T) => void
    className?: string
}

/**
 * A choice from a small fixed set, as one control that shows every option.
 *
 * All options have the same width, which is that of the widest label. With `optionWidth="content"`,
 * each option is as wide as its own label, with the same padding, for labels of very different
 * lengths. `fill` makes the control as wide as its container, so that controls in one column align
 * on both edges. With `content`, every option then grows by the same amount. If the options do not
 * fit the width, they wrap onto more lines and share each line equally. Thus the control never
 * overflows its container.
 *
 * `sm` is the control for a settings row. Each option is tall enough for a finger below the `md`
 * breakpoint, and as tall as a small control from it. `md` is for use beside a form field and has
 * its height. Below the `md` breakpoint, it becomes a grid with two columns, and an odd last option
 * fills both. Each cell is tall enough for a finger.
 *
 * One option can be disabled (`disabled`), with a `hint` that gives the reason on hover and focus.
 * An option that filters a list shows the number of things with `count`, and its state with a `dot`
 * in the color of that state. An option can have an `icon` before its label. With `iconOnly`, only
 * the icon shows, and the label names it for a screen reader and in a tooltip. An icon-only option
 * is as wide as its icon and does not take an equal part. On a phone, it is wide enough for a
 * finger, so that its hit area stays inside the control.
 */
export function Segmented<T extends string>({
    id,
    label,
    value,
    options,
    size = 'sm',
    variant = 'track',
    optionWidth = 'equal',
    disabled = false,
    fill = false,
    onValueChange,
    className,
}: SegmentedProps<T>) {
    const content = optionWidth === 'content'
    return (
        <div
            id={id}
            role="group"
            aria-label={label}
            className={cn(
                FRAME[variant],
                size === 'md'
                    ? cn('grid w-full grid-cols-2 md:flex md:min-h-(--density-control) md:flex-wrap', !fill && 'md:w-auto')
                    : cn('max-w-full flex-wrap', fill ? 'flex w-full' : 'inline-flex w-fit shrink-0'),
                disabled && 'opacity-disabled',
                className,
            )}
        >
            {options.map((option) => {
                const chosen = option.value === value
                const off = option.disabled === true
                const bare = option.iconOnly === true && option.icon !== undefined
                const hint = option.hint ?? (bare ? option.label : undefined)
                const button = (
                    <button
                        key={option.value}
                        type="button"
                        aria-pressed={chosen}
                        aria-label={bare ? option.label : undefined}
                        aria-disabled={off || undefined}
                        disabled={disabled}
                        className={cn(
                            'transition-colors outline-none focus-visible:z-10 focus-visible:outline-focus focus-visible:outline-offset-1 focus-visible:outline-ring focus-visible:outline-solid',
                            OPTION[variant],
                            size === 'md'
                                ? cn(
                                      'min-h-finger px-3 py-1 text-sm last:odd:col-span-2 md:min-h-(--density-control-sm) md:py-0 md:whitespace-nowrap',
                                      content ? 'md:flex-auto' : fill ? 'md:flex-1 md:basis-0' : 'md:flex-1',
                                  )
                                : cn(
                                      bare ? 'flex-none px-1.5 max-md:min-w-finger' : content ? 'flex-auto px-2.5' : 'flex-1 px-2.5',
                                      'text-xs whitespace-nowrap',
                                      LINE[variant],
                                  ),
                            chosen ? CHOSEN[variant] : cn('text-muted-foreground', !disabled && !off && HOVER[variant]),
                            off && !chosen && 'text-faint',
                            (disabled || off) && 'cursor-not-allowed',
                        )}
                        onClick={() => {
                            if (!off) onValueChange(option.value)
                        }}
                    >
                        {size === 'md' || bare || content ? <Face option={option} /> : <Widest options={options} shown={option} />}
                    </button>
                )
                if (hint === undefined) return button
                return (
                    <Tooltip key={option.value}>
                        <TooltipTrigger render={button} />
                        <TooltipContent>{hint}</TooltipContent>
                    </Tooltip>
                )
            })}
        </div>
    )
}

/**
 * An option's label in a box as wide as the widest label: every label is laid in the same cell and
 * only the option's own is seen, so the options share one width with nothing measured.
 */
function Widest<T extends string>({ options, shown }: { options: readonly Segment<T>[]; shown: Segment<T> }) {
    return (
        <span className="grid">
            {options
                .filter((other) => other === shown || other.iconOnly !== true || other.icon === undefined)
                .map((other) => (
                    <span
                        key={other.value}
                        aria-hidden={other === shown ? undefined : true}
                        className={cn('col-start-1 row-start-1', other !== shown && 'invisible')}
                    >
                        <Face option={other} />
                    </span>
                ))}
        </span>
    )
}

/** An option's face: its dot, its icon, its label and its count; the icon alone with `iconOnly`. */
function Face<T extends string>({ option }: { option: Segment<T> }) {
    const Icon = option.icon
    if (Icon !== undefined && option.iconOnly === true) return <Icon aria-hidden className="size-3.5 shrink-0" />
    if (option.dot === undefined && option.count === undefined && Icon === undefined) return option.label
    return (
        <span className="inline-flex items-center justify-center gap-1.5">
            {option.dot !== undefined && <Dot color={option.dot} size="sm" />}
            {Icon !== undefined && <Icon aria-hidden className="size-3.5 shrink-0" />}
            {option.label}
            {option.count !== undefined && <span className="font-mono font-normal tabular-nums opacity-70">{option.count}</span>}
        </span>
    )
}
