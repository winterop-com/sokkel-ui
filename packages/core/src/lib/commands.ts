import { ALargeSmall, Monitor, Moon, Palette, Rows3, Sun } from 'lucide-react'

import type { PaletteCommand, PaletteGroup, PaletteRun } from '../components/CommandPalette'
import type { RailEntry, RailGroup } from '../components/Rail'
import { DEFAULT_TEXT_SIZE, THEMES, type Scheme, type ThemeOption, type ThemeSettings } from './appearance'
import type { WordsPart } from './words'

/**
 * The active row of the palette among its visible rows. It is the chosen row while that is visible, or else the first
 * one. This also applies when the rows change, such as when the results of a search arrive after the commands are
 * gone. It is empty while there is no row.
 */
export function activeRow(chosen: string, rows: readonly string[]): string {
    return rows.includes(chosen) ? chosen : (rows[0] ?? '')
}

/** The functions that a palette command uses to report to the palette. */
export interface CommandRun {
    /** The command is complete, and the palette closes. */
    done: () => void
    /** The promise of the command is pending (true) or settled (false). */
    busy: (pending: boolean) => void
    /** The command failed, with its own reason or none. */
    refused: (reason: string | undefined) => void
    /** Whether the palette still waits for this run. It is false after the palette closes or opens again. */
    current: () => boolean
}

/**
 * Runs a palette command in the same way as the palette.
 *
 * - If the command returns nothing, it is complete immediately. If it returns a promise, it is complete when the
 *   promise is fulfilled.
 * - If the command throws or its promise is rejected, the command is refused. The palette stays open to show the
 *   reason.
 * - If the palette does not wait for the run any more, the result has no effect.
 *
 * The command gets a signal. The returned function aborts that signal while the promise of the command is pending. It
 * does nothing after the promise settles, or for a command that returned nothing.
 */
export function runCommand(onSelect: (run: PaletteRun) => unknown, run: CommandRun): () => void {
    const controller = new AbortController()
    let pending = false
    const letGo = () => {
        if (!pending) return
        pending = false
        controller.abort()
    }
    let answer: unknown
    try {
        answer = onSelect({ signal: controller.signal })
    } catch (reason) {
        run.refused(refusalOf(reason))
        return letGo
    }
    if (typeof (answer as PromiseLike<unknown> | null)?.then !== 'function') {
        run.done()
        return letGo
    }
    pending = true
    run.busy(true)
    ;(answer as PromiseLike<unknown>).then(
        () => {
            pending = false
            if (!run.current()) return
            run.busy(false)
            run.done()
        },
        (reason: unknown) => {
            pending = false
            if (!run.current()) return
            run.busy(false)
            run.refused(refusalOf(reason))
        },
    )
    return letGo
}

/** The reason for a refused command: the message of an error, or a string. It is undefined when there is none. */
export function refusalOf(reason: unknown): string | undefined {
    const said = reason instanceof Error ? reason.message : typeof reason === 'string' ? reason : undefined
    return said === undefined || said.trim() === '' ? undefined : said
}

/**
 * Puts the groups of the palette in the order of its list. It joins groups with the same title at the place of the
 * first one, with the lowest rank of them.
 *
 * In a joined group, the first command with an id stays, and later ones with the same id are left out. Thus the
 * command of a screen replaces that of the app when the groups of the screen come first. Empty groups are left out.
 * The others are in the order of `rank`, with the lowest first (0 is the default), and keep their order at equal rank.
 */
export function mergeCommands(groups: readonly PaletteGroup[]): PaletteGroup[] {
    const merged = new Map<string, { rank: number; order: number; kind?: string; commands: PaletteCommand[]; ids: Set<string> }>()
    for (const group of groups) {
        const held = merged.get(group.title) ?? { rank: group.rank ?? 0, order: merged.size, commands: [], ids: new Set<string>() }
        held.rank = Math.min(held.rank, group.rank ?? 0)
        held.kind ??= group.kind
        for (const command of group.commands) {
            if (held.ids.has(command.id)) continue
            held.ids.add(command.id)
            // A group's verb goes onto its rows, so it holds when groups of one title are listed as one.
            held.commands.push(command.verb === undefined && group.verb !== undefined ? { ...command, verb: group.verb } : command)
        }
        merged.set(group.title, held)
    }
    return [...merged.entries()]
        .filter(([, held]) => held.commands.length > 0)
        .sort(([, left], [, right]) => left.rank - right.rank || left.order - right.order)
        .map(([title, held]) => ({
            title,
            commands: held.commands,
            ...(held.rank === 0 ? {} : { rank: held.rank }),
            ...(held.kind === undefined ? {} : { kind: held.kind }),
        }))
}

/**
 * The score of a command for a query, where every typed word must match. It is 0 when a word is not in the label,
 * keywords, hint, code, second line or `group`. If all words match, the score is:
 *
 * - 4 for a label that starts with the query
 * - 3 for a label that contains the query
 * - 2 for a label that contains every word
 * - 1 for the others
 *
 * The case of the letters does not matter. An empty query gives 1 for every command.
 */
