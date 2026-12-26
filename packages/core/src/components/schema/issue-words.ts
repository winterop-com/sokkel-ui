/**
 * `SchemaForm`'s saying of each issue the checker finds, loaded with the checker, since no issue
 * but these is known before it. The words are `SCHEMA_ISSUE_WORDS` (`./issues`), which a catalog
 * translates.
 */
import { SCHEMA_ISSUE_WORDS, type SchemaIssue, type SchemaIssueWords } from './issues'
import { literal, type JsonSchema } from './read'

/** The words for a format the form knows, and what to type for it. */
const FORMAT: Record<string, readonly [keyof SchemaIssueWords, keyof SchemaIssueWords]> = {
    email: ['email', 'emailDetail'],
    uri: ['address', 'addressDetail'],
    url: ['address', 'addressDetail'],
    date: ['date', 'dateDetail'],
    'date-time': ['dateTime', 'dateTimeDetail'],
    time: ['time', 'timeDetail'],
    uuid: ['uuid', 'uuidDetail'],
    hostname: ['hostname', 'hostnameDetail'],
    ipv4: ['ipv4', 'ipv4Detail'],
}

/** An issue in the words of a schema form: what is wrong, and also what to do when the problem alone does not tell it. */
export function sayIssue(
    issue: SchemaIssue,
    schema: JsonSchema,
    words: SchemaIssueWords = SCHEMA_ISSUE_WORDS,
): { text: string; detail?: string } {
    switch (issue.kind) {
        case 'required':
            return { text: schema.enum !== undefined ? words.choose : words.enter }
        case 'type':
            return {
                text:
                    issue.expected === 'integer'
                        ? words.wholeNumber
                        : issue.expected === 'number'
                          ? words.number
                          : words.type(issue.expected),
            }
        case 'enum':
            return { text: words.oneOf, detail: issue.values.map(literal).join(', ') }
        case 'const':
            return { text: words.must(literal(issue.value)) }
        case 'minimum':
            return { text: issue.exclusive ? words.moreThan(issue.limit) : words.atLeast(issue.limit) }
        case 'maximum':
            return { text: issue.exclusive ? words.lessThan(issue.limit) : words.atMost(issue.limit) }
        case 'minLength':
            return { text: words.minLength(issue.limit) }
        case 'maxLength':
            return { text: words.maxLength(issue.limit) }
        case 'pattern':
            return { text: words.pattern, detail: schema.description ?? words.patternDetail(issue.pattern) }
        case 'format': {
            if (issue.phrase !== undefined) return { text: issue.phrase }
            const known = FORMAT[issue.format]
            return known === undefined
                ? { text: words.format(issue.format) }
                : { text: words[known[0]] as string, detail: words[known[1]] as string }
        }
        case 'minItems':
            return { text: words.minItems(issue.limit) }
        case 'maxItems':
            return { text: words.maxItems(issue.limit) }
        case 'uniqueItems':
            return { text: words.unique }
        case 'deprecated':
            return { text: words.deprecated, detail: words.deprecatedDetail }
        case 'additional':
            return { text: words.additional(issue.property) }
        case 'unchecked':
            return { text: words.unchecked, detail: issue.reason }
        case 'other':
            return { text: issue.message.charAt(0).toUpperCase() + issue.message.slice(1) }
    }
}
