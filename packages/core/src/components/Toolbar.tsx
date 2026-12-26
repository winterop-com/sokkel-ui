'use client'

import { Ellipsis } from 'lucide-react'
import { Fragment, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { SplitButton, type SplitButtonItem } from './SplitButton'
import { Button } from './ui/button'
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from './ui/dropdown-menu'
import { useWords } from '../lib/words'
import { TOOLBAR_PART, said, toolbarEntries, toolbarSplit } from './Toolbar.shared'

export { TOOLBAR_PART, TOOLBAR_WORDS, toolbarEntries, toolbarSplit } from './Toolbar.shared'

/** A tool that moves into the More menu when the toolbar has no space for it. */
export interface ToolbarItem {
    id: string
    /**
     * The name of the tool. It is its accessible name, its entry in More, and its text in the row unless
     * there is a `face`.
     */
    label: string
    /** A shorter text in the row, where the page around it gives the remaining words: "New" here, "New job" in `label`. */
    face?: ReactNode
    icon?: ReactNode
    onSelect?: () => void
    disabled?: boolean
    /**
     * Why the user cannot use the tool now. With a reason, the tool is disabled but can still have the
     * focus. In the row, it has `aria-disabled` and shows the reason in its tooltip. In More, its entry
     * is disabled with the reason under it.
     */
    reason?: ReactNode
    /** For a tool that deletes or destroys. It has the critical tint under the pointer in the row, and also in More. */
    destructive?: boolean
    /**
     * Other ways to do the action of the tool. In the row, they are the menu of a `SplitButton`. In
     * More, the tool's own entry is first and these are after it, in a separate group.
     */
    more?: readonly SplitButtonItem[]
    /** The name of the split button's chevron for the `more` of this tool, in place of `moreWays` of the toolbar. */
    moreLabel?: string
    /**
     * The look of the tool in the row, in place of the toolbar's own. `outline` is for a primary action
     * that is muted until it has an effect, `default` is filled, and `ghost` has no frame.
     */
    variant?: 'default' | 'outline' | 'ghost'
    /** On or off, for a tool that toggles. It shows as pressed in the row, and with a check in More. */
    pressed?: boolean
    /** The content in the row in place of the plain button, such as a `FilterChip`. */
    render?: ReactNode
    /** The content in More in place of the plain entry, such as a submenu. The plain entry calls `onSelect`. */
    menu?: ReactNode
}

/** The words of a toolbar. */
export interface ToolbarWords {
    /** The button with the tools that do not fit the row. */
    more: string
    /** The name of the chevron that opens the related actions of a split tool. */
    moreWays: string
}

/** The gap between the tools that move into More, in pixels; `gap-2` below. */
const ITEM_GAP = 8

/** One entry in More: a tool or one of its related actions. */
export interface ToolbarEntry {
    key: string
    label: ReactNode
    icon?: ReactNode
    /** A line under the label: the reason of a disabled entry, or how a related action is different. */
    note?: ReactNode
    onSelect?: () => void
    /** Whether the entry is disabled, by `disabled` or by a reason. */
    shut: boolean
    destructive: boolean
    /** Whether the entry has a check, for a toggle. */
    pressed?: boolean
    /** Indents the entry to align with the label of its tool: a related action without an icon, for a tool with one. */
    inset: boolean
}

/** The look of the plain buttons in the row: without a frame, or with a frame as for the actions of a page header. */
export type ToolbarItemVariant = 'ghost' | 'outline'

/** A tool as the row draws it: the app's own node, a split button for one with related ways, or a plain button. */
function Inline({
    item,
    variant,
    words,
    icons = true,
}: {
    item: ToolbarItem
    variant: ToolbarItemVariant | 'default'
    words: ToolbarWords
    icons?: boolean
}) {
    if (item.render !== undefined) return item.render
    const icon = icons ? item.icon : undefined
    const look = item.variant ?? variant
    const named = item.face !== undefined
    const title = named && !said(item.reason) ? item.label : undefined
    if (item.more !== undefined) {
        return (
            <SplitButton
                variant={look}
                size="sm"
                label={named ? item.label : undefined}
                title={title}
                onClick={item.onSelect}
                items={item.more}
                disabled={item.disabled}
                reason={item.reason}
                words={{ more: item.moreLabel ?? words.moreWays }}
            >
                {icon}
                {item.face ?? item.label}
            </SplitButton>
        )
    }
    return (
        <Button
            variant={look}
            size="sm"
            disabled={item.disabled}
            reason={item.reason}
            aria-label={named ? item.label : undefined}
            title={title}
            aria-pressed={item.pressed}
            onClick={item.onSelect}
            destructiveHover={item.destructive === true}
            className={cn(item.pressed === true && 'bg-muted text-foreground')}
        >
            {icon}
            {item.face ?? item.label}
        </Button>
    )
}

/** An entry's icon and label, with its note under the label where it has one. */
function EntryFace({ entry }: { entry: ToolbarEntry }) {
    return (
        <>
            {entry.icon}
            {entry.note === undefined ? (
                entry.label
            ) : (
                <span className="flex min-w-0 flex-col">
                    <span>{entry.label}</span>
                    <span className="text-help text-muted-foreground">{entry.note}</span>
                </span>
            )}
        </>
    )
}

/** One entry as More lists it: a checked entry for a toggle, or a plain one. */
function Entry({ entry }: { entry: ToolbarEntry }) {
    const tall = entry.note !== undefined && 'items-start'
    if (entry.pressed !== undefined) {
        return (
            <DropdownMenuCheckboxItem
                checked={entry.pressed}
                disabled={entry.shut}
                onCheckedChange={() => entry.onSelect?.()}
                className={cn(tall)}
            >
                <EntryFace entry={entry} />
            </DropdownMenuCheckboxItem>
        )
    }
    return (
        <DropdownMenuItem
            disabled={entry.shut}
            variant={entry.destructive ? 'destructive' : 'default'}
            inset={entry.inset}
            onClick={entry.onSelect}
            className={cn(tall)}
        >
            <EntryFace entry={entry} />
        </DropdownMenuItem>
    )
}

/** A tool with related ways, listed in More as a group of its own. */
function isSplit(item: ToolbarItem | undefined): boolean {
    return item !== undefined && item.more !== undefined && item.menu === undefined
}

/** The tools in More, in order: the app's own entry, or a tool's entries, a split tool's as a group set apart by rules. */
function Entries({ items }: { items: readonly ToolbarItem[] }) {
    return items.map((item, index) => {
        const rule = index > 0 && (isSplit(item) || isSplit(items[index - 1])) && <DropdownMenuSeparator />
        const entries = item.menu !== undefined ? item.menu : toolbarEntries(item).map((entry) => <Entry key={entry.key} entry={entry} />)
        return (
            <Fragment key={item.id}>
                {rule}
                {isSplit(item) ? <DropdownMenuGroup>{entries}</DropdownMenuGroup> : entries}
            </Fragment>
        )
    })
}

/** The More button, drawn by the menu's trigger and by the ruler alike. */
function moreButton(label: string, variant: ToolbarItemVariant) {
    return (
        <Button
            variant={variant}
            size="sm"
            square
            aria-label={label}
            title={label}
            className={cn(variant === 'ghost' && 'text-muted-foreground')}
        />
    )
}

export interface ToolbarProps {
    /** The search field. The toolbar sets its size. */
    search?: ReactNode
    /** The tools after the search, in order. */
    children?: ReactNode
    /**
     * Tools after `children`. When the row has no space for them, they move into a More menu at their
     * end, the last one first. The row thus stays on one line.
     */
    items?: readonly ToolbarItem[]
    /** A part before `items`, in their space, that never moves into More, such as a status chip. */
    itemsLead?: ReactNode
    /**
     * The primary action after `items` and More. It is filled and never moves into More. It can have a
     * reason, a face, a label and related actions (`more`, a split button), as every item can.
     */
    primary?: ToolbarItem
    /**
     * Keeps the row on one line. The tools never wrap onto a second line. The search and the space for
     * `items` become smaller instead, and `items` move into More. The default is false, so that a phone
     * shows every tool.
     */
    nowrap?: boolean
    /** Shows `items` and `primary` in the row with only their words. The icons show only for the entries in More. */
    wordsOnly?: boolean
    /** Opens More on the first render, for a static view of it. */
    defaultMoreOpen?: boolean
    /** The look of `items` that show as plain buttons, and of More: `ghost` (the default) or `outline`. */
    itemVariant?: ToolbarItemVariant
    /** The place of `items` in their space: after `children` (`start`, the default), or at its end. */
    itemsAlign?: 'start' | 'end'
    /** Tools at the end of the row, such as a count, a sort or a view switch. */
    end?: ReactNode
    variant?: 'page' | 'pane'
    className?: string
    words?: Partial<ToolbarWords>
}

/**
 * The row of tools above the content of a page or a pane: a search, filters, a `Segmented`, a sort, a
 * count. `search` is first, and takes the full width when the row is narrow. `children` follow in order,
 * and `end` is at the right end. When the row has no more space, its tools wrap onto more lines, so that
 * a phone hides none.
 *
 * `items` are tools that can move out of the row instead. They follow `children` in the remaining space
 * of the row, which depends on the toolbar itself and not on the window. Those that do not fit move into
 * a More menu at their end, in order. There they are a plain entry, an entry with a check for a toggle,
 * or the item's own `menu`. When the toolbar becomes wider, they return to the row.
 *
 * A tool with a `reason` is disabled but can still have the focus, and shows the reason in its tooltip
 * and under its entry. A tool with `more` is a split button in the row. In More it is a group: its own
 * entry and then its related actions. `face` gives a tool a shorter text in the row than its `label`,
 * which is still its name. `itemsAlign="end"` puts the tools at the end of their space, and
 * `itemVariant="outline"` gives them a frame. Use these for a row of actions, such as in a page header.
 *
 * `variant="pane"` makes it a strip across the top of a pane, with padding and a line under it. On a
 * page, it is part of the normal flow.
 */
export function Toolbar({
    search,
    children,
    items,
    itemsLead,
    primary,
    wordsOnly = false,
    nowrap = false,
    defaultMoreOpen = false,
    itemVariant = 'ghost',
    itemsAlign = 'start',
    end,
    variant = 'page',
    className,
    words: given,
}: ToolbarProps) {
    const words = useWords(TOOLBAR_PART, given)
    const room = useRef<HTMLDivElement>(null)
    const ruler = useRef<HTMLDivElement>(null)
    const leader = useRef<HTMLDivElement>(null)
    const trailer = useRef<HTMLDivElement>(null)
    const icons = !wordsOnly
    const [fit, setFit] = useState(items?.length ?? 0)
    const count = items?.length ?? 0
    const led = itemsLead !== undefined && itemsLead !== null && itemsLead !== false
    useLayoutEffect(() => {
        const box = room.current
        const measure = ruler.current
        if (box === null || measure === null) return
        const update = () => {
            const boxes = [...measure.children] as HTMLElement[]
            const more = boxes.pop()?.offsetWidth ?? 0
            const widths = boxes.map((one) => one.offsetWidth)
            const lead = leader.current === null ? 0 : leader.current.offsetWidth + ITEM_GAP
            const last = trailer.current === null ? 0 : trailer.current.offsetWidth + ITEM_GAP
            setFit(toolbarSplit(widths, widths, box.clientWidth - lead - last, ITEM_GAP, more).inline.length)
        }
        update()
        if (typeof ResizeObserver === 'undefined') return
        const observer = new ResizeObserver(update)
        observer.observe(box)
        observer.observe(measure)
        if (leader.current !== null) observer.observe(leader.current)
        if (trailer.current !== null) observer.observe(trailer.current)
        return () => observer.disconnect()
    }, [count, led, primary !== undefined])
    const inline = items?.slice(0, fit) ?? []
    const overflow = items?.slice(fit) ?? []
    return (
        <div
            className={cn(
                '@container/toolbar min-w-0',
                variant === 'pane' && 'shrink-0 border-b border-border px-(--density-panel-pad) py-2',
                className,
            )}
        >
            <div
                className={cn('flex min-h-(--density-control) min-w-0 items-center gap-x-3 gap-y-2', nowrap ? 'flex-nowrap' : 'flex-wrap')}
            >
                {search !== undefined && <div className={cn(nowrap ? 'min-w-24 shrink' : 'w-full', '@md/toolbar:w-64')}>{search}</div>}
                {children}
                {(items !== undefined || primary !== undefined) && (
                    <div
                        ref={room}
                        data-slot="toolbar-items"
                        className={cn(
                            'relative flex min-w-0 flex-1 basis-24 items-center gap-2 has-data-[slot=toolbar-title]:basis-64',
                            itemsAlign === 'end' && 'justify-end',
                        )}
                    >
                        {/* Every tool and More at their own widths, out of sight, so what fits is known before it is drawn. */}
                        <div
                            ref={ruler}
                            aria-hidden
                            inert
                            className="pointer-events-none invisible absolute top-0 left-0 flex h-0 w-max items-center gap-2 overflow-hidden"
                        >
                            {(items ?? []).map((item) => (
                                <div key={item.id} className="flex shrink-0 items-center">
                                    <Inline item={item} variant={itemVariant} words={words} icons={icons} />
                                </div>
                            ))}
                            <div className="flex shrink-0 items-center">{moreButton(words.more, itemVariant)}</div>
                        </div>
                        {led && (
                            <div ref={leader} data-slot="toolbar-items-lead" className="flex shrink-0 items-center">
                                {itemsLead}
                            </div>
                        )}
                        {inline.map((item) => (
                            <div key={item.id} className="flex shrink-0 items-center">
                                <Inline item={item} variant={itemVariant} words={words} icons={icons} />
                            </div>
                        ))}
                        {overflow.length > 0 && (
                            <DropdownMenu defaultOpen={defaultMoreOpen}>
                                <DropdownMenuTrigger render={moreButton(words.more, itemVariant)}>
                                    <Ellipsis aria-hidden />
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-auto min-w-48">
                                    <Entries items={overflow} />
                                </DropdownMenuContent>
                            </DropdownMenu>
                        )}
                        {primary !== undefined && (
                            <div ref={trailer} data-slot="toolbar-primary" className="flex shrink-0 items-center">
                                <Inline item={primary} variant="default" words={words} icons={icons} />
                            </div>
                        )}
                    </div>
                )}
                {end !== undefined && (
                    <div className={cn('ml-auto flex min-w-0 items-center gap-2', nowrap ? 'shrink-0 flex-nowrap' : 'flex-wrap')}>
                        {end}
                    </div>
                )}
            </div>
        </div>
    )
}

export interface ToolbarTitleProps {
    as?: 'h1' | 'h2' | 'h3'
    children: ReactNode
}

/**
 * The title of a toolbar, which names its content, such as the month in a calendar. It takes the space
 * that the tools leave, and an ellipsis cuts it. A toolbar with a title keeps space for it, and its end
 * first moves to a separate line. Thus a phone still shows the date.
 */
export function ToolbarTitle({ as: Heading = 'h2', children }: ToolbarTitleProps) {
    return (
        <Heading data-slot="toolbar-title" className="min-w-0 flex-auto truncate text-detail-title">
            {children}
        </Heading>
    )
}
