'use client'

import { ChevronRight, type LucideIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { ConfirmDialog } from './DialogShell'
import { SettingCard } from './SettingCard'
import { SettingRow, type SettingRowLayout } from './SettingRow'
import { Button } from './ui/button'

export { SETTINGS_MESSAGES, SETTINGS_PART, SETTINGS_WORDS, filterSettings, shownSettings } from './settings-parts.shared'

/** One setting in a section: what it is called, what it does, and the control that sets it. */
export interface Setting {
    id: string
    title: string
    description?: string
    /** A line under the description: what the setting needs, or what it changes elsewhere. */
    note?: ReactNode
    /** What stands in the setting's way, such as a folder that is gone, under its words. */
    error?: ReactNode
    control: ReactNode
    /** Where the control sits: `trailing` for a switch or a small button, `below` for a wide control; by the row's width when absent. */
    layout?: SettingRowLayout
    /** Other words the search finds the setting by, never drawn: "logout" for Sign out, "dark" for the scheme. */
    keywords?: readonly string[]
}

/** A page of settings, reached from the navigation. */
export interface SettingsSection {
    id: string
    label: string
    icon?: LucideIcon
    /** The heading over the section's rows; the label when absent. */
    heading?: string
    /** Content above the section's rows: a line on what the whole section is for. */
    lead?: ReactNode
    /** Content under the section's rows: a refusal, a note on where else these settings apply. */
    foot?: ReactNode
    settings: readonly Setting[]
    /**
     * `false` leaves Reset to defaults out while this section shows, for one with nothing to put
     * back (an account, sample data). Only a `section` reset reads it; a reset of every setting shows.
     */
    reset?: boolean
}

/** Sections under a title in the navigation: Preferences, You, This server. */
export interface SettingsGroup {
    id: string
    title?: string
    sections: readonly SettingsSection[]
}

/** The words settings say, in a dialog and on a page alike. */
export interface SettingsWords {
    title: string
    /** The search field's placeholder; the dialog's title already names what it searches. */
    search: string
    /** The search field's accessible name, which says what it searches. */
    searchLabel: string
    clear: string
    noMatch: string
    /** The footer's note, unless the app gives its own `footer`. */
    saved: string
    /** The footer's button that ends the visit: it closes the dialog, or calls a page's `onDone`. */
    done: string
    /** The footer's button that asks to reset. */
    reset: string
    /** The question asked before the shown section is reset, given its label. */
    resetSection: (section: string) => string
    /** The line under that question. */
    resetSectionDetail: (section: string) => string
    /** The question asked before every setting is reset. */
    resetAll: string
    /** The line under that question. */
    resetAllDetail: string
    /** The verb that answers either question. */
    resetConfirm: string
    cancel: string
}

/** What a search leaves of the settings and which section shows: the chosen one, or the first left when it has no match. */
export interface SettingsShown {
    visible: SettingsGroup[]
    sections: SettingsSection[]
    shown: SettingsSection | undefined
}

export interface SettingsNavListProps {
    groups: readonly SettingsGroup[]
    /** The id of the section shown. */
    shown: string | undefined
    onSelect: (id: string) => void
    ground: 'dialog' | 'sidebar' | 'page'
}

/**
 * The sections under their group titles, the shown one marked. `ground` is what they stand on: a
 * dialog's own, where a phone draws them as a list to go into, each a finger tall with a chevron;
 * the rail's, beside a page, where the shown one wears the rail's accent; or a settings page's own,
 * which draws the list to go into where the page (its `@container/settings`) has no room for both.
 */
export function SettingsNavList({ groups, shown, onSelect, ground }: SettingsNavListProps) {
    const dialog = ground === 'dialog'
    const page = ground === 'page'
    return groups.map((group) => (
        <div key={group.id} className="flex flex-col gap-0.5">
            {group.title !== undefined && <div className="px-2 pb-1 text-xs font-medium text-muted-foreground">{group.title}</div>}
            {group.sections.map((section) => {
                const chosen = section.id === shown
                const Icon = section.icon
                return (
                    <button
                        key={section.id}
                        type="button"
                        aria-current={chosen ? 'page' : undefined}
                        className={cn(
                            'flex items-center gap-2.5 rounded-md px-2 text-left text-sm transition-colors outline-none focus-visible:outline-focus focus-visible:outline-ring focus-visible:outline-solid',
                            page
                                ? [
                                      'py-1.5 text-foreground @max-[35rem]/settings:max-md:min-h-finger @min-[35rem]/settings:text-muted-foreground',
                                      chosen
                                          ? '@min-[35rem]/settings:bg-secondary @min-[35rem]/settings:font-medium @min-[35rem]/settings:text-foreground'
                                          : 'hover:bg-hover @min-[35rem]/settings:hover:text-foreground',
                                  ]
                                : dialog
                                  ? [
                                        'text-popover-foreground max-md:min-h-finger md:py-1.5',
                                        chosen
                                            ? 'md:bg-secondary md:font-medium md:text-foreground'
                                            : 'md:text-muted-foreground md:hover:bg-hover md:hover:text-foreground',
                                    ]
                                  : [
                                        'py-1.5',
                                        chosen
                                            ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
                                            : 'text-muted-foreground hover:bg-hover hover:text-foreground',
                                    ],
                        )}
                        onClick={() => onSelect(section.id)}
                    >
                        {Icon !== undefined && <Icon className="size-4 shrink-0" aria-hidden />}
                        <span className="min-w-0 flex-1 truncate">{section.label}</span>
                        {(dialog || page) && (
                            <ChevronRight
                                className={cn('size-4 shrink-0 text-faint', page ? '@min-[35rem]/settings:hidden' : 'md:hidden')}
                                aria-hidden
                            />
                        )}
                    </button>
                )
            })}
        </div>
    ))
}

export interface SettingRowsProps {
    section: SettingsSection
    /** Dense rows gathered on one card, in place of the rows on the ground they stand on. */
    card?: boolean
}

/** A section's settings, one row each, ruled apart, with the section's own lead above and foot under them. */
export function SettingRows({ section, card = false }: SettingRowsProps) {
    const rows = card ? (
        <SettingCard settings={section.settings} />
    ) : (
        <div className="flex flex-col divide-y divide-border">
            {section.settings.map((setting) => (
                <SettingRow
                    key={setting.id}
                    title={setting.title}
                    description={setting.description}
                    note={setting.note}
                    error={setting.error}
                    control={setting.control}
                    layout={setting.layout}
                />
            ))}
        </div>
    )
    if (section.lead === undefined && section.foot === undefined) return rows
    return (
        <div className={cn('flex flex-col', card ? 'gap-2' : 'gap-3')}>
            {section.lead !== undefined && <div className="text-sm text-muted-foreground">{section.lead}</div>}
            {rows}
            {section.foot !== undefined && <div className="text-sm">{section.foot}</div>}
        </div>
    )
}

export interface SettingsResetProps {
    onReset: (section?: string) => void
    /** Resets every setting rather than the shown section. */
    all: boolean
    section: SettingsSection | undefined
    say: SettingsWords
    size?: 'sm' | 'md'
    className?: string
}

/**
 * Reset to defaults and the question it asks before it runs: for the shown section, given its
 * label and id, or for every setting when `all`. The answer calls `onReset` with the section's id,
 * or with nothing for every setting. Nothing is drawn for a section when none is shown, or when the
 * shown one says it has no `reset`.
 */
export function SettingsReset({ onReset, all, section, say, size, className }: SettingsResetProps) {
    const [asking, setAsking] = useState(false)
    if (!all && (section === undefined || section.reset === false)) return null
    const label = section?.label ?? ''
    return (
        <>
            <Button variant="ghost" size={size} className={className} onClick={() => setAsking(true)}>
                {say.reset}
            </Button>
            <ConfirmDialog
                open={asking}
                onOpenChange={setAsking}
                question={all ? say.resetAll : say.resetSection(label)}
                detail={all ? say.resetAllDetail : say.resetSectionDetail(label)}
                confirm={{
                    label: say.resetConfirm,
                    destructive: true,
                    onConfirm: () => {
                        onReset(all ? undefined : section?.id)
                        setAsking(false)
                    },
                }}
                words={{ cancel: say.cancel }}
            />
        </>
    )
}
