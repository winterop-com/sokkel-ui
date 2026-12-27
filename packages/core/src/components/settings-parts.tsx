'use client'

import { ChevronRight, type LucideIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { ConfirmDialog } from './DialogShell'
import { SettingCard } from './SettingCard'
import { SettingRow, type SettingRowLayout } from './SettingRow'
import { Button } from './ui/button'

export { SETTINGS_MESSAGES, SETTINGS_PART, SETTINGS_WORDS, filterSettings, shownSettings } from './settings-parts.shared'

/** One setting in a section: its name, what it does, and its control. */
export interface Setting {
    id: string
    title: string
    description?: string
    /** A line under the description: what the setting needs, or what it changes in other places. */
    note?: ReactNode
    /** The problem that blocks the setting, such as a folder that does not exist, under its words. */
    error?: ReactNode
    control: ReactNode
    /**
     * The place of the control: `trailing` for a switch or a small button, `below` for a wide control.
     * The default depends on the width of the row.
     */
    layout?: SettingRowLayout
    /** Other words with which the search finds the setting: "logout" for Sign out, "dark" for the scheme. They never show. */
    keywords?: readonly string[]
}

/** More settings of a section, under a title of their own. */
export interface SettingsPart {
    id: string
    title: string
    settings: readonly Setting[]
}

/** A page of settings, which the user opens from the navigation. */
export interface SettingsSection {
    id: string
    label: string
    icon?: LucideIcon
    /** The heading above the rows of the section. The default is the label. */
    heading?: string
    /** Content above the rows of the section: a line that tells what the full section is for. */
    lead?: ReactNode
    /** Content under the rows of the section: a refusal, or a note about other places where these settings apply. */
    foot?: ReactNode
    settings: readonly Setting[]
    /**
     * Parts that divide a long section, each under its own title, after `settings`. If a section has
     * parts only, give it an empty `settings`. A part without settings does not show.
     */
    parts?: readonly SettingsPart[]
    /**
     * With `false`, Reset to defaults does not show while this section shows. Use it for a section
     * with nothing to reset (an account, sample data). It applies only to a reset of a `section`. A
     * reset of every setting still shows.
     */
    reset?: boolean
}

/** Sections under one title in the navigation: Preferences, You, This server. */
export interface SettingsGroup {
    id: string
    title?: string
    sections: readonly SettingsSection[]
}

/** The words of settings, in a dialog and on a page. */
export interface SettingsWords {
    title: string
    /** The placeholder of the search field. The title of the dialog already names what it searches. */
    search: string
    /** The accessible name of the search field, which tells what it searches. */
    searchLabel: string
    clear: string
    noMatch: string
    /** The note in the footer, when the app gives no `footer`. */
    saved: string
    /** The last button of the footer. It closes the dialog, or calls `onDone` of a page. */
    done: string
    /** The button in the footer that starts a reset. */
    reset: string
    /** The question before a reset of the shown section. It gets the section's label. */
    resetSection: (section: string) => string
    /** The line under that question. */
    resetSectionDetail: (section: string) => string
    /** The question before a reset of every setting. */
    resetAll: string
    /** The line under that question. */
    resetAllDetail: string
    /** The confirm button for both questions. */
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

/** Settings one row each: on one card, or on the ground they stand on with rules between them. */
function Rows({ settings, card }: { settings: readonly Setting[]; card: boolean }) {
    if (card) return <SettingCard settings={settings} />
    return (
        <div className="flex flex-col divide-y divide-border">
            {settings.map((setting) => (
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
}

/** The settings of a section, then its parts under their titles, with its lead above and its foot under them. */
export function SettingRows({ section, card = false }: SettingRowsProps) {
    const parts = (section.parts ?? []).filter((part) => part.settings.length > 0)
    const own = section.settings.length > 0
    const start = !card && section.lead === undefined && 'pt-2'
    const rows = <Rows settings={section.settings} card={card} />
    const all =
        parts.length === 0 ? (
            rows
        ) : (
            <div className="flex flex-col">
                {own && rows}
                {parts.map((part, index) => (
                    <div key={part.id} className={cn('flex flex-col', card && 'gap-2', own || index > 0 ? 'pt-4' : start)}>
                        <h3 className="text-xs font-medium text-muted-foreground">{part.title}</h3>
                        <Rows settings={part.settings} card={card} />
                    </div>
                ))}
            </div>
        )
    if (section.lead === undefined && section.foot === undefined) return all
    return (
        <div className={cn('flex flex-col', card ? 'gap-2' : 'gap-3')}>
            {section.lead !== undefined && <div className="text-sm text-muted-foreground">{section.lead}</div>}
            {all}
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
