import type { WordsPart, WordMessages } from '../lib/words'
import type { SettingsWords, SettingsGroup, SettingsSection, Setting, SettingsShown } from './settings-parts'

export const SETTINGS_WORDS: SettingsWords = {
    title: 'Settings',
    search: 'Search',
    searchLabel: 'Search the settings',
    clear: 'Clear the search',
    noMatch: 'No setting matches the search.',
    saved: 'Changes are saved as you make them',
    done: 'Done',
    reset: 'Reset to defaults',
    resetSection: (section) => `Reset ${section} to its defaults?`,
    resetSectionDetail: (section) => `Every setting in ${section} goes back to its default.`,
    resetAll: 'Reset every setting to its default?',
    resetAllDetail: 'Every setting in every section goes back to its default.',
    resetConfirm: 'Reset',
    cancel: 'Cancel',
}

/** Where a catalog holds the settings' words, and the arguments its phrases name. */
export const SETTINGS_PART: WordsPart<SettingsWords> = {
    id: 'settings',
    words: SETTINGS_WORDS,
    args: { resetSection: 'section', resetSectionDetail: 'section' },
}

/** The settings' phrases as ICU messages in English, for the catalog. */
export const SETTINGS_MESSAGES: WordMessages<SettingsWords> = {
    resetSection: 'Reset {section} to its defaults?',
    resetSectionDetail: 'Every setting in {section} goes back to its default.',
}

/**
 * The groups after a search. Each section keeps the settings that contain every word of the search.
 * The words can be in the setting's title, description or keywords, or in the section's label or
 * heading. Thus a search for the name of a section keeps the full section. A section or group
 * without settings is removed. An empty search keeps everything.
 */
export function filterSettings(groups: readonly SettingsGroup[], search: string): SettingsGroup[] {
    const words = search.toLowerCase().split(/\s+/).filter(Boolean)
    if (words.length === 0) return [...groups]
    const matches = (section: SettingsSection) => (setting: Setting) => {
        const text = [section.label, section.heading ?? '', setting.title, setting.description ?? '', ...(setting.keywords ?? [])]
            .join('\n')
            .toLowerCase()
        return words.every((word) => text.includes(word))
    }
    return groups
        .map((group) => ({
            ...group,
            sections: group.sections
                .map((section) => ({ ...section, settings: section.settings.filter(matches(section)) }))
                .filter((section) => section.settings.length > 0),
        }))
        .filter((group) => group.sections.length > 0)
}

/** The groups after a search, their sections in order, and the section to show for the `active` id. */
export function shownSettings(groups: readonly SettingsGroup[], search: string, active: string): SettingsShown {
    const visible = filterSettings(groups, search)
    const sections = visible.flatMap((group) => group.sections)
    return { visible, sections, shown: sections.find((section) => section.id === active) ?? sections[0] }
}
