import type { WordsPart } from '../../lib/words'
import type { CommandListWords } from './cmdk'

export const COMMAND_LIST_WORDS: CommandListWords = { label: 'Suggestions' }

/** Where a catalog holds a command list's words. */
export const COMMAND_LIST_PART: WordsPart<CommandListWords> = { id: 'commandList', words: COMMAND_LIST_WORDS }

// How well `abbreviation` matches `string` and its aliases, from 0 to 1: a run of matching letters
// scores 1, a match at a word's start after a space 0.9 and after another break 0.8, any other match
// 0.17, and a transposed pair 0.1; each skipped letter, a case mismatch and an unmatched tail cost a
// little more.
const SCORE_CONTINUE_MATCH = 1

const SCORE_SPACE_WORD_JUMP = 0.9

const SCORE_NON_SPACE_WORD_JUMP = 0.8

const SCORE_CHARACTER_JUMP = 0.17

const SCORE_TRANSPOSITION = 0.1

const PENALTY_SKIPPED = 0.999

const PENALTY_CASE_MISMATCH = 0.9999

const PENALTY_NOT_COMPLETE = 0.99

const IS_GAP_REGEXP = /[\\/_+.#"@[({&]/

const COUNT_GAPS_REGEXP = /[\\/_+.#"@[({&]/g

const IS_SPACE_REGEXP = /[\s-]/

const COUNT_SPACE_REGEXP = /[\s-]/g

function commandScoreInner(
    string: string,
    abbreviation: string,
    lowerString: string,
    lowerAbbreviation: string,
    stringIndex: number,
    abbreviationIndex: number,
    memo: Map<string, number>,
): number {
    if (abbreviationIndex === abbreviation.length) return stringIndex === string.length ? SCORE_CONTINUE_MATCH : PENALTY_NOT_COMPLETE
    const key = `${stringIndex},${abbreviationIndex}`
    const known = memo.get(key)
    if (known !== undefined) return known

    const abbreviationChar = lowerAbbreviation.charAt(abbreviationIndex)
    let index = lowerString.indexOf(abbreviationChar, stringIndex)
    let highScore = 0
    while (index >= 0) {
        let score = commandScoreInner(string, abbreviation, lowerString, lowerAbbreviation, index + 1, abbreviationIndex + 1, memo)
        if (score > highScore) {
            if (index === stringIndex) {
                score *= SCORE_CONTINUE_MATCH
            } else if (IS_GAP_REGEXP.test(string.charAt(index - 1))) {
                score *= SCORE_NON_SPACE_WORD_JUMP
                const wordBreaks = string.slice(stringIndex, index - 1).match(COUNT_GAPS_REGEXP)
                if (wordBreaks !== null && stringIndex > 0) score *= Math.pow(PENALTY_SKIPPED, wordBreaks.length)
            } else if (IS_SPACE_REGEXP.test(string.charAt(index - 1))) {
                score *= SCORE_SPACE_WORD_JUMP
                const spaceBreaks = string.slice(stringIndex, index - 1).match(COUNT_SPACE_REGEXP)
                if (spaceBreaks !== null && stringIndex > 0) score *= Math.pow(PENALTY_SKIPPED, spaceBreaks.length)
            } else {
                score *= SCORE_CHARACTER_JUMP
                if (stringIndex > 0) score *= Math.pow(PENALTY_SKIPPED, index - stringIndex)
            }
            if (string.charAt(index) !== abbreviation.charAt(abbreviationIndex)) score *= PENALTY_CASE_MISMATCH
        }
        // A transposed pair, or a doubled letter, is tried as the two letters swapped.
        if (
            (score < SCORE_TRANSPOSITION && lowerString.charAt(index - 1) === lowerAbbreviation.charAt(abbreviationIndex + 1)) ||
            (lowerAbbreviation.charAt(abbreviationIndex + 1) === lowerAbbreviation.charAt(abbreviationIndex) &&
                lowerString.charAt(index - 1) !== lowerAbbreviation.charAt(abbreviationIndex))
        ) {
            const transposed = commandScoreInner(
                string,
                abbreviation,
                lowerString,
                lowerAbbreviation,
                index + 1,
                abbreviationIndex + 2,
                memo,
            )
            if (transposed * SCORE_TRANSPOSITION > score) score = transposed * SCORE_TRANSPOSITION
        }
        if (score > highScore) highScore = score
        index = lowerString.indexOf(abbreviationChar, index + 1)
    }
    memo.set(key, highScore)
    return highScore
}

/** Lower case, with every space and hyphen a space, so they match each other. */
function formatInput(string: string): string {
    return string.toLowerCase().replace(COUNT_SPACE_REGEXP, ' ')
}

/** The list's own match score: how well `abbreviation` matches `string` and its aliases, from 0 to 1. */
export function commandScore(string: string, abbreviation: string, aliases?: string[]): number {
    const all = aliases !== undefined && aliases.length > 0 ? `${string} ${aliases.join(' ')}` : string
    return commandScoreInner(all, abbreviation, formatInput(all), formatInput(abbreviation), 0, 0, new Map())
}
