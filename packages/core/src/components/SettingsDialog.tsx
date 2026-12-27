'use client'

import { ChevronLeft, XIcon } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { NESTED, SHEET } from './DialogShell.shared'
import { IconButton } from './IconButton'
import { SearchField } from './SearchField'
import { SettingRows, SettingsNavList, SettingsReset, type SettingsGroup, type SettingsWords } from './settings-parts'
import { shownSettings } from './settings-parts.shared'
import { Button } from './ui/button'
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogTitle } from './ui/dialog'
import { useWords } from '../lib/words'
import { SETTINGS_DIALOG_PART } from './SettingsDialog.shared'

export { SETTINGS_DIALOG_PART, SETTINGS_DIALOG_WORDS, filterSettings } from './SettingsDialog.shared'

export { type Setting, type SettingsGroup, type SettingsPart, type SettingsSection, type SettingsWords } from './settings-parts'

/** The words of a settings dialog. */
export interface SettingsDialogWords extends SettingsWords {
    close: string
    back: string
}

export interface SettingsDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    groups: readonly SettingsGroup[]
    /** The id of the selected section. */
    active: string
    onActiveChange: (id: string) => void
    search: string
    onSearchChange: (search: string) => void
    phoneStart?: 'list' | 'section'
    /** The note at the start of the footer, in place of `saved` from the words: when the settings were last saved, or how they sync. */
    footer?: ReactNode
    /**
     * Adds Reset to defaults at the start of the footer, which asks the user to confirm before it
     * calls this. The callback gets the id of the shown section when `resetScope` is `section`, and
     * nothing when it is `all`. For a `section` reset, a section with `reset: false` does not show the
     * button.
     */
    onReset?: (section?: string) => void
    /** What Reset to defaults resets: the shown section (the default) or every setting. */
    resetScope?: 'section' | 'all'
    words?: Partial<SettingsDialogWords>
}

/**
 * A large dialog for settings, with the navigation on the left and the rows of the selected section on
 * the right. The navigation has a search over every setting at its top, and the sections under the
 * titles of their groups. The rows scroll separately.
 *
 * A search shows only the rows whose title, description or `keywords` match, or whose section name
 * matches. The navigation shows only the sections that still have a row. If the selected section has
 * no rows left, the dialog shows the first section that has some.
 *
 * A footer under both does not scroll. Its text tells that the app keeps each change when the user
 * makes it, or is the app's own `footer`. Done at its end closes the dialog. `onReset` adds Reset to
 * defaults at the start of the footer, for the shown section or for every setting. It asks the user to
 * confirm before it runs.
 *
 * Below `md` (768), on a phone or a foldable, the dialog fills the screen and the navigation is a
 * list. The user selects a section to see its rows, and a back button returns to the list.
 * `phoneStart` sets which of the two shows first. The footer stays at the foot of the screen, above
 * the home indicator. The reset of a section shows only inside the section.
 */
export function SettingsDialog({
    open,
    onOpenChange,
    groups,
    active,
    onActiveChange,
    search,
    onSearchChange,
    phoneStart = 'list',
    footer,
    onReset,
    resetScope = 'section',
    words,
}: SettingsDialogProps) {
    const say = useWords(SETTINGS_DIALOG_PART, words)
    const [phoneView, setPhoneView] = useState(phoneStart)
    const nav = useRef<HTMLElement | null>(null)
    const pane = useRef<HTMLDivElement | null>(null)
    const { visible, shown } = shownSettings(groups, search, active)
    const inSection = phoneView === 'section'
    const all = resetScope === 'all'

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                showCloseButton={false}
                initialFocus={() => {
                    // A wide screen starts in the search; a phone starts on the pane in view, so no keyboard rises.
                    if (window.matchMedia('(min-width: 48rem)').matches) return nav.current?.querySelector('input') ?? true
                    return (phoneView === 'section' ? pane.current : nav.current) ?? true
                }}
                className={cn('flex h-[min(44rem,calc(100svh-4rem))] flex-col gap-0 overflow-hidden p-0 md:max-w-4xl', NESTED, SHEET)}
            >
                <div className="flex h-12 shrink-0 items-center gap-1 border-b border-border px-4 max-md:pl-2">
                    {inSection && (
                        <IconButton label={say.back} className="md:hidden" onClick={() => setPhoneView('list')}>
                            <ChevronLeft aria-hidden />
                        </IconButton>
                    )}
                    <DialogTitle className={cn('flex-1', !inSection && 'max-md:pl-2')}>{say.title}</DialogTitle>
                    <DialogClose render={<Button variant="ghost" size="sm" square aria-label={say.close} title={say.close} />}>
                        <XIcon aria-hidden />
                    </DialogClose>
                </div>
                <div className="flex min-h-0 flex-1">
                    <nav
                        ref={nav}
                        tabIndex={-1}
                        aria-label={say.title}
                        className={cn(
                            'flex w-full flex-col gap-4 overflow-y-auto p-3 outline-none md:w-56 md:shrink-0 md:border-r md:border-border',
                            inSection && 'max-md:hidden',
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
                            ground="dialog"
                            onSelect={(id) => {
                                onActiveChange(id)
                                setPhoneView('section')
                            }}
                        />
                        {visible.length === 0 && <p className="px-2 text-sm text-muted-foreground md:hidden">{say.noMatch}</p>}
                    </nav>
                    <div
                        key={shown?.id}
                        ref={pane}
                        tabIndex={-1}
                        className={cn('min-w-0 flex-1 overflow-y-auto px-4 py-5 outline-none md:px-8', !inSection && 'max-md:hidden')}
                    >
                        {shown === undefined ? (
                            <p className="text-sm text-muted-foreground">{say.noMatch}</p>
                        ) : (
                            <section className="flex flex-col">
                                <h2 className="pb-1 text-detail-title">{shown.heading ?? shown.label}</h2>
                                <SettingRows section={shown} />
                            </section>
                        )}
                    </div>
                </div>
                <DialogFooter className="m-0 shrink-0 flex-nowrap max-md:rounded-none max-md:pb-[calc(--spacing(4)+env(safe-area-inset-bottom))]">
                    {onReset !== undefined && (
                        <SettingsReset
                            onReset={onReset}
                            all={all}
                            section={shown}
                            say={say}
                            className={cn(!all && !inSection && 'max-md:hidden')}
                        />
                    )}
                    <div role="status" className="min-w-0 flex-1 text-xs text-muted-foreground">
                        {footer ?? say.saved}
                    </div>
                    <DialogClose render={<Button />}>{say.done}</DialogClose>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
