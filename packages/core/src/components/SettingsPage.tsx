'use client'

import { ChevronLeft } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { useTrafficLights, type DesktopWindow } from '../lib/desktop'
import { trafficLightsStyle, windowPressHandler } from '../lib/desktop.shared'
import { useWords } from '../lib/words'
import { IconButton } from './IconButton'
import { SearchField } from './SearchField'
import { SettingRows, SettingsNavList, SettingsReset, type SettingsGroup, type SettingsWords } from './settings-parts'
import { shownSettings } from './settings-parts.shared'
import { SETTINGS_DIALOG_PART } from './SettingsDialog.shared'
import { Button } from './ui/button'

export { type Setting, type SettingsGroup, type SettingsSection, type SettingsWords } from './settings-parts'

/** The words a settings page says: a settings dialog's, from the same messages, without its Close. */
export interface SettingsPageWords extends SettingsWords {
    back: string
}

export interface SettingsPageProps {
    /** The sections under their group titles, as `SettingsDialog` takes them, so an app shows the same settings either way. */
    groups: readonly SettingsGroup[]
    /** The id of the chosen section. */
    active: string
    onActiveChange: (id: string) => void
    search: string
    onSearchChange: (search: string) => void
    /** Which of the two a narrow page opens on: the list of sections, or the chosen section. */
    phoneStart?: 'list' | 'section'
    /** The note at the start of the foot, in place of the words' `saved`. */
    footer?: ReactNode
    /** In the note's place: that the settings could not be kept, and why. */
    footError?: ReactNode
    /**
     * Adds Reset to defaults at the start of the foot, which asks once more before it calls this. It
     * is given the shown section's id when `resetScope` is `section`, and nothing when it is `all`.
     * A section with `reset: false` shows none while it is the shown one, under a `section` reset.
     */
    onReset?: (section?: string) => void
    /** What Reset to defaults puts back: the shown section (the default) or every setting. */
    resetScope?: 'section' | 'all'
    /** Adds Done at the foot's end, which closes the window the page fills. */
    onDone?: () => void
    /**
     * A head with the title over the page, for a window of its own: the window is moved by it, and
     * with `desktop.trafficLights` it leaves room for the window's own buttons.
     */
    head?: boolean
    /** The desktop window the page fills, as `Shell` takes it: how its head moves it, and its buttons. */
    desktop?: DesktopWindow
    /** `card` (the default) gathers dense rows on a card; `ruled` draws a settings dialog's rows on the page itself. */
    rows?: 'ruled' | 'card'
    className?: string
    words?: Partial<SettingsPageWords>
}

/**
 * An app's settings filling the room they are given, such as a window of their own: a settings
 * dialog's sections, search, rows and reset with no box and no backdrop, as a dialog that fills a
 * small window is a box in a box. Give it a box with a height, such as the window.
 *
 * The rows are dense and gathered on a card, and follow the density; `rows` `ruled` gives them as the
 * dialog has them. Under 560 pixels of its own width, whatever the window's, the page shows the list
 * of sections or one section, with Back in its head.
 */