export function termScore(command: PaletteCommand, query: string, group = ''): number {
    const asked = query.trim().toLowerCase()
    if (asked === '') return 1
    const terms = asked.split(/\s+/)
    const label = command.label.toLowerCase()
    const found = [
        label,
        group,
        command.hint ?? '',
        command.code ?? '',
        typeof command.detail === 'string' ? command.detail : '',
        ...(command.keywords ?? []),
    ]
        .join('\n')
        .toLowerCase()
    if (!terms.every((term) => found.includes(term))) return 0
    if (label.startsWith(asked)) return 4
    if (label.includes(asked)) return 3
    if (terms.every((term) => label.includes(term))) return 2
    return 1
}

/**
 * Filters the groups for a query by `score`, where 0 leaves a command out. In each group, the best commands are first,
 * and the groups are in the order of their best command. Equal scores keep their order, and empty groups are left out.
 * An empty query leaves the groups as they are.
 */
export function filterCommands(
    groups: readonly PaletteGroup[],
    query: string,
    score: (command: PaletteCommand, query: string, group: string) => number,
): PaletteGroup[] {
    if (query.trim() === '') return [...groups]
    return groups
        .map((group) => {
            const scored = group.commands
                .map((command) => ({ command, score: score(command, query, group.title) }))
                .filter((one) => one.score > 0)
                .sort((left, right) => right.score - left.score)
            return { group: { ...group, commands: scored.map((one) => one.command) }, best: scored[0]?.score ?? 0 }
        })
        .filter((one) => one.best > 0)
        .sort((left, right) => right.best - left.best)
        .map((one) => one.group)
}

/** The words of a group of place commands: its title, unless the app gives `placeCommands` its own. */
export interface PlaceCommandWords {
    title: string
}

export const PLACE_COMMAND_WORDS: PlaceCommandWords = { title: 'Go to' }

/** Where a catalog holds a place commands group's words. */
export const PLACE_COMMAND_PART: WordsPart<PlaceCommandWords> = { id: 'placeCommand', words: PLACE_COMMAND_WORDS }

/**
 * A "Go to" group for the command palette, made from the groups of the rail. It has every entry that leads to a place,
 * and also the entries folded under a parent. The hint of an entry is its description, or else the label of its
 * parent. A search also finds the `keywords` of an entry. `navigate` is called with the `href` of the entry and the
 * entry.
 */
export function placeCommands(
    groups: readonly RailGroup[],
    navigate: (href: string, entry: RailEntry) => void,
    words: PlaceCommandWords = PLACE_COMMAND_WORDS,
): PaletteGroup[] {
    const commands: PaletteCommand[] = []
    const add = (entry: RailEntry, parent?: RailEntry) => {
        const href = entry.href
        const select = href !== undefined ? () => navigate(href, entry) : entry.onSelect
        if (select !== undefined)
            commands.push({
                id: `place-${entry.id}`,
                label: entry.label,
                icon: entry.icon ?? parent?.icon,
                hint: entry.description ?? parent?.label,
                ...(entry.keywords === undefined ? {} : { keywords: entry.keywords }),
                onSelect: select,
            })
        for (const child of entry.entries ?? []) add(child, entry)
    }
    for (const group of groups) for (const entry of group.entries) add(entry)
    return commands.length === 0 ? [] : [{ title: words.title, commands }]
}

export interface AppearanceCommandWords {
    scheme: string
    light: string
    dark: string
    system: string
    density: string
    regular: string
    compact: string
    textSize: string
    small: string
    normal: string
    large: string
    larger: string
    theme: string
    /** The hint on the current choice. */
    current: string
    /** The word at the bottom of the palette for the choice of one of these rows. */
    switch: string
}

export const APPEARANCE_COMMAND_WORDS: AppearanceCommandWords = {
    scheme: 'Scheme',
    light: 'Light',
    dark: 'Dark',
    system: 'System',
    density: 'Density',
    regular: 'Regular',
    compact: 'Compact',
    textSize: 'Text size',
    small: 'Small',
    normal: 'Normal',
    large: 'Large',
    larger: 'Larger',
    theme: 'Theme',
    current: 'in use',
    switch: 'Switch',
}

/** Where a catalog holds the appearance commands' words. */
export const APPEARANCE_COMMAND_PART: WordsPart<AppearanceCommandWords> = { id: 'appearanceCommand', words: APPEARANCE_COMMAND_WORDS }

/**
 * The parts of the look in the palette, each with its current choice and a function to change it. It is for an app
 * that stores its look itself. A part without its callback is not in the palette.
 */
export interface AppearanceParts {
    scheme?: Scheme
    onSchemeChange?: (scheme: Scheme) => void
    density?: string
    onDensityChange?: (density: string) => void
    textSize?: string
    onTextSizeChange?: (textSize: string) => void
    theme?: string
    onThemeChange?: (theme: string) => void
}

