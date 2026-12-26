'use client'

/**
 * The words of a part, from the `LocaleProvider` of the app. Each part has its English words under its
 * own id. The catalog of the provider translates them, and the words of an instance replace both. This
 * module holds only the code that every part needs. The code that reads and formats the catalog loads
 * with `LocaleProvider`, so an app without one does not load it.
 */
import { createContext, useContext, type ReactElement } from 'react'

/** The keys of a part's words that are phrases with arguments. */
export type PhraseKeys<W> = { [K in keyof W]-?: NonNullable<W[K]> extends (...args: never[]) => unknown ? K : never }[keyof W]

type Phrase = (...args: never[]) => unknown

/** A word that holds no words: text, a number, a node, a date. */
type Leaf = string | number | boolean | bigint | symbol | Date | RegExp | PromiseLike<unknown> | ReactElement

/**
 * The paths of the phrases in a word at `Path`, itself among them when it is one; with `Held`, only
 * those the words always hold, reached through no optional word.
 */
type PathsAt<V, Path extends string, Held extends boolean, Depth extends readonly unknown[]> = 0 extends 1 & V
    ? never
    : Held extends true
      ? undefined extends V
          ? never
          : PathsOf<V, Path, Held, Depth>
      : PathsOf<V, Path, Held, Depth>

type PathsOf<V, Path extends string, Held extends boolean, Depth extends readonly unknown[]> = [NonNullable<V>] extends [never]
    ? never
    : [NonNullable<V>] extends [Phrase]
      ? Path
      : Depth['length'] extends 4
        ? never
        : PathsIn<NonNullable<V>, Path, Held, Depth>

/** The paths of the phrases inside a group of words or a list at `Path`, each the path to it apart by dots. */
type PathsIn<V, Path extends string, Held extends boolean, Depth extends readonly unknown[]> = V extends Phrase | Leaf
    ? never
    : V extends readonly unknown[]
      ? number extends V['length']
          ? PathsAt<V[number], `${Path}.${number}`, Held, [...Depth, 0]>
          : { [I in keyof V & `${number}`]: PathsAt<V[I], `${Path}.${I}`, Held, [...Depth, 0]> }[keyof V & `${number}`]
      : V extends object
        ? { [K in keyof V & string]-?: PathsAt<V[K], `${Path}.${K}`, Held, [...Depth, 0]> }[keyof V & string]
        : never

/** The phrases below the top of words `W`, by path; with `Held`, only those reached through no optional word. */
type NestedPaths<W, Held extends boolean> = {
    [K in keyof W & string]-?: [NonNullable<W[K]>] extends [Phrase]
        ? never
        : Held extends true
          ? undefined extends W[K]
              ? never
              : PathsIn<NonNullable<W[K]>, K, Held, []>
          : PathsIn<NonNullable<W[K]>, K, Held, []>
}[keyof W & string]

/**
 * The paths of the phrases below the top level of a part's words, with dots between the steps. An
 * example is `'alerts.banner'` for a phrase in the group `alerts`, or `'steps.0'` for the first of a
 * list.
 */
export type NestedPhrasePaths<W> = NestedPaths<W, false>

/**
 * The nested phrases that the words always have, without an optional word in their path. Thus a part
 * must name their arguments and messages. A phrase under an optional word can be named, but this is not
 * necessary. An example is the `Partial` words of a nested part, which the English words leave empty.
 */
export type HeldPhrasePaths<W> = NestedPaths<W, true>

/** Each phrase's argument names at the top, by key, and below it, by path. */
type PartArgs<W> = [HeldPhrasePaths<W>] extends [never]
    ? {
          /**
           * The names of the arguments of each phrase, in the order of the phrase, with spaces between
           * them. At the top level, use the key (`rowMoved: 'row place count'`). Below it, use the path
           * (`'alerts.banner': 'count'`).
           */
          args?: { [K in PhraseKeys<W>]?: string } & { [P in NestedPhrasePaths<W>]?: string }
      }
    : {
          /**
           * The names of the arguments of each phrase, in the order of the phrase, with spaces between
           * them. At the top level, use the key (`rowMoved: 'row place count'`). Below it, use the path
           * (`'alerts.banner': 'count'`).
           */
          args: { [K in PhraseKeys<W>]?: string } & { [P in Exclude<NestedPhrasePaths<W>, HeldPhrasePaths<W>>]?: string } & {
              [P in HeldPhrasePaths<W>]: string
          }
      }

/**
 * The words of one part in the form for a catalog. The message id of a word is the `id` of the part and
 * the key of the word (`dataTable.rows`). For a nested word, it has the path to the word
 * (`emojiPicker.groups.recent`, and `calendar.dayNames.0` for a list).
 */
export type WordsPart<W extends object> = {
    /** The id of the part: the name of its words constant in camel case (`DATA_TABLE_WORDS` is `dataTable`). */
    id: string
    /** The English words. */
    words: W
    /** The parts from which these words take words. A catalog holds those words under the ids of those parts. */
    from?: readonly WordsPart<object>[]
} & PartArgs<W>

/**
 * Each phrase of a part as an ICU message in English (`'{count, plural, one {# row} other {# rows}}'`).
 * `bun run messages` writes the catalog from them. It is null for a word that formats and has no text of
 * its own, which only the `words` of a part can change. The key of a phrase below the top level is its
 * path (`'alerts.banner'`).
 */
export type WordMessages<W> = { [K in PhraseKeys<W> as undefined extends W[K] ? never : K]: string | null } & {
    [K in PhraseKeys<W> as undefined extends W[K] ? K : never]?: string | null
} & { [P in HeldPhrasePaths<W>]: string | null } & { [P in Exclude<NestedPhrasePaths<W>, HeldPhrasePaths<W>>]?: string | null }

/** The data that a `LocaleProvider` gives to the parts inside it. */
export interface LocaleState {
    /** The locale, a BCP 47 tag. */
    locale: string
    /** The catalog of the provider, by message id. */
    messages: Readonly<Record<string, string>> | undefined
    /** The words of a part, translated from the catalog. */
    words: <W extends object>(part: WordsPart<W>) => W
}

export const LocaleContext = createContext<LocaleState | null>(null)

/** The locale for numbers, dates, lists and the sort order: that of the `LocaleProvider`, or `en-US` without one. */
export function useLocale(): string {
    return useContext(LocaleContext)?.locale ?? 'en-US'
}

/**
 * The words of a part. The given words come first, then the translation of the provider, then the
 * English words. A part that merges a nested set of words (`groups`) must merge it over the result
 * itself.
 */
export function useWords<W extends object>(part: WordsPart<W>, given?: Partial<W>): W {
    const context = useContext(LocaleContext)
    const words = context ? context.words(part) : part.words
    return given ? { ...words, ...given } : words
}
