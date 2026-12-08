import type { ReactNode } from 'react'
import type { Identity } from './ItemHeading'

/** A code with a place to wrap after each of its own breaks (`-`, `.`, `_`, `/`, `:`), so a long one wraps there rather than mid-word. */
export function codeBreaks(code: string): ReactNode[] {
    return code.split(/(?<=[-._/:])/).flatMap((part, index) => (index === 0 ? [part] : [<wbr key={index} />, part]))
}

/** A thing's heading and the code shown apart from it: the name where there is one, else the code, the code shown once. */
export function identityOf(name: ReactNode, code: string | undefined): Identity {
    const codeIsHeading = code !== undefined && (name === undefined || name === null || name === code)
    return codeIsHeading ? { heading: code, codeIsHeading } : { heading: name, code, codeIsHeading }
}
