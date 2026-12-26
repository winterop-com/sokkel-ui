'use client'

import { useEffect, useId, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'

import { cn } from '../lib/cn'
import { usePercent } from '../lib/percent'
import { useWords } from '../lib/words'
import { IMAGE_ANNOTATIONS_PART } from './ImageAnnotations.shared'

export { IMAGE_ANNOTATIONS_PART, IMAGE_ANNOTATIONS_WORDS } from './ImageAnnotations.shared'

/**
 * A box over an image, in shares of the image's size from its top left corner. `x` and `w` are
 * shares of its width, and `y` and `h` are shares of its height. Each is from 0 to 1, so the box is
 * correct at every size of the image.
 */
export interface ImageBox {
    id: string
    x: number
    y: number
    w: number
    h: number
    /** The name of what is in the box, written on its tag. */
    label?: string
    /** The confidence of the detection, from 0 to 1, written on the tag after the label. */
    confidence?: number
}

/** A rectangle over an image in shares of its size, like an `ImageBox`. It is a new box that has no name yet. */
export interface ImageRect {
    x: number
    y: number
    w: number
    h: number
}

export interface ImageAnnotationsWords {
    /** The text for a screen reader on a picture that a person can draw on, with `onDraw`. */
    draw: string
}

/** The smallest a drawn box is in pixels each way; a press or a smaller drag draws nothing. */
const LEAST_DRAWN = 6

export interface ImageAnnotationsProps {
    src: string
    alt: string
    boxes: readonly ImageBox[]
    /** Each box's tag starts with the box's place in `boxes`, counted from 1. */
    numbered?: boolean
    /** Writes a confidence. The default is a full percent in the locale. */
    format?: (value: number) => string
    /** The id of the box to draw as active. */
    active?: string
    /** Called with the box under the pointer, or with `undefined` when the pointer leaves it. */
    onActiveChange?: (id: string | undefined) => void
    /**
     * Lets a person draw on the picture. A drag over the picture draws a new box, with a dashed
     * edge during the drag. When the person releases the pointer, the callback gets the box's
     * rectangle, which the app can add as a box and name. Escape removes the box during the drag. A
     * drag that is too small to see draws nothing.
     */
    onDraw?: (rect: ImageRect) => void
    size?: 'fill' | 'screen'
    className?: string
    words?: Partial<ImageAnnotationsWords>
}

/**
 * An image with boxes over it, such as the objects that a detector found. The image keeps its
 * aspect ratio, and the boxes move with it. Each box has a tag at its top edge, or inside the box
 * when the box is at the top of the image. The tag shows the box's number (with `numbered`), its
 * label and its confidence, if they are given.
 *
 * `active` and `onActiveChange` connect the boxes to a list beside them, such as a `BarList` with
 * the same ids. The callback gets the box under the pointer. The active box has a tint, and the
 * others are less visible.
 *
 * With `onDraw`, a drag over the picture draws a new box, and the pointer is a crosshair. When the
 * person releases the pointer, the app gets the box's rectangle. The app adds the box to `boxes`
 * and names it, for example in a list beside the picture.
 *
 * `size`: `fill` takes the width of the container. `screen` keeps the image's own size, but no
 * larger than the screen, as in a full screen view.
 */
export function ImageAnnotations({
    src,
    alt,
    boxes,
    numbered = false,
    format: givenFormat,
    active,
    onActiveChange,
    onDraw,
    size = 'fill',
    className,
    words: given,
}: ImageAnnotationsProps) {
    const words = useWords<ImageAnnotationsWords>(IMAGE_ANNOTATIONS_PART, given)
    const format = usePercent(givenFormat)
    const hint = useId()
    const frame = useRef<HTMLSpanElement>(null)
    const [draft, setDraft] = useState<{ from: { x: number; y: number }; to: { x: number; y: number }; pointer: number } | null>(null)
    /** Where a pointer stands over the picture, in shares of its size, held inside it. */
    const at = (event: ReactPointerEvent<HTMLElement>) => {
        const rect = frame.current?.getBoundingClientRect()
        if (rect === undefined || rect.width === 0 || rect.height === 0) return { x: 0, y: 0 }
        return { x: share((event.clientX - rect.left) / rect.width), y: share((event.clientY - rect.top) / rect.height) }
    }
    const drawing =
        onDraw === undefined
            ? {}
            : {
                  'aria-describedby': hint,
                  onPointerDown: (event: ReactPointerEvent<HTMLSpanElement>) => {
                      if (event.button !== 0 || draft !== null) return
                      event.preventDefault()
                      event.currentTarget.setPointerCapture(event.pointerId)
                      const from = at(event)
                      setDraft({ from, to: from, pointer: event.pointerId })
                  },
                  onPointerMove: (event: ReactPointerEvent<HTMLSpanElement>) => {
                      if (draft?.pointer !== event.pointerId) return
                      setDraft({ ...draft, to: at(event) })
                  },
                  onPointerUp: (event: ReactPointerEvent<HTMLSpanElement>) => {
                      if (draft?.pointer !== event.pointerId) return
                      setDraft(null)
                      const rect = rectOf(draft.from, at(event))
                      const box = frame.current?.getBoundingClientRect()
                      if (box === undefined || rect.w * box.width < LEAST_DRAWN || rect.h * box.height < LEAST_DRAWN) return
                      onDraw(rect)
                  },
                  onPointerCancel: () => setDraft(null),
                  onLostPointerCapture: () => setDraft(null),
              }
    const held = draft !== null
    useEffect(() => {
        if (!held) return
        const drop = (event: KeyboardEvent) => {
            if (event.key !== 'Escape') return
            event.preventDefault()
            setDraft(null)
        }
        window.addEventListener('keydown', drop)
        return () => window.removeEventListener('keydown', drop)
    }, [held])
    const drawn = draft === null ? null : rectOf(draft.from, draft.to)
    return (
        <span
            ref={frame}
            data-drawing={drawn !== null || undefined}
            {...drawing}
            className={cn(
                'relative',
                size === 'fill' ? 'block' : 'inline-block max-w-full',
                onDraw !== undefined && 'cursor-crosshair touch-none select-none',
                className,
            )}
        >
            <img
                src={src}
                alt={alt}
                draggable={onDraw === undefined ? undefined : false}
                className={cn('block rounded-md', size === 'fill' ? 'h-auto w-full' : 'max-h-[calc(100svh-3rem)] max-w-full')}
            />
            {onDraw !== undefined && (
                <span id={hint} className="sr-only">
                    {words.draw}
                </span>
            )}
            {boxes.map((box, index) => {
                const tag = [
                    numbered ? String(index + 1) : undefined,
                    box.label,
                    box.confidence === undefined ? undefined : format(box.confidence),
                ]
                    .filter((part) => part !== undefined)
                    .join(' ')
                const isActive = active === box.id
                return (
                    <span
                        key={box.id}
                        data-active={isActive || undefined}
                        onPointerEnter={onActiveChange === undefined ? undefined : () => onActiveChange(box.id)}
                        onPointerLeave={onActiveChange === undefined ? undefined : () => onActiveChange(undefined)}
                        className={cn(
                            'absolute rounded-mini border-2 border-primary transition-opacity',
                            isActive && 'z-10 bg-primary/20',
                            active !== undefined && !isActive && 'opacity-40',
                        )}
                        style={{
                            left: `${String(share(box.x) * 100)}%`,
                            top: `${String(share(box.y) * 100)}%`,
                            width: `${String(share(box.w) * 100)}%`,
                            height: `${String(share(box.h) * 100)}%`,
                        }}
                    >
                        {tag !== '' && (
                            <span
                                className={cn(
                                    'absolute -left-0.5 rounded-mini bg-primary px-1 text-2xs font-medium whitespace-nowrap text-primary-foreground tabular-nums',
                                    box.y < 0.08 ? 'top-0' : '-top-0.5 -translate-y-full',
                                )}
                            >
                                {tag}
                            </span>
                        )}
                    </span>
                )
            })}
            {drawn !== null && (
                <span
                    aria-hidden
                    data-slot="image-annotations-draft"
                    className="pointer-events-none absolute z-20 rounded-mini border-2 border-dashed border-primary bg-primary/10"
                    style={{
                        left: `${String(drawn.x * 100)}%`,
                        top: `${String(drawn.y * 100)}%`,
                        width: `${String(drawn.w * 100)}%`,
                        height: `${String(drawn.h * 100)}%`,
                    }}
                />
            )}
        </span>
    )
}

/** The rectangle two corners span, whichever way the drag ran. */
function rectOf(from: { x: number; y: number }, to: { x: number; y: number }): ImageRect {
    return { x: Math.min(from.x, to.x), y: Math.min(from.y, to.y), w: Math.abs(to.x - from.x), h: Math.abs(to.y - from.y) }
}

function share(value: number): number {
    return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0
}
