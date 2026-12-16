import { FIELD_WORDS, FIELD_PART } from './Field.shared'
import { writeCount } from '../lib/numbers'
import type { WordsPart, WordMessages } from '../lib/words'
import { acceptList, type RefusalReason } from '../lib/uploads'
import { formatSize } from './FileList.shared'
import type { FileFieldWords, FileLimits } from './FileField'

export { checkFiles } from '../lib/uploads'

const disjunctions = new Map<string, Intl.ListFormat>()

/** A list joined by "or" in a locale: `CSV or YAML`. */
export function disjunction(locale: string): Intl.ListFormat {
    let found = disjunctions.get(locale)
    if (found === undefined) {
        found = new Intl.ListFormat(locale, { type: 'disjunction' })
        disjunctions.set(locale, found)
    }
    return found
}

export const FILE_FIELD_WORDS: FileFieldWords = {
    ...FIELD_WORDS,
    choose: (many) => (many ? 'Choose files' : 'Choose a file'),
    photo: 'Take a photo',
    drop: (many) => (many ? 'Drop files here' : 'Drop a file here'),
    dropping: 'Drop to add',
    family: (family) => `${family} files`,
    either: (types) => disjunction('en-US').format(types),
    sizeLimit: (limit, each) => (each ? `up to ${writeCount(limit)} each` : `up to ${writeCount(limit)}`),
    countLimit: (limit) => (limit === 1 ? 'one file' : `at most ${limit.toLocaleString('en-US')} files`),
    type: (types) => `wrong type: ${types} only`,
    size: (size, limit) => `too large: ${size}, at most ${writeCount(limit)}`,
    count: (limit) => `too many: at most ${limit.toLocaleString('en-US')} ${limit === 1 ? 'file' : 'files'}`,
    dismiss: (name) => `Dismiss ${name}`,
    files: {},
}

/** Where a catalog holds a file field's words, and the arguments its phrases name; `either` lists the types in the locale unless given. */
export const FILE_FIELD_PART: WordsPart<FileFieldWords> = {
    id: 'fileField',
    words: FILE_FIELD_WORDS,
    args: {
        choose: 'many',
        drop: 'many',
        family: 'family',
        sizeLimit: 'limit each',
        countLimit: 'limit',
        type: 'types',
        size: 'size limit',
        count: 'limit',
        dismiss: 'name',
    },
    from: [FIELD_PART],
}

/** A file field's phrases as ICU messages in English, for the catalog. */
export const FILE_FIELD_MESSAGES: WordMessages<FileFieldWords> = {
    choose: '{many, select, true {Choose files} other {Choose a file}}',
    drop: '{many, select, true {Drop files here} other {Drop a file here}}',
    family: '{family} files',
    either: null,
    sizeLimit: '{each, select, true {up to {limit} each} other {up to {limit}}}',
    countLimit: '{limit, plural, =1 {one file} other {at most # files}}',
    type: 'wrong type: {types} only',
    size: 'too large: {size}, at most {limit}',
    count: '{limit, plural, one {too many: at most # file} other {too many: at most # files}}',
    dismiss: 'Dismiss {name}',
}

/**
 * The accepted types as a reader names them: an extension or a MIME type's subtype in capitals
 * (`.csv` and `text/csv` are "CSV"), a family by `words.family` ("image files"), each once.
 */
export function typeNames(
    accept: string | readonly string[] | undefined,
    words: Pick<FileFieldWords, 'family'> = FILE_FIELD_WORDS,
): string[] {
    const names = acceptList(accept).map((part) => {
        if (part.startsWith('.')) return part.slice(1).toUpperCase()
        if (part.endsWith('/*')) return words.family(part.slice(0, -2))
        return (part.split('/')[1] ?? part).replace(/^x-/, '').toUpperCase()
    })
    return [...new Set(names)]
}

/**
 * What a camera's input takes for a field that takes `accept`: the image types in it that a photo
 * can be (any image, or JPEG), `image/*` when it takes everything, and undefined when it takes no
 * photo.
 */
export function cameraAccept(accept: string | readonly string[] | undefined): string | undefined {
    const parts = acceptList(accept)
    if (parts.length === 0) return 'image/*'
    const photos = parts.filter((part) => ['image/*', 'image/jpeg', '.jpg', '.jpeg'].includes(part))
    return photos.length === 0 ? undefined : photos.join(',')
}

/** Why a file is refused, said as the field says it: "too large: 12 MB, at most 10 MB". */
export function refusalText(
    reason: RefusalReason,
    file: { size: number },
    limits: FileLimits,
    words: Pick<FileFieldWords, 'type' | 'size' | 'count'> = FILE_FIELD_WORDS,
): string {
    if (reason === 'type') return words.type(limits.types ?? '')
    if (reason === 'size') return words.size(formatSize(file.size), formatSize(limits.maxSize ?? 0))
    return words.count(limits.maxFiles ?? 0)
}

/** The limits said in one line under the zone, starting with a capital: "CSV or YAML · up to 10 MB each · at most 5 files". */
export function limitsText(limits: FileLimits, words: Pick<FileFieldWords, 'sizeLimit' | 'countLimit'> = FILE_FIELD_WORDS): string {
    const many = limits.maxFiles !== 1
    const line = [
        limits.types,
        limits.maxSize === undefined ? undefined : words.sizeLimit(formatSize(limits.maxSize), many),
        limits.maxFiles === undefined ? undefined : words.countLimit(limits.maxFiles),
    ]
        .filter((part) => part !== undefined && part !== '')
        .join(' · ')
    return line.charAt(0).toUpperCase() + line.slice(1)
}