export function SettingsPage({
    groups,
    active,
    onActiveChange,
    search,
    onSearchChange,
    phoneStart = 'list',
    footer,
    footError,
    onReset,
    resetScope = 'section',
    onDone,
    head = false,
    desktop,
    rows = 'card',
    className,
    words,
}: SettingsPageProps) {
    const say = useWords(SETTINGS_DIALOG_PART, words)
    const [view, setView] = useState(phoneStart)
    const nav = useRef<HTMLElement | null>(null)
    const pane = useRef<HTMLDivElement | null>(null)
    const lights = useTrafficLights(desktop) && head
    const { visible, shown } = shownSettings(groups, search, active)
    const inSection = view === 'section'
    const all = resetScope === 'all'
    // In a narrow page the entry or the Back pressed goes out of sight, so the focus goes with the view.
    const went = useRef(false)
    useLayoutEffect(() => {
        if (!went.current) return
        went.current = false
        const [seen, gone] = view === 'section' ? [pane.current, nav.current] : [nav.current, pane.current]
        if (gone !== null && getComputedStyle(gone).display === 'none') seen?.focus()
    }, [view])
    const go = (next: 'list' | 'section') => {
        went.current = next !== view
        setView(next)
    }

    return (
        <div
            data-slot="settings-page"
            style={trafficLightsStyle(desktop)}
            onMouseDown={windowPressHandler(desktop)}
            className={cn(
                '@container/settings flex size-full min-h-0 flex-col overflow-hidden bg-background text-sm text-foreground',
                className,
            )}
        >
            {(head || inSection) && (
                <div
                    data-window-drag={head && desktop !== undefined ? '' : undefined}
                    className={cn(
                        'flex h-12 shrink-0 items-center gap-1 border-b border-border px-4',
                        !head && '@min-[35rem]/settings:hidden',
                        inSection && '@max-[35rem]/settings:pl-2',
                        lights && 'pl-(--spacing-traffic-lights) @max-[35rem]/settings:pl-(--spacing-traffic-lights)',
                    )}
                >
                    {inSection && (
                        <IconButton label={say.back} className="@min-[35rem]/settings:hidden" onClick={() => go('list')}>
                            <ChevronLeft aria-hidden />
                        </IconButton>
                    )}
                    <h1 className="min-w-0 truncate text-detail-title">{say.title}</h1>
                </div>
            )}
            <div className="flex min-h-0 flex-1">
                <nav
                    ref={nav}
                    tabIndex={-1}
                    aria-label={say.title}
                    className={cn(
                        'flex w-full flex-col gap-4 overflow-y-auto p-3 outline-none @min-[35rem]/settings:w-56 @min-[35rem]/settings:shrink-0 @min-[35rem]/settings:border-r @min-[35rem]/settings:border-border',
                        inSection && '@max-[35rem]/settings:hidden',
                    )}
                >
                    <SearchField
                        value={search}
                        onValueChange={onSearchChange}
                        placeholder={say.search}
                        label={say.searchLabel}
                        shortcut={false}
                        words={{ clear: say.clear }}
                    />
                    <SettingsNavList
                        groups={visible}
                        shown={shown?.id}
                        ground="page"
                        onSelect={(id) => {
                            onActiveChange(id)
                            go('section')
                        }}
                    />
                    {visible.length === 0 && (
                        <p className="px-2 text-sm text-muted-foreground @min-[35rem]/settings:hidden">{say.noMatch}</p>
                    )}
                </nav>
                <div
                    key={shown?.id}
                    ref={pane}
                    tabIndex={-1}
                    className={cn(
                        'min-w-0 flex-1 overflow-y-auto px-4 py-5 outline-none @min-[35rem]/settings:px-8',
                        !inSection && '@max-[35rem]/settings:hidden',
                    )}
                >
                    {shown === undefined ? (
                        <p className="text-sm text-muted-foreground">{say.noMatch}</p>
                    ) : (
                        <section className={cn('flex flex-col', rows === 'card' && 'gap-2')}>
                            <h2 className={cn('text-detail-title', rows === 'ruled' && 'pb-1')}>{shown.heading ?? shown.label}</h2>
                            <SettingRows section={shown} card={rows === 'card'} />
                        </section>
                    )}
                </div>
            </div>
            <div className="flex shrink-0 items-center gap-2 border-t border-border px-4 py-(--density-panel-pad)">
                {onReset !== undefined && (
                    <SettingsReset
                        onReset={onReset}
                        all={all}
                        section={shown}
                        say={say}
                        className={cn(!all && !inSection && '@max-[35rem]/settings:hidden')}
                    />
                )}
                {footError === undefined || footError === null || footError === false ? (
                    <div role="status" className="min-w-0 flex-1 text-xs text-muted-foreground">
                        {footer ?? say.saved}
                    </div>
                ) : (
                    <div role="alert" className="min-w-0 flex-1 text-xs text-critical-ink">
                        {footError}
                    </div>
                )}
                {onDone !== undefined && <Button onClick={onDone}>{say.done}</Button>}
            </div>
        </div>
    )
}
