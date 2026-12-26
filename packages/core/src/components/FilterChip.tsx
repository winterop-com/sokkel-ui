'use client'

import { ChevronDown, X } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { OptionList } from './option-list'
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from './ui/dropdown-menu'
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover'
import { useWords } from '../lib/words'
import { FILTER_CHIP_PART, saidOptions } from './FilterChip.shared'

export { FILTER_CHIP_MESSAGES, FILTER_CHIP_PART, FILTER_CHIP_WORDS, saidOptions } from './FilterChip.shared'

/** One value that a filter can have. */
export interface FilterOption {
    value: string
    /** The text in the menu and on the chip, which the menu's search also uses. Without it, the value itself is the text. */
    label?: string
    /** The icon before the label in the menu, such as a status dot or an avatar. */
    icon?: ReactNode
    /** The menu row to draw in place of the icon and label, such as a colored label. */
    row?: ReactNode
}

export interface FilterChipWords {
    /** The remove button's label. */
    clear: (facet: string) => string
    /** The first row of the single-choice menu, which clears the filter. */
    any: string
    /** The text after the first label when more than two are chosen: `failed +2`. */
    more: (count: number) => string
    /** The search field over a long menu. */
    search: string
    /** The text when the search matches no value. */
    empty: string
}

/** Past this many values a chip's menu holds a search over them. */
const SEARCH_PAST = 8

/** Where a popup opened from a chip puts focus: on the field it marks with `data-autofocus`, else its first control. */
function focusMarked(popup: { current: HTMLElement | null }) {
    return (openType: string) => {
        if (openType === 'touch') return true
        return popup.current?.querySelector<HTMLElement>('[data-autofocus]') ?? true
    }
}

export interface FilterChipProps {
    facet: string
    /** How the filter compares, such as `is` or `at least`. The chip shows it in the quiet ink between the facet and the value. */
    operator?: ReactNode
    /** The value that the chip shows, in place of the chosen labels. Without it, and with no chosen value, the chip is not set. */
    value?: ReactNode
    /** The facet's values. With them, the chip has its own menu. */
    options?: readonly FilterOption[]
    /** Whether a person can choose more than one value. */
    multiple?: boolean
    /** Shows a search field over the menu's values, which searches in their labels. The default is on for more than eight values. */
    search?: boolean
    /** The chosen values, when the app controls them. Without `multiple`, there is a maximum of one. */
    selected?: readonly string[]
    /** The chosen values at the start, when the chip keeps them itself. */
    defaultSelected?: readonly string[]
    onSelectedChange?: (selected: string[]) => void
    /**
     * The order of the chosen values, in `onSelectedChange` and on the chip. `options` is the order
     * of the options, and `picked` is the order in which a person chose them.
     */
    order?: 'options' | 'picked'
    /**
     * The app's own editor of the filter. A press opens it in a popover under the chip, in place of
     * a menu of options. A field in it with `data-autofocus` gets the focus when it opens.
     */
    editor?: ReactNode
    /** The editor's accessible name. The default is the facet. */
    editorLabel?: string
    /** Keeps the menu or the editor open or closed. */
    open?: boolean
    defaultOpen?: boolean
    onOpenChange?: (open: boolean) => void
    /** Called on a press when the chip has no options and no editor. */
    onOpen?: () => void
    onClear?: () => void
    icon?: ReactNode
    className?: string
    words?: Partial<FilterChipWords>
}

/**
 * One filter in a toolbar: the facet that it filters on, how it compares, and its value.
 *
 * A chip without a value shows the facet and a chevron. It has a field's background, a solid edge
 * and the normal ink, so that it clearly is a control. A chip with a value shows the value in the
 * full ink on the accent's light tint, and has a remove button.
 *
 * With `options`, the chip has its own menu. A press opens the facet's values, and the chip shows
 * the chosen ones. A person picks one value, and the first row, Any, clears it. With `multiple`, a
 * person can pick more than one value. With more than eight values, or with `search`, the menu has
 * a search field that filters the values during typing. The app controls the choice through
 * `selected`, or the chip keeps it from `defaultSelected`.
 *
 * With an `editor`, a press opens it in a popover under the chip, as `FilterBar` does for a
 * filter's operator and value. With no options and no editor, a press calls `onOpen`, and the app
 * decides what to open.
 *
 * The chip keeps its label on one line and never shrinks in a row of filters. A long value ends in
 * an ellipsis, and the remove button keeps its width.
 *
 * When the chip's main button has the keyboard focus, the ring is around the full chip, outside its
 * edge, as for a button. When the remove button has the focus, the ring is inside that button.
 */
