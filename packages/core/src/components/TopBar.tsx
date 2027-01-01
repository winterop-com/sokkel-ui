'use client'

import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { useContext, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { shortcutLabel } from '../lib/keys'
import { Link } from './Link'
import { ShellPalette, ShellTrail } from './shell-context'
import { SidebarButton } from './SidebarButton'
import { Kbd } from './ui/kbd'
import { useWords } from '../lib/words'
import { TOP_BAR_PART } from './TopBar.shared'

export { TOP_BAR_PART, TOP_BAR_WORDS } from './TopBar.shared'

/** One step of the trail to the current screen. */
export interface Crumb {
    label: string
    href?: string
    /** Shows the crumb in the code face, as for a code with an address. */
    code?: boolean
}

/** What the last crumb of the trail is: the current screen, or the last screen above it. */
export type TrailEnd = 'current' | 'ancestor'

export interface TopBarProps {
    /**
     * The trail to the current screen. In `top` of `Shell`, the trail that a mounted screen gives with
     * `useShellTrail` shows in its place.
     */
    trail?: readonly Crumb[]
    /**
     * What the last crumb is.
     *
     * - `current` (the default): the last crumb is the current screen, as plain text with a mark for
     *   the page. On a phone, it is the only crumb that shows.
     * - `ancestor`: the trail has only the screens above the current one, because the screen's own
     *   heading names it. Every crumb with an `href` is a link, and a chevron follows the last. On a
     *   phone, only the last crumb shows, as the way back, after a chevron that points back.
     */
    trailEnds?: TrailEnd
    /**
     * The sidebar button at the start of the bar, before the trail, for a frame without a rail, such
     * as an editor. `open` tells whether the sidebar shows, and a press asks for the other state. An
     * example is the left pane of a `DockLayout` with `toggleOutside={['left']}`. Mod+B presses the
     * button, as in `Rail`. Do not use it beside a rail, which has the button itself. Below `md`, the
     * button does not show.
     */
    sidebar?: { open: boolean; onOpenChange: (open: boolean) => void }
    /** The app's mark before the trail, for a screen without `Shell` (`AppBar`). An editor does not use it. */
    mark?: ReactNode
    /**
     * Opens the command palette from the button at the end of the bar. In a `Shell` with a `palette`,
     * the button opens the shell's palette. Without both, there is no button.
     */
    onSearch?: () => void
    /**
     * Whether the button of the palette shows. The default is true. `false` leaves it out, also in a
     * `Shell` with a `palette`. Use it for a sample of a top bar inside a page that has its own.
     */
    palette?: boolean
    /**
     * A search field at the start of the bar, before the trail. An example is `SearchField`, or
     * `Search` with its results under it, and `/` moves the focus to it. The button of the palette
     * stays at the end of the bar. On a phone, where that button is an icon, the field leaves space for
     * it.
     */
    search?: ReactNode
    /**
     * The keys that open the palette, shown in its button. They show only when they are bound. Give
     * them here if the app binds them itself. In a `Shell` with the palette, they come from
     * `shortcutLabel('k')` (⌘K on a Mac, Ctrl K on other systems).
     */
    shortcut?: string
    actions?: ReactNode
    /**
     * The content in the middle of the bar, such as play controls or a mode switch. It is in the center
     * of the bar for any content at the start and end. That is the center of the window where the bar
     * has its full width. Below `md`, it is centered in a separate row under them.
     */
    center?: ReactNode
    words?: Partial<TopBarWords>
}

/** The words of a top bar. */
export interface TopBarWords {
    /** The button of the palette, where there is no search field beside it. */
    search: string
    /** The button of the palette beside a search field. */
    palette: string
    trail: string
    /** The sidebar button while the sidebar is open. */
    hideSidebar: string
    /** The sidebar button while the sidebar is closed. */
    showSidebar: string
}

/** A crumb that leads back up: quiet until the pointer is over it, and the button's own focus look on keyboard focus. */
const CRUMB_LINK =
    'rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid'

/**
 * The content of the shell's top bar. A search field and the trail to the current screen are at the
 * left. The button that opens the command palette and the actions of the screen are at the right. The
 * field is first, so that it stays in the same place on every screen. On a phone, the trail shows only
 * its last step, and the button of the palette becomes an icon with the size for a finger.
 *
 * With `trailEnds="ancestor"`, the trail has only the screens above the current one, and every crumb is
 * a link. On a phone, its last crumb is the way back. `sidebar` puts the sidebar button first in a
 * frame without a rail. For a screen without `Shell`, use `AppBar`, which is the bar itself. As `top` of `Shell`,
 * it shows the trail that a mounted screen gives with `useShellTrail` in place of its own. It keeps its
 * search, palette button and actions.
 */
export function TopBar({
    trail: ownTrail = [],
    trailEnds: ownEnds = 'current',
    sidebar,
    mark,
    onSearch,
    palette = true,
    search: field,
    shortcut: shortcutGiven,
    actions,
    center,
    words: given,
}: TopBarProps) {
    const words = useWords(TOP_BAR_PART, given)
    const stated = useContext(ShellTrail)
    const trail = stated?.trail ?? ownTrail
    const trailEnds = stated === undefined ? ownEnds : (stated.ends ?? 'current')
    const shellPalette = useContext(ShellPalette)
    const search = palette ? (onSearch ?? shellPalette) : undefined
    const shortcut = shortcutGiven ?? (shellPalette === undefined ? undefined : shortcutLabel('k'))
    const start = (
        <>
            {sidebar !== undefined && (
                <SidebarButton
                    open={sidebar.open}
                    onOpenChange={sidebar.onOpenChange}
                    label={sidebar.open ? words.hideSidebar : words.showSidebar}
                    className="-me-1 max-md:hidden"
                />
            )}
            {mark !== undefined && (
                <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
                    {mark}
                </span>
            )}
            {field !== undefined && (
                <div className={cn('w-56 max-w-80 min-w-0 shrink lg:w-64', search !== undefined && 'max-md:hidden')}>{field}</div>
            )}
            {trail.length > 0 && (
                <nav aria-label={words.trail} className="min-w-0 flex-1">
                    {/* The line fills from the last crumb back, so the first ones go to a line that is not shown when there is no room. The order in the page stays. */}
                    <ol
                        className="-m-1 flex h-7 flex-row-reverse flex-wrap content-start justify-end gap-x-1 gap-y-2 overflow-hidden p-1 text-sm"
                        onBlur={(event) => {
                            // a crumb with the focus comes into view, and the first line comes back after it
                            event.currentTarget.scrollTop = 0
                        }}
                    >
                        {trail.map((crumb, index) => {
                            const last = index === trail.length - 1
                            const current = last && trailEnds === 'current'
                            const face = cn('truncate', crumb.code === true && 'font-mono')
                            return (
                                <li
                                    key={`${crumb.label}-${index}`}
                                    style={{ order: trail.length - index }}
                                    // The screens above give way first, down to a letter or two, but a short one stays whole. The last crumb keeps 96.
                                    className={cn(
                                        'flex items-center gap-1',
                                        last
                                            ? 'max-w-max min-w-0 grow-[99999] basis-24'
                                            : crumb.label.length < 7
                                              ? 'shrink-0'
                                              : 'max-w-max min-w-10.5 grow basis-10.5',
                                        !last && 'max-md:hidden',
                                    )}
                                >
                                    {last && trailEnds === 'ancestor' && crumb.href !== undefined && (
                                        <ChevronLeft aria-hidden className="-mr-0.5 size-4 shrink-0 text-faint md:hidden" />
                                    )}
                                    {current || crumb.href === undefined ? (
                                        <span
                                            aria-current={current ? 'page' : undefined}
                                            className={cn(face, current ? 'font-medium' : 'text-muted-foreground')}
                                        >
                                            {crumb.label}
                                        </span>
                                    ) : (
                                        <Link href={crumb.href} className={cn(face, CRUMB_LINK)}>
                                            {crumb.label}
                                        </Link>
                                    )}
                                    {!current && <ChevronRight aria-hidden className="hidden size-3.5 shrink-0 text-faint md:block" />}
                                </li>
                            )
                        })}
                    </ol>
                </nav>
            )}
            {trail.length === 0 && <div className="flex-1" />}
        </>
    )
    const end = (
        <>
            {search !== undefined && (
                <button
                    type="button"
                    onClick={search}
                    aria-label={field === undefined ? words.search : words.palette}
                    title={field === undefined ? undefined : words.palette}
                    className={cn(
                        'flex h-(--density-control) shrink-0 items-center gap-2 rounded-control border border-border bg-field px-2.5 text-sm text-muted-foreground outline-none hover:border-border-strong hover:text-foreground focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid max-md:size-finger max-md:justify-center max-md:border-transparent max-md:bg-transparent max-md:px-0 max-md:focus-visible:outline-offset-focus-inset',
                        field === undefined ? 'md:w-56' : 'md:px-2',
                    )}
                >
                    <Search className={cn('size-4 shrink-0', field !== undefined && shortcut !== undefined && 'md:hidden')} aria-hidden />
                    {field === undefined && <span className="flex-1 text-left max-md:hidden">{words.search}</span>}
                    {shortcut !== undefined &&
                        (field === undefined ? (
                            <Kbd aria-hidden className="max-md:hidden">
                                {shortcut}
                            </Kbd>
                        ) : (
                            <kbd aria-hidden className="font-mono text-xs max-md:hidden">
                                {shortcut}
                            </kbd>
                        ))}
                </button>
            )}
            {actions !== undefined && <div className="flex shrink-0 items-center gap-1.5">{actions}</div>}
        </>
    )
    if (center === undefined || center === null || center === false)
        return (
            <div className="flex h-full min-w-0 flex-1 items-center gap-3">
                {start}
                {end}
            </div>
        )
    // From md three columns, the outer two of one share, so the middle stands at the bar's center;
    // below it the middle wraps to a row of its own under the start and the end.
    return (
        <div className="flex h-full min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1 max-md:py-1 md:grid md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
            <div className="flex min-w-0 flex-1 items-center gap-3">{start}</div>
            <div
                data-slot="top-bar-center"
                className="flex shrink-0 items-center justify-center gap-1.5 max-md:order-last max-md:basis-full"
            >
                {center}
            </div>
            <div className="flex min-w-0 items-center justify-end gap-3">{end}</div>
        </div>
    )
}
