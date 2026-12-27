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

export { type Setting, type SettingsGroup, type SettingsPart, type SettingsSection, type SettingsWords } from './settings-parts'

/** The words of a settings page. They are those of a settings dialog, from the same messages, without its Close. */
export interface SettingsPageWords extends SettingsWords {
    back: string
}

export interface SettingsPageProps {
    /** The sections under the titles of their groups, as for `SettingsDialog`, so that an app can show the same settings in both. */
    groups: readonly SettingsGroup[]
    /** The id of the selected section. */
    active: string
    onActiveChange: (id: string) => void
    search: string
    onSearchChange: (search: string) => void
    /** What a narrow page shows first: the list of sections, or the selected section. */
    phoneStart?: 'list' | 'section'
    /** The note at the start of the foot, in place of `saved` from the words. */
    footer?: ReactNode
    /** The message that the app could not save the settings, and why. It shows in place of the note. */
    footError?: ReactNode
    /**
     * Adds Reset to defaults at the start of the foot, which asks the user to confirm before it calls
     * this. The callback gets the id of the shown section when `resetScope` is `section`, and nothing
     * when it is `all`. For a `section` reset, a section with `reset: false` does not show the
     * button.
     */
    onReset?: (section?: string) => void
    /** What Reset to defaults resets: the shown section (the default) or every setting. */
    resetScope?: 'section' | 'all'
    /** Adds Done at the end of the foot, which closes the window that the page fills. */
    onDone?: () => void
    /**
     * Adds a head with the title above the page, for a page in its own window. A drag on the head
     * moves the window. With `desktop.trafficLights`, the head leaves space for the window's own
     * buttons.
     */
    head?: boolean
    /** The desktop window that the page fills, as for `Shell`: how its head moves it, and its buttons. */
    desktop?: DesktopWindow
    /** `card` (the default) puts dense rows together on a card. `ruled` puts the rows of a settings dialog on the page itself. */
    rows?: 'ruled' | 'card'
    className?: string
    words?: Partial<SettingsPageWords>
}

/**
 * The settings of an app that fill their space, such as a separate window. It has the sections,
 * search, rows and reset of a settings dialog, but no box and no backdrop. A dialog that fills a
 * small window would be a box in a box. Put the page in a box with a height, such as the window.
 *
 * The rows are dense and together on a card, and they follow the density. With `rows` `ruled`, they
 * are as in the dialog. If the page itself is narrower than 560 pixels, it shows the list of sections
 * or one section, with Back in its head. The width of the window has no effect on this.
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