/** The options of `appearanceCommands` in addition to the parts: the list of themes and the words. */
export interface AppearanceCommandOptions {
    /** The themes in the Theme group. The default is every theme in the tokens. */
    themes?: readonly ThemeOption[]
    words?: Partial<AppearanceCommandWords>
}

/**
 * Groups for the command palette that change the look: the scheme (light, dark, or that of the system), the density,
 * the text size, and the themes. A hint marks the current choice.
 *
 * There are two forms:
 *
 * - With the settings and the setter of `useAppearance`, each command calls the setter with the full settings and one
 *   changed part.
 * - With the parts and their callbacks (`onSchemeChange`, `onDensityChange`, `onTextSizeChange`, `onThemeChange`),
 *   each command calls the callback of its part. Thus an app that stores its look under its own keys keeps control of
 *   it. A part without a callback is left out.
 */
export function appearanceCommands(
    settings: ThemeSettings,
    onChange: (next: ThemeSettings) => void,
    options?: AppearanceCommandOptions,
): PaletteGroup[]
export function appearanceCommands(parts: AppearanceParts, options?: AppearanceCommandOptions): PaletteGroup[]
export function appearanceCommands(
    look: ThemeSettings | AppearanceParts,
    second?: ((next: ThemeSettings) => void) | AppearanceCommandOptions,
    third?: AppearanceCommandOptions,
): PaletteGroup[] {
    const whole = typeof second === 'function' ? { settings: look as ThemeSettings, onChange: second } : undefined
    const parts: AppearanceParts =
        whole === undefined
            ? (look as AppearanceParts)
            : {
                  scheme: whole.settings.scheme,
                  onSchemeChange: (scheme) => whole.onChange({ ...whole.settings, scheme }),
                  density: whole.settings.density,
                  onDensityChange: (density) => whole.onChange({ ...whole.settings, density }),
                  textSize: whole.settings.textSize ?? DEFAULT_TEXT_SIZE,
                  onTextSizeChange: (textSize) => whole.onChange({ ...whole.settings, textSize }),
                  theme: whole.settings.theme,
                  onThemeChange: (theme) => whole.onChange({ ...whole.settings, theme }),
              }
    const { themes = THEMES, words: given } = (whole === undefined ? (second as AppearanceCommandOptions | undefined) : third) ?? {}
    const words = { ...APPEARANCE_COMMAND_WORDS, ...given }
    const hint = (inUse: boolean) => (inUse ? words.current : undefined)
    const schemes = [
        { value: 'light', label: words.light, icon: Sun },
        { value: 'dark', label: words.dark, icon: Moon },
        { value: 'system', label: words.system, icon: Monitor },
    ] as const
    const densities = [
        { value: 'regular', label: words.regular },
        { value: 'compact', label: words.compact },
    ]
    const sizes = [
        { value: 'small', label: words.small },
        { value: 'normal', label: words.normal },
        { value: 'large', label: words.large },
        { value: 'larger', label: words.larger },
    ]
    const groups: PaletteGroup[] = []
    const { onSchemeChange, onDensityChange, onTextSizeChange, onThemeChange } = parts
    if (onSchemeChange !== undefined)
        groups.push({
            title: words.scheme,
            verb: words.switch,
            commands: schemes.map((scheme) => ({
                id: `scheme-${scheme.value}`,
                label: scheme.label,
                icon: scheme.icon,
                hint: hint(parts.scheme === scheme.value),
                keywords: [words.scheme, words.theme],
                onSelect: () => onSchemeChange(scheme.value),
            })),
        })
    if (onDensityChange !== undefined)
        groups.push({
            title: words.density,
            verb: words.switch,
            commands: densities.map((density) => ({
                id: `density-${density.value}`,
                label: density.label,
                icon: Rows3,
                hint: hint(parts.density === density.value),
                keywords: [words.density],
                onSelect: () => onDensityChange(density.value),
            })),
        })
    if (onTextSizeChange !== undefined)
        groups.push({
            title: words.textSize,
            verb: words.switch,
            commands: sizes.map((size) => ({
                id: `text-size-${size.value}`,
                label: size.label,
                icon: ALargeSmall,
                hint: hint((parts.textSize ?? DEFAULT_TEXT_SIZE) === size.value),
                keywords: [words.textSize, 'font'],
                onSelect: () => onTextSizeChange(size.value),
            })),
        })
    if (onThemeChange !== undefined)
        groups.push({
            title: words.theme,
            verb: words.switch,
            commands: themes.map((theme) => ({
                id: `theme-${theme.value}`,
                label: theme.label,
                icon: Palette,
                hint: hint(parts.theme === theme.value),
                keywords: [words.theme],
                onSelect: () => onThemeChange(theme.value),
            })),
        })
    return groups
}
