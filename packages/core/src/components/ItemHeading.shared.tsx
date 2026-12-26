import type { ReactNode } from 'react'
import type { Identity } from './ItemHeading'

/**
 * A code that can wrap after each of its own separators (`-`, `.`, `_`, `/`, `:`). Thus a long code
 * does not wrap in the middle of a word.
 */
export function codeBreaks(code: string): ReactNode[] {
    return code.split(/(?<=[-._/:])/).flatMap((part, index) => (index === 0 ? [part] : [<wbr key={index} />, part]))
}

/**
 * A thing's heading, and the code to show apart from it. The heading is the name, or the code when
 * there is no name. The code shows only once.
 */
export function identityOf(name: ReactNode, code: string | undefined): Identity {
    const codeIsHeading = code !== undefined && (name === undefined || name === null || name === code)
    return codeIsHeading ? { heading: code, codeIsHeading } : { heading: name, code, codeIsHeading }
}
