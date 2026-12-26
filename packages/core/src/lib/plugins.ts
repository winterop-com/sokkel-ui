import type { LanguageSupport, StreamParser } from '@codemirror/language'

/**
 * How a package outside the core adds to it. A plugin names its contributions, and an app installs it one time with
 * `registerPlugins` before it draws. After that, the parts of the core know these contributions by name. At this time,
 * the only type of contribution is a language for `CodeEditor`.
 */

/**
 * The names of the languages from the installed plugins, so that `language` of `CodeEditor` accepts them. The package
 * of a plugin adds its own to this interface:
 *
 *     declare module '@winterop-com/sokkel-ui/lib/plugins' {
 *         interface PluginLanguageNames {
 *             fhirpath: true
 *         }
 *     }
 */
// oxlint-disable-next-line typescript/no-empty-interface, typescript/no-empty-object-type -- filled by the plugins' packages
export interface PluginLanguageNames {}

/** A language that a plugin gives to `CodeEditor`, with its name and its media types. */
export interface PluginLanguage {
    /**
     * The name for `language` of `CodeEditor`. If the editor already knows the name (`json`, `sql`), the language of
     * the plugin replaces that of the editor. The same applies to a media type that the plugin names.
     */
    name: string
    /** A CodeMirror `LanguageSupport`, or a stream parser from which `CodeEditor` builds one. */
    language: LanguageSupport | (StreamParser<unknown> & { name: string })
    /** The media types that `languageForMediaType` reads as this language: exact types, or patterns. */
    mediaTypes?: readonly (string | RegExp)[]
}

/** The contributions of a package to the core, under its own name. */
export interface SokkelPlugin {
    name: string
    /** The languages that `CodeEditor` knows by name after the plugin is installed. */
    languages?: readonly PluginLanguage[]
}

const languages = new Map<string, PluginLanguage>()

/** The plugin each installed language came from, so a plugin installed again takes back what it no longer gives. */
const owners = new Map<string, string>()

const listeners = new Set<() => void>()

/**
 * Installs plugins. Call it one time at the start of the app, before any part that uses them draws.
 *
 * If you install a plugin again, or a language with the same name, the new one replaces the old one. Every part that
 * shows it changes. A language that the plugin does not have any more is removed. An app installs a plugin again when
 * its source data changes, such as the names that a server of another version knows.
 */
export function registerPlugins(plugins: readonly SokkelPlugin[]): void {
    for (const plugin of plugins) {
        for (const [name, owner] of owners)
            if (owner === plugin.name) {
                owners.delete(name)
                languages.delete(name)
            }
        for (const language of plugin.languages ?? []) {
            languages.set(language.name, language)
            owners.set(language.name, plugin.name)
        }
    }
    for (const listener of listeners) listener()
}

/**
 * Calls `listener` on every `registerPlugins` call, for a part that draws an installed contribution. Returns the
 * function that stops it.
 */
export function onPluginsChange(listener: () => void): () => void {
    listeners.add(listener)
    return () => {
        listeners.delete(listener)
    }
}

/** The installed language with that name, for `CodeEditor`. */
export function pluginLanguage(name: string): PluginLanguage | undefined {
    return languages.get(name)
}

/** The installed language for a media type (in lower case, without parameters), for `languageForMediaType`. */
export function pluginLanguageForMediaType(type: string): string | undefined {
    for (const language of languages.values())
        if (language.mediaTypes?.some((given) => (typeof given === 'string' ? given.toLowerCase() === type : type.search(given) !== -1)))
            return language.name
    return undefined
}
