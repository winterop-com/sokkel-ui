import { encode } from 'uqr'

import type { WordsPart } from '../lib/words'
import type { QrCodeWords } from './QrCode'

export const QR_CODE_WORDS: QrCodeWords = { tooLong: 'This text is too long for a QR code.' }

/** Where a catalog holds the words of a QR code. */
export const QR_CODE_PART: WordsPart<QrCodeWords> = { id: 'qrCode', words: QR_CODE_WORDS }

/** How much of a code can be dirty or covered: about 7% (`L`), 15% (`M`), 25% (`Q`) or 30% (`H`). */
export type QrCodeLevel = 'L' | 'M' | 'Q' | 'H'

/** The light modules around a code. A scanner needs them to find it. */
export const QR_QUIET = 4

/** The smallest module, in px. A camera does not read a smaller one on a screen. */
export const QR_LEAST = 2

/** A code in a square: the side of a module in whole px, where the first module starts, and the path of the dark ones. */
export interface QrDrawing {
    module: number
    start: number
    path: string
}

/**
 * The drawing of a text as a QR code in a square of `size` px, or `undefined` when its modules are smaller than
 * `QR_LEAST` or the text is longer than a code can hold. The modules are whole px, so what is left over goes
 * around the code. The level goes up when that makes the code no larger.
 */
export function qrDrawing(text: string, level: QrCodeLevel, size: number): QrDrawing | undefined {
    let rows: boolean[][]
    try {
        rows = encode(text, { ecc: level, border: 0, boostEcc: true }).data
    } catch {
        // the one failure of the encoder: more text than the largest code holds. Its message is not shown or logged
        return undefined
    }
    const module = Math.floor(size / (rows.length + 2 * QR_QUIET))
    if (module < QR_LEAST) return undefined
    const start = Math.floor((size - module * rows.length) / 2)
    let path = ''
    rows.forEach((row, y) => {
        for (let x = 0; x < row.length; x++) {
            if (!row[x]) continue
            const from = x
            while (row[x + 1]) x++
            const wide = (x + 1 - from) * module
            path += `M${start + from * module} ${start + y * module}h${wide}v${module}h${-wide}z`
        }
    })
    return { module, start, path }
}