export function FilterChip({
    facet,
    operator,
    value,
    options,
    multiple = false,
    search,
    selected,
    defaultSelected,
    onSelectedChange,
    order = 'options',
    editor,
    editorLabel,
    open,
    defaultOpen,
    onOpenChange,
    onOpen,
    onClear,
    icon,
    className,
    words: given,
}: FilterChipProps) {
    const words = useWords(FILTER_CHIP_PART, given)
    const chipRef = useRef<HTMLSpanElement>(null)
    const popupRef = useRef<HTMLDivElement>(null)
    const [own, setOwn] = useState<readonly string[]>(defaultSelected ?? [])
    const [ownOpen, setOwnOpen] = useState(defaultOpen ?? false)
    const opened = open ?? ownOpen
    const setOpened = (next: boolean) => {
        if (open === undefined) setOwnOpen(next)
        onOpenChange?.(next)
    }
    const chosen = selected ?? own
    const choose = (given: string[]) => {
        // In pick order, the ones kept stay where they were and a new one goes last.
        const next =
            order === 'picked' ? [...chosen.filter((one) => given.includes(one)), ...given.filter((one) => !chosen.includes(one))] : given
        if (selected === undefined) setOwn(next)
        onSelectedChange?.(next)
    }
    const shown = value ?? (options === undefined ? undefined : saidOptions(options, chosen, words.more, order === 'picked'))
    const set = shown !== undefined && shown !== null && shown !== ''
    const clear =
        options === undefined
            ? onClear
            : () => {
                  choose([])
                  onClear?.()
              }
    const searched = options !== undefined && (search ?? options.length > SEARCH_PAST)
    // The face's ring is drawn by the chip around its whole edge, as the chip's overflow-hidden would clip one on the face.
    const face =
        'flex min-w-0 items-center gap-1.5 px-2.5 whitespace-nowrap outline-none hover:bg-hover data-popup-open:bg-hover [&>svg]:size-3.5 [&>svg]:shrink-0'
    const inner = (
        <>
            {icon}
            <span className={cn('shrink-0', set && 'text-muted-foreground')}>{facet}</span>
            {set && operator !== undefined && <span className="shrink-0 text-muted-foreground">{operator}</span>}
            {set && (
                <span className="max-w-48 min-w-0 truncate text-label" title={typeof shown === 'string' ? shown : undefined}>
                    {shown}
                </span>
            )}
            {!set && <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />}
        </>
    )
    const row = (option: FilterOption) =>
        option.row ?? (
            <>
                {option.icon}
                {option.label ?? option.value}
            </>
        )
    const popover = (body: ReactNode, label: string, wide: string) => (
        <Popover open={opened} onOpenChange={setOpened}>
            <PopoverTrigger className={face}>{inner}</PopoverTrigger>
            <PopoverContent
                ref={popupRef}
                anchor={chipRef}
                align="start"
                aria-label={label}
                initialFocus={focusMarked(popupRef)}
                className={cn('max-w-(--available-width) gap-0 overflow-hidden p-0', wide)}
            >
                {body}
            </PopoverContent>
        </Popover>
    )
    let control: ReactNode
    if (editor !== undefined) {
        control = popover(editor, editorLabel ?? facet, 'w-80')
    } else if (options === undefined) {
        control = (
            <button type="button" className={face} aria-haspopup="menu" onClick={onOpen}>
                {inner}
            </button>
        )
    } else if (searched) {
        control = popover(
            <OptionList
                options={multiple ? options : [{ value: '', label: words.any }, ...options]}
                multiple={multiple}
                value={multiple ? chosen : chosen.slice(0, 1)}
                onValueChange={(next) => {
                    if (multiple) return choose(next)
                    choose(next[0] === undefined || next[0] === '' ? [] : [next[0]])
                    setOpened(false)
                }}
                words={{ search: words.search, empty: words.empty }}
                className="max-h-[min(24rem,var(--available-height))]"
            />,
            facet,
            'w-72',
        )
    } else {
        control = (
            <DropdownMenu open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
                <DropdownMenuTrigger className={face}>{inner}</DropdownMenuTrigger>
                <DropdownMenuContent anchor={chipRef} align="start" className="w-max max-w-80 min-w-(--anchor-width)">
                    {multiple ? (
                        options.map((option) => (
                            <DropdownMenuCheckboxItem
                                key={option.value}
                                label={option.label ?? option.value}
                                checked={chosen.includes(option.value)}
                                onCheckedChange={(checked) =>
                                    choose(
                                        checked
                                            ? options
                                                  .map((other) => other.value)
                                                  .filter((other) => other === option.value || chosen.includes(other))
                                            : chosen.filter((other) => other !== option.value),
                                    )
                                }
                            >
                                {row(option)}
                            </DropdownMenuCheckboxItem>
                        ))
                    ) : (
                        <DropdownMenuRadioGroup value={chosen[0] ?? ''} onValueChange={(next: string) => choose(next === '' ? [] : [next])}>
                            <DropdownMenuRadioItem value="" closeOnClick>
                                {words.any}
                            </DropdownMenuRadioItem>
                            <DropdownMenuSeparator />
                            {options.map((option) => (
                                <DropdownMenuRadioItem
                                    key={option.value}
                                    value={option.value}
                                    label={option.label ?? option.value}
                                    closeOnClick
                                >
                                    {row(option)}
                                </DropdownMenuRadioItem>
                            ))}
                        </DropdownMenuRadioGroup>
                    )}
                </DropdownMenuContent>
            </DropdownMenu>
        )
    }
    return (
        <span
            ref={chipRef}
            data-slot="filter-chip"
            className={cn(
                'inline-flex h-(--density-control) max-w-full shrink-0 items-stretch overflow-hidden rounded-control border text-sm whitespace-nowrap has-[>:first-child:focus-visible]:outline-focus has-[>:first-child:focus-visible]:outline-offset-focus has-[>:first-child:focus-visible]:outline-ring has-[>:first-child:focus-visible]:outline-solid max-md:min-h-finger',
                set ? 'border-primary/40 bg-accent text-foreground' : 'border-input bg-field text-foreground',
                className,
            )}
        >
            {control}
            {set && clear !== undefined && (
                <button
                    type="button"
                    aria-label={words.clear(facet)}
                    title={words.clear(facet)}
                    className="flex shrink-0 items-center border-l border-primary/30 px-1.5 text-muted-foreground outline-none hover:bg-hover hover:text-foreground focus-visible:outline-focus focus-visible:outline-offset-focus-inset focus-visible:outline-ring focus-visible:outline-solid"
                    onClick={clear}
                >
                    <X className="size-3.5" aria-hidden />
                </button>
            )}
        </span>
    )
}
