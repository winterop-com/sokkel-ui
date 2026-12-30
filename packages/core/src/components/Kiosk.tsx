'use client'

import { useState, type KeyboardEvent, type ReactNode } from 'react'

import { useScrollStop } from '../hooks/use-scroll-stop'
import { SCROLL_STOP } from '../hooks/use-scroll-stop.shared'
import { cn } from '../lib/cn'
import { pressPlace } from '../lib/shortcuts'

/**
 * How the kiosk sizes its type. `page` uses the size of a page. `room` uses the size of the screen,
 * for a wall that people read from across a room.
 */
export type KioskScale = 'page' | 'room'

/** The aside's width beside the stage: 16rem, 20rem or 24rem. */
export type KioskAsideWidth = 'sm' | 'md' | 'lg'

/** The stage and the aside side by side from a room 48rem wide, the aside at its width. */
const BESIDE: Record<KioskAsideWidth, string> = {
    sm: '@3xl:grid-cols-[minmax(0,1fr)_16rem]',
    md: '@3xl:grid-cols-[minmax(0,1fr)_20rem]',
    lg: '@3xl:grid-cols-[minmax(0,1fr)_24rem]',
}

export interface KioskProps {
    /** The app's mark, before the title. */
    mark?: ReactNode
    /** What the wall shows. */
    title: ReactNode
    /** The time, in large tabular numerals at the end of the head. */
    clock?: ReactNode
    /** Quiet buttons at the end of the head, before the clock, such as one to leave the wall or to go to full screen. */
    actions?: ReactNode
    /** A row of counters under the head, each a `Stat`. The row has as many as fit, and it wraps in a narrow room. */
    figures?: ReactNode
    /** The stage, which takes all the available room. Its content, such as a map, fills it. */
    children: ReactNode
    /** Content beside the stage in a wide room, which scrolls by itself. In a narrow room, it is under the stage. */
    aside?: ReactNode
    /** The aside's width beside the stage: 16rem (`sm`), 20rem (`md`, the default) or 24rem (`lg`). */
    asideWidth?: KioskAsideWidth
    /** A strip along the bottom, such as an alert ticker. It stays in sight while the rest of the frame scrolls. */
    foot?: ReactNode
    /**
     * `room` sets the page's root type size from the screen while the kiosk shows, and thus all
     * sizes and spaces in rem. The size is 20px at 1920 by 1080 and 40px at 3840 by 2160. It uses
     * the smaller of the width's and the height's share, and is never below the browser's own size.
     * Thus one layout fills a full HD screen and a 4K screen in the same way. `page`, the default,
     * does not change the page's type size.
     */
    scale?: KioskScale
    /** Names the region for a screen reader. */
    label?: string
    className?: string
}

/** The keys that scroll the frame, or the aside, where the focused stop does not take them. */
const SCROLL_KEYS = new Set(['PageUp', 'PageDown', 'Home', 'End'])

/** A page's step: the room's height less an eighth, so a line of the last page stays in sight, as a browser pages. */
const PAGE = 7 / 8

const overflows = (element: HTMLElement | null): element is HTMLElement => element !== null && element.scrollHeight > element.clientHeight

/**
 * Scrolls on PageUp, PageDown, Home and End where the focused stop does not take the key: the aside
 * while focus is in it beside the stage, else the frame, else the aside while the frame fits its room.
 */
