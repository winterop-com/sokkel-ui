'use client'

import { useMemo, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { QR_CODE_PART, qrDrawing, type QrCodeLevel } from './QrCode.shared'

export { QR_CODE_PART, QR_CODE_WORDS, type QrCodeLevel } from './QrCode.shared'

/** The words of a QR code. */
export interface QrCodeWords {
    /** The sentence in place of the code when the text is too long for it. */
    tooLong: string
}

export interface QrCodeProps {
    /** The text in the code: an address, or a key to set up a device. It is only in the drawing, never in an attribute. */
    value: string
    /** What the code is for, for a screen reader: "Code for your authenticator app". Do not put `value` in it. */
    label: string
    /** A line below the code: what to do with it. It is not there when the text is too long for a code. */
    note?: ReactNode
    /** How much of the code can be dirty or covered. The code uses a higher level when that makes it no larger. */
    level?: QrCodeLevel
    /** The side of the light square, in px. The square is smaller where its container is narrower. */
    size?: number
    words?: Partial<QrCodeWords>
    className?: string
}

/**
 * A text as a QR code, for the camera of a phone. The page makes the code itself and sends the text nowhere,
 * so the text can be a secret. The code is dark on light in each theme, because many scanners do not read a
 * light code on a dark ground.
 *
 * A text that is too long for `size` shows a sentence in place of the code. For a person who cannot scan, show
 * the same key below it with `CodeReadout`.
 */
export function QrCode({ value, label, note, level = 'M', size = 200, words: said, className }: QrCodeProps) {
    const words = useWords(QR_CODE_PART, said)
    const drawing = useMemo(() => qrDrawing(value, level, size), [value, level, size])
    return (
        <div className={cn('flex min-w-0 flex-col items-start gap-2', className)}>
            {drawing === undefined ? (
                <div
                    role="group"
                    aria-label={label}
                    style={{ width: size }}
                    className="flex aspect-square max-w-full items-center justify-center rounded-md bg-muted p-4 text-center text-help text-pretty text-muted-foreground"
                >
                    {words.tooLong}
                </div>
            ) : (
                <svg
                    role="img"
                    aria-label={label}
                    width={size}
                    height={size}
                    viewBox={`0 0 ${size} ${size}`}
                    shapeRendering="crispEdges"
                    className="h-auto max-w-full rounded-md"
                >
                    <rect width={size} height={size} className="fill-on-shade" />
                    <path d={drawing.path} className="fill-shade" />
                </svg>
            )}
            {drawing !== undefined && note !== undefined && <span className="text-xs text-pretty text-muted-foreground">{note}</span>}
        </div>
    )
}
