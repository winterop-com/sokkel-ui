'use client'

import { ChevronRight, MoreHorizontal, X } from 'lucide-react'
import { useId, useRef, useState, type MouseEvent, type ReactNode } from 'react'

import { useWords } from '../lib/words'
import { cn } from '../lib/cn'
import { CopyButton } from './CopyButton'
import { usePanelSize } from '../hooks/use-panel-size'
import { useScrollStop } from '../hooks/use-scroll-stop'
import { SCROLL_STOP } from '../hooks/use-scroll-stop.shared'
import { ResizeHandle } from './ResizeHandle'
import type { DataAction } from './DataTable'
import { Button } from './ui/button'
import { Checkbox } from './ui/checkbox'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './ui/collapsible'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from './ui/dropdown-menu'
import { COMPONENT_SECTION_PART, INSPECTOR_PART } from './Inspector.shared'

export { COMPONENT_SECTION_PART, COMPONENT_SECTION_WORDS, INSPECTOR_PART, INSPECTOR_WORDS } from './Inspector.shared'

export type { DataAction } from './DataTable'

/** The words of an inspector. */
export interface InspectorWords {
    menu: string
    close: string
    resize: string
    copy: string
    copied: string
}

export interface InspectorProps {
    title: ReactNode
    /** The thing's code, under the title in the code face, with a copy button. */
    code?: string
    /** A status line under the header, such as a status chip and the step where the thing stopped. */
    status?: ReactNode
    /** Buttons under the header for the actions on the thing. */
    actions?: ReactNode
    /** Dropdown menu items behind the header's more button. */
    menu?: ReactNode
    /** Called with false when a person closes it. */
    onOpenChange?: (open: boolean) => void
    /** The width in pixels, when the app controls it with `onSizeChange`. */
    size?: number
    onSizeChange?: (size: number) => void
    /** Whether a person can drag the left edge to resize the panel. */
    resizable?: boolean
    minSize?: number
    maxSize?: number
    /** The width that the panel starts at. A double click on the edge returns to it. */
    defaultSize?: number
    /** Keeps the title on one line, cut short with an ellipsis. Without it, the title wraps. */
    singleLine?: boolean
    className?: string
    words?: Partial<InspectorWords>
    children: ReactNode
}

/**
 * The panel beside a list that shows the chosen row. It has a header with the thing's name, and
 * then its code in the code face with a copy button. The thing's actions are below, and then
 * sections with titles. The panel starts level with the top of the list and continues to the bottom
 * of the content.
 *
 * A person can drag its left edge to resize it, and a double click on the edge resets the width.
 * Without `size`, the panel keeps its own width and starts at `defaultSize`. With `size` and
 * `onSizeChange`, the app controls the width. `resizable={false}` keeps it fixed. A long title
 * wraps, and `singleLine` keeps it on one line.
 */
export function Inspector({
    title,
    code,
    status,
    actions,
    menu,
    onOpenChange,
    size,
    onSizeChange,
    resizable = true,
    minSize = 320,
    maxSize = 480,
    defaultSize = 360,
    singleLine = false,
    className,
    words: given,
    children,
}: InspectorProps) {
    const words = useWords(INSPECTOR_PART, given)
    const panel = useRef<HTMLElement>(null)
    const [scroller, setScroller] = useState<HTMLElement | null>(null)
    const stop = useScrollStop(scroller)
    const held = usePanelSize({ size, onSizeChange, rest: defaultSize, fallback: defaultSize, min: minSize, max: maxSize })
    const tool =
        'flex size-7 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-hover hover:text-foreground focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-solid focus-visible:outline-ring'
    return (
        <div className="flex max-w-full shrink-0 self-stretch">
            {resizable && held.changeable && (
                <ResizeHandle
                    target={panel}
                    size={held.size}
                    onSize={held.set}
                    onReset={held.reset}
                    min={minSize}
                    max={maxSize}
                    grows={-1}
                    label={words.resize}
                />
            )}
            <aside
                ref={panel}
                style={{ width: held.style }}
                className={cn(
                    'flex min-h-0 min-w-0 flex-col overflow-hidden rounded-surface border border-border-strong bg-card',
                    className,
                )}
            >
                <header className="flex flex-col gap-3 border-b border-border p-(--density-inspector-pad)">
                    <div className="flex items-start gap-2">
                        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                            <h2
                                title={singleLine && typeof title === 'string' ? title : undefined}
                                className={cn('text-detail-title', singleLine ? 'truncate' : 'text-pretty break-words')}
                            >
                                {title}
                            </h2>
                            {code !== undefined && (
                                <div className="flex items-center gap-1">
                                    <span className="truncate font-mono text-xs text-muted-foreground">{code}</span>
                                    <CopyButton value={code} size="xs" words={{ copy: words.copy, copied: words.copied }} />
                                </div>
                            )}
                        </div>
                        {menu !== undefined && (
                            <DropdownMenu>
                                <DropdownMenuTrigger aria-label={words.menu} title={words.menu} className={tool}>
                                    <MoreHorizontal className="size-4" aria-hidden />
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-44">
                                    {menu}
                                </DropdownMenuContent>
                            </DropdownMenu>
                        )}
                        {onOpenChange !== undefined && (
                            <button
                                type="button"
                                aria-label={words.close}
                                title={words.close}
                                className={tool}
                                onClick={() => onOpenChange(false)}
                            >
                                <X className="size-4" aria-hidden />
                            </button>
                        )}
                    </div>
                    {status !== undefined && (
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">{status}</div>
                    )}
                    {actions !== undefined && <div className="flex flex-wrap gap-2">{actions}</div>}
                </header>
                <div
                    ref={setScroller}
                    tabIndex={stop}
                    className={cn(
                        'flex min-h-0 flex-1 flex-col gap-(--density-inspector-gap) overflow-y-auto p-(--density-inspector-pad)',
                        SCROLL_STOP,
                    )}
                >
                    {children}
                </div>
            </aside>
        </div>
    )
}

