'use client'

/**
 * The words a part says, as the app's `LocaleProvider` gives them: each part's English words under
 * its own id, translated from the provider's catalog, with the words an instance is given on top.
 * This module holds only what every part needs to ask; the catalog's reading and formatting load with
 * `LocaleProvider`, so an app without one pays for neither.
 */
import { createContext, useContext, type ReactElement } from 'react'

/** The keys of a part's words that are phrases taking arguments. */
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
 * The phrases a part's words hold below the top, each by its path inside the words apart by dots:
 * `'alerts.banner'` for a phrase in the group `alerts`, `'steps.0'` for the first of a list.
 */
export type NestedPhrasePaths<W> = NestedPaths<W, false>

/**
 * The nested phrases the words always hold: reached through no optional word, so a part names their
 * arguments and messages. A phrase under an optional word (a nested part's `Partial` words, which the
 * English leaves empty) may be named and need not be.
 */
export type HeldPhrasePaths<W> = NestedPaths<W, true>

/** Each phrase's argument names at the top, by key, and below it, by path. */
type PartArgs<W> = [HeldPhrasePaths<W>] extends [never]
    ? {
          /**
           * Each phrase's argument names, in the order the phrase takes them, apart by spaces: by key at
           * the top (`rowMoved: 'row place count'`), by path below it (`'alerts.banner': 'count'`).
           */
          args?: { [K in PhraseKeys<W>]?: string } & { [P in NestedPhrasePaths<W>]?: string }
      }
    : {
          /**
           * Each phrase's argument names, in the order the phrase takes them, apart by spaces: by key at
           * the top (`rowMoved: 'row place count'`), by path below it (`'alerts.banner': 'count'`).
           */
          args: { [K in PhraseKeys<W>]?: string } & { [P in Exclude<NestedPhrasePaths<W>, HeldPhrasePaths<W>>]?: string } & {
              [P in HeldPhrasePaths<W>]: string
          }
      }

/**
 * The words of one part as a catalog knows them. Each word's message id is the part's `id` and the
 * word's key (`dataTable.rows`), a nested word's the path to it (`emojiPicker.groups.recent`, and
 * `calendar.dayNames.0` for a list).
 */
export type WordsPart<W extends object> = {
    /** The part's id: its words' constant named in camel case (`DATA_TABLE_WORDS` is `dataTable`). */
    id: string
    /** The English words. */
    words: W
    /** The parts these words take words from, which a catalog holds under those parts' ids. */
    from?: readonly WordsPart<object>[]
} & PartArgs<W>

/**
 * Each phrase of a part as an ICU message in English (`'{count, plural, one {# row} other {# rows}}'`),
 * from which `bun run messages` writes the catalog, or null for a word that formats rather than says,
 * which only a part's `words` change. A phrase below the top is keyed by its path (`'alerts.banner'`).
 */
export type WordMessages<W> = { [K in PhraseKeys<W> as undefined extends W[K] ? never : K]: string | null } & {
    [K in PhraseKeys<W> as undefined extends W[K] ? K : never]?: string | null
} & { [P in HeldPhrasePaths<W>]: string | null } & { [P in Exclude<NestedPhrasePaths<W>, HeldPhrasePaths<W>>]?: string | null }

/** What a `LocaleProvider` hands the parts under it. */
export interface LocaleState {
    /** The locale, a BCP 47 tag. */
    locale: string
    /** The provider's catalog, by message id. */
    messages: Readonly<Record<string, string>> | undefined
    /** A part's words, translated from the catalog. */
    words: <W extends object>(part: WordsPart<W>) => W
}

export const LocaleContext = createContext<LocaleState | null>(null)

/** The locale numbers, dates, lists and sorting follow: the `LocaleProvider`'s, or `en-US` without one. */
export function useLocale(): string {
    return useContext(LocaleContext)?.locale ?? 'en-US'
}

/**
 * A part's words: those it is given over the provider's translation over its English words. A part
 * merging a nested set of words (`groups`) merges it over the result itself.
 */
export function useWords<W extends object>(part: WordsPart<W>, given?: Partial<W>): W {
    const context = useContext(LocaleContext)
    const words = context ? context.words(part) : part.words
    return given ? { ...words, ...given } : words
}
