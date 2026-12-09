/** What the scene, its scripts and the editor tell the console. */

import type { LogLevel, LogLine } from '@winterop-com/sokkel-ui/LogView'

const two = (n: number) => String(n).padStart(2, '0')

/** The wall clock as the console prints it: 20:14:02.118. */
export function stamp(at = new Date()): string {
    return `${two(at.getHours())}:${two(at.getMinutes())}:${two(at.getSeconds())}.${String(at.getMilliseconds()).padStart(3, '0')}`
}

export const line = (level: LogLevel, source: string, text: string): LogLine => ({ at: stamp(), level, source, text })