export interface InspectorSectionProps {
    title: ReactNode
    children: ReactNode
}

/** One section of an inspector with a title: a small heading over its content. */
export function InspectorSection({ title, children }: InspectorSectionProps) {
    return (
        <section className="flex flex-col gap-3">
            <h3 className="text-xs leading-4 font-semibold text-foreground">{title}</h3>
            {children}
        </section>
    )
}

/** The words of a component section. */
export interface ComponentSectionWords {
    /** The header's more button, which opens `menu`. */
    menu: string
    /** The checkbox that turns the component on and off. */
    enabled: string
}

export interface ComponentSectionProps {
    title: ReactNode
    /** The component's icon, before its title. */
    icon?: ReactNode
    /** Whether the body shows, when the app controls it with `onOpenChange`. */
    open?: boolean
    defaultOpen?: boolean
    onOpenChange?: (open: boolean) => void
    /**
     * Whether the component is on, when the app controls it with `onEnabledChange`. With this prop
     * or its default, the header has a checkbox that turns the component on and off. When the
     * component is off, the body is dimmed.
     */
    enabled?: boolean
    defaultEnabled?: boolean
    onEnabledChange?: (enabled: boolean) => void
    /** The items of the header's more button, in the same form as the `actions` of a tree row. */
    menu?: readonly DataAction[]
    className?: string
    words?: Partial<ComponentSectionWords>
    children: ReactNode
}

/** A header press that lands on a control in it (the box, the menu) is that control's, never a fold. */
function onControl(event: MouseEvent): boolean {
    return event.target instanceof Element && event.target.closest('button, [role="checkbox"], input, a') !== null
}

/**
 * One component of the thing that an inspector shows, such as a light or an audio source. Its
 * header has a chevron that folds the body, the component's icon and title, and a more menu. A
 * press anywhere on the header folds the body, except on the checkbox and the menu.
 *
 * With `enabled` or `defaultEnabled`, the header has a checkbox that turns the component on and
 * off. While it is off, the title is muted and the body is dimmed, but a person can still edit it.
 * The body contains the component's rows, such as `PropertyRow`s.
 */
export function ComponentSection({
    title,
    icon,
    open,
    defaultOpen = true,
    onOpenChange,
    enabled,
    defaultEnabled,
    onEnabledChange,
    menu,
    className,
    words: given,
    children,
}: ComponentSectionProps) {
    const words = useWords(COMPONENT_SECTION_PART, given)
    const titleId = useId()
    const [ownOpen, setOwnOpen] = useState(defaultOpen)
    const [ownEnabled, setOwnEnabled] = useState(defaultEnabled ?? true)
    const shown = open ?? ownOpen
    const toggles = enabled !== undefined || defaultEnabled !== undefined
    const on = !toggles || (enabled ?? ownEnabled)
    const fold = (next: boolean) => {
        if (open === undefined) setOwnOpen(next)
        onOpenChange?.(next)
    }
    const turn = (next: boolean) => {
        if (enabled === undefined) setOwnEnabled(next)
        onEnabledChange?.(next)
    }
    return (
        <Collapsible
            open={shown}
            onOpenChange={fold}
            data-slot="component-section"
            data-enabled={on}
            className={cn('flex flex-col border-b border-border', className)}
        >
            <div
                onClick={(event) => {
                    if (!onControl(event)) fold(!shown)
                }}
                className="flex h-(--density-control) cursor-default items-center gap-1.5 bg-panel-ground pr-1 pl-1 select-none"
            >
                <CollapsibleTrigger
                    aria-labelledby={titleId}
                    className="group/fold flex size-5 shrink-0 items-center justify-center rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid"
                >
                    <ChevronRight
                        className="size-3.5 transition-transform duration-fast group-data-panel-open/fold:rotate-90"
                        aria-hidden
                    />
                </CollapsibleTrigger>
                {toggles && <Checkbox checked={on} onCheckedChange={turn} aria-label={words.enabled} />}
                {icon !== undefined && (
                    <span aria-hidden className="flex shrink-0 items-center text-muted-foreground [&_svg]:size-3.5">
                        {icon}
                    </span>
                )}
                <span
                    id={titleId}
                    className={cn('min-w-0 flex-1 truncate text-xs font-medium', on ? 'text-foreground' : 'text-muted-foreground')}
                >
                    {title}
                </span>
                {menu !== undefined && menu.length > 0 && (
                    <DropdownMenu>
                        <DropdownMenuTrigger
                            render={<Button variant="ghost" size="xs" square aria-label={words.menu} title={words.menu} />}
                        >
                            <MoreHorizontal aria-hidden />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                            {menu.map((action) =>
                                'separator' in action ? (
                                    <DropdownMenuSeparator key={action.id} />
                                ) : (
                                    <DropdownMenuItem
                                        key={action.id}
                                        variant={action.destructive === true ? 'destructive' : 'default'}
                                        disabled={action.disabled}
                                        onClick={action.onSelect}
                                    >
                                        {action.icon}
                                        {action.label}
                                    </DropdownMenuItem>
                                ),
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                )}
            </div>
            <CollapsibleContent className={cn('flex flex-col gap-1 px-2 pt-1.5 pb-2', !on && 'opacity-disabled')}>
                {children}
            </CollapsibleContent>
        </Collapsible>
    )
}