function scrollOnKeys(event: KeyboardEvent<HTMLElement>) {
    if (event.defaultPrevented || !SCROLL_KEYS.has(event.key) || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    if (pressPlace(event.target, event.key).field) return
    const frame = event.currentTarget
    const aside = frame.querySelector<HTMLElement>('[data-slot="kiosk-aside"]')
    const inAside = aside !== null && aside.contains(event.target as Node)
    const scroller = [inAside ? aside : null, frame, aside].find(overflows)
    if (scroller === undefined) return
    event.preventDefault()
    if (event.key === 'Home') scroller.scrollTop = 0
    else if (event.key === 'End') scroller.scrollTop = scroller.scrollHeight
    else scroller.scrollTop += (event.key === 'PageDown' ? 1 : -1) * Math.round(scroller.clientHeight * PAGE)
}

/**
 * The frame of a wall or kiosk view, for a screen on a wall with nobody at a keyboard. It has no
 * rail and no top bar. It has a head with the mark, the title, quiet actions and a large clock.
 * Below are a row of counters, the stage with an aside beside it, and a strip along the bottom. The
 * frame fills its given height with the app's background, and the stage takes all the room that is
 * left.
 *
 * In a room narrower than 48rem, all the parts are in one column. The stage keeps a height of
 * 18rem, and the frame scrolls down, never sideways. The frame also scrolls in a room that is too
 * short for all its parts. The strip stays in sight at the frame's foot while the rest scrolls
 * under it.
 *
 * Nobody uses a pointer at a wall, so PageUp, PageDown, Home and End scroll the frame. While the
 * focus is in the aside, they scroll the aside. They do nothing here when the element with the
 * focus uses the key itself.
 */
export function Kiosk({
    mark,
    title,
    clock,
    actions,
    figures,
    children,
    aside,
    asideWidth = 'md',
    foot,
    scale = 'page',
    label,
    className,
}: KioskProps) {
    const [scroller, setScroller] = useState<HTMLElement | null>(null)
    const stop = useScrollStop(scroller)
    return (
        <section
            aria-label={label}
            data-slot="kiosk"
            data-kiosk-scale={scale === 'room' ? 'room' : undefined}
            onKeyDown={scrollOnKeys}
            className={cn(
                '@container flex h-full min-h-0 min-w-0 flex-col overflow-x-hidden overflow-y-auto bg-background text-foreground',
                className,
            )}
        >
            <div className="flex min-w-0 shrink-0 grow flex-col gap-3 p-3 @3xl:gap-4 @3xl:p-4">
                <header data-slot="kiosk-head" className="flex min-w-0 shrink-0 flex-wrap items-center gap-x-3 gap-y-1">
                    {mark !== undefined && <span className="flex shrink-0 items-center">{mark}</span>}
                    <h1 className="min-w-0 flex-1 truncate text-page-title">{title}</h1>
                    {actions !== undefined && (
                        <div data-slot="kiosk-actions" className="flex shrink-0 items-center gap-1 text-muted-foreground">
                            {actions}
                        </div>
                    )}
                    {clock !== undefined && (
                        <span
                            data-slot="kiosk-clock"
                            className="shrink-0 text-page font-semibold whitespace-nowrap tabular-nums @3xl:text-statistic"
                        >
                            {clock}
                        </span>
                    )}
                </header>
                {figures !== undefined && (
                    <div
                        data-slot="kiosk-figures"
                        style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(9rem, 100%), 1fr))' }}
                        className="grid min-w-0 shrink-0 gap-3 [:where(&>*)]:min-w-0"
                    >
                        {figures}
                    </div>
                )}
                <div
                    data-slot="kiosk-body"
                    className={cn(
                        'grid min-w-0 grow grid-cols-1 gap-3 @3xl:min-h-72 @3xl:basis-0 @3xl:grid-rows-[minmax(0,1fr)] @3xl:gap-4',
                        aside === undefined ? 'grid-rows-[minmax(18rem,1fr)]' : ['grid-rows-[minmax(18rem,1fr)_auto]', BESIDE[asideWidth]],
                    )}
                >
                    <div data-slot="kiosk-stage" className="relative min-h-0 min-w-0">
                        <div className="absolute inset-0 flex flex-col *:min-h-0 *:flex-1">{children}</div>
                    </div>
                    {aside !== undefined && (
                        <aside
                            ref={setScroller}
                            tabIndex={stop}
                            data-slot="kiosk-aside"
                            className={cn('min-h-0 min-w-0 @3xl:overflow-y-auto', SCROLL_STOP)}
                        >
                            {aside}
                        </aside>
                    )}
                </div>
                {foot !== undefined && (
                    // Held at the frame's foot while the rest scrolls, on the frame's ground over its gap and its padding.
                    <footer
                        data-slot="kiosk-foot"
                        className="sticky bottom-0 z-10 -mx-3 -mt-3 -mb-3 min-w-0 shrink-0 bg-background px-3 pt-3 pb-3 @3xl:-mx-4 @3xl:-mt-4 @3xl:-mb-4 @3xl:px-4 @3xl:pt-4 @3xl:pb-4"
                    >
                        {foot}
                    </footer>
                )}
            </div>
        </section>
    )
}
