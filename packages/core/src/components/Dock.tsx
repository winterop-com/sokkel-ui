'use client'

import { ChevronDown, ChevronUp } from 'lucide-react'
import { useId, useRef, useState, type ComponentProps, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { usePanelSize } from '../hooks/use-panel-size'
import { PaneTabs, paneTabId, type PaneTab } from './PaneTabs'
import { ResizeHandle } from './ResizeHandle'
import { useWords } from '../lib/words'
import { DOCK_PART } from './Dock.shared'

export { DOCK_PART, DOCK_WORDS } from './Dock.shared'

/** The words of a dock. */
export interface DockWords {
    fold: string
    unfold: string
    resize: string
}

export interface DockProps extends Omit<ComponentProps<'section'>, 'title' | 'children' | 'ref' | 'style' | 'defaultValue'> {
    /** The dock's title, in its head bar. With `tabs`, the tabs replace the title. */
    title?: ReactNode
    /** The dock's tabs, each with the content that it shows. The head bar draws them as a pane's tab strip (`PaneTabs`). */
    tabs?: readonly PaneTab[]
    /** The shown tab, when the app controls it with `onValueChange`. */
    value?: string
    /** The tab shown at the start when `value` is not given. The default is the first tab. */
    defaultValue?: string
    onValueChange?: (id: string) => void
    /** With `tabs`: draws the strip's add button. A press on the button calls it. */
    onAdd?: () => void
    /** With `tabs`: closes a closable tab. */
    onRemove?: (id: string) => void
    /** With `tabs`: dropdown menu items for the dock, behind the strip's more button. */
    menu?: ReactNode
    tools?: ReactNode
    /** A row under the head bar that does not scroll with the content. Use it for filters that need more room than the head has. */
    bar?: ReactNode
    open?: boolean
    onOpenChange?: (open: boolean) => void
    /** The CSS height that the dock starts at and returns to, when `defaultSize` is not given. */
    height?: string
    /** The height in pixels, when the app controls it with `onSizeChange`. */
    size?: number
    onSizeChange?: (size: number) => void
    /** Whether a person can drag the top edge to resize the dock. */
    resizable?: boolean
    minSize?: number
    maxSize?: number
    /**
     * The height in pixels that the dock starts at. A double click on the edge returns to it. The
     * default is 256 unless `height` is given.
     */
    defaultSize?: number
    className?: string
    words?: Partial<DockWords>
    /** The content under the head. With `tabs`, it shows while the shown tab has no content of its own. */
    children?: ReactNode
}

/**
 * A panel along the bottom of the content, for a log, a terminal or a result. It has a head bar
 * with the title, tools and a fold control. Its content scrolls under the head bar. When the dock
 * is folded, only the head bar shows.
 *
 * With `tabs`, the head bar is a pane's tab strip at the bottom (`PaneTabs`). The tabs replace the
 * title, and the tools and the fold control are at the strip's end. The content is that of the
 * shown tab, as its tabpanel. Without `value`, the dock keeps the shown tab itself and starts at
 * `defaultValue` or the first tab. With `value` and `onValueChange`, the app controls the shown
 * tab. `onAdd`, `onRemove` and `menu` are those of the strip.
 *
 * While the dock is open, a person can drag its top edge to resize it. A double click on the edge
 * resets the height. Without `size`, the dock keeps its own height. It starts at `defaultSize`, or
 * at `height` when only that is given. With `size` and `onSizeChange`, the app controls the height.
 * `resizable={false}` keeps the height fixed.
 *
 * The head wraps when its tools need more room than one line. `bar` adds a row under the head for
 * filters. The section takes all other props of a section, such as an `aria-label`.
 */
export function Dock({
    title,
    tabs,
    value,
    defaultValue,
    onValueChange,
    onAdd,
    onRemove,
    menu,
    tools,
    bar,
    open = true,
    onOpenChange,
    height,
    size,
    onSizeChange,
    resizable = true,
    minSize = 120,
    maxSize = 640,
    defaultSize,
    className,
    words: given,
    children,
    ...props
}: DockProps) {
    const words = useWords(DOCK_PART, given)
    const dock = useRef<HTMLElement>(null)
    const [own, setOwn] = useState(defaultValue)
    const shown = tabs?.find((tab) => tab.id === (value ?? own)) ?? tabs?.[0]
    const choose = (id: string) => {
        if (value === undefined) setOwn(id)
        onValueChange?.(id)
    }
    const panelId = `${useId()}-panel`
    const held = usePanelSize({
        size,
        onSizeChange,
        rest: defaultSize ?? height ?? 256,
        fallback: 256,
        min: minSize,
        max: maxSize,
    })
    const fold = onOpenChange !== undefined && (
        <button
            type="button"
            aria-label={open ? words.fold : words.unfold}
            title={open ? words.fold : words.unfold}
            aria-expanded={open}
            onClick={() => onOpenChange(!open)}
            className="flex size-(--density-control-sm) items-center justify-center rounded-md text-muted-foreground hover:bg-hover hover:text-foreground"
        >
            {open ? <ChevronDown className="size-4" aria-hidden /> : <ChevronUp className="size-4" aria-hidden />}
        </button>
    )
    return (
        <>
            {open && resizable && held.changeable && (
                <ResizeHandle
                    target={dock}
                    size={held.size}
                    onSize={held.set}
                    onReset={held.reset}
                    min={minSize}
                    max={maxSize}
                    axis="y"
                    grows={-1}
                    label={words.resize}
                />
            )}
            <section
                {...props}
                ref={dock}
                className={cn('flex shrink-0 flex-col border-t border-border-strong bg-sidebar', className)}
                style={open ? { height: held.style } : undefined}
            >
                {tabs === undefined ? (
                    <div className="flex min-h-9 shrink-0 flex-wrap items-center gap-x-2 gap-y-1 border-b border-border px-3 py-1">
                        <h2 className="min-w-0 flex-1 basis-32 truncate text-xs font-medium tracking-wide text-muted-foreground uppercase">
                            {title}
                        </h2>
                        {tools}
                        {fold}
                    </div>
                ) : (
                    <PaneTabs
                        tabs={tabs.map(({ id, label, icon, closable }) => ({ id, label, icon, closable }))}
                        value={shown?.id}
                        onValueChange={choose}
                        onAdd={onAdd}
                        onRemove={onRemove}
                        menu={menu}
                        side="bottom"
                        panelId={panelId}
                        end={
                            tools === undefined && fold === false ? undefined : (
                                <>
                                    {tools}
                                    {fold}
                                </>
                            )
                        }
                    />
                )}
                {open && bar !== undefined && (
                    <div data-slot="dock-bar" className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border px-3 py-1.5">
                        {bar}
                    </div>
                )}
                {open &&
                    (tabs === undefined || shown === undefined ? (
                        <div className="min-h-0 flex-1 overflow-auto">{children}</div>
                    ) : (
                        <div
                            role="tabpanel"
                            id={panelId}
                            aria-labelledby={paneTabId(panelId, shown.id)}
                            className="min-h-0 flex-1 overflow-auto"
                        >
                            {shown.content ?? children}
                        </div>
                    ))}
            </section>
        </>
    )
}
