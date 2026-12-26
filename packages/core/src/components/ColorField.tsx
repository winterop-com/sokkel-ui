'use client'

import { Slider as SliderPrimitive } from '@base-ui/react/slider'
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'

import { cn } from '../lib/cn'
import { alphaOf, fromHsv, readColor, toHsv, withAlpha, type Hsv } from '../lib/color-value'
import { readNumber } from '../lib/numbers'
import { useWords } from '../lib/words'
import { TypedField, useEntry, type EntryFieldProps } from './entry'
import { type FieldSize } from './entry.shared'
import { Input } from './ui/input'
import { type FieldWords } from './Field'
import { Picker, useOpen } from './pickers'
import { COLOR_FIELD_PART, COLOR_PICKER_PART } from './ColorField.shared'

export { COLOR_FIELD_PART, COLOR_FIELD_WORDS, COLOR_PICKER_MESSAGES, COLOR_PICKER_PART, COLOR_PICKER_WORDS } from './ColorField.shared'

export type { EntryFieldProps } from './entry'
export type { FieldSize } from './entry.shared'

/** A color with its name, which the user picks with one press. */
export interface ColorSwatch {
    value: string
    name: string
}

export interface ColorPickerWords {
    /** The area with the saturation across and the brightness up. */
    area: string
    /** The value of the area, as its saturation and brightness in whole percents. */
    areaValue: (saturation: number, brightness: number) => string
    hue: string
    /** The alpha strip, and the alpha percent of a field. */
    alpha: string
    swatches: string
}

export interface ColorPickerProps {
    /** The color, as `#rrggbb`, or as `#rrggbbaa` with `alpha`. */
    value: string
    onValueChange: (value: string) => void
    /** Adds an alpha strip below the hue, over a checkerboard. The color is then `#rrggbbaa`. */
    alpha?: boolean
    swatches?: readonly ColorSwatch[]
    words?: Partial<ColorPickerWords>
    className?: string
}

/** What the picker stands on with no color yet. */
const BLACK = fromHsv({ h: 0, s: 0, v: 0 })

/** A checkerboard under a color that may be clear, in the page's own grays. */
const CHECKERBOARD = 'repeating-conic-gradient(var(--border-strong) 0 25%, var(--background) 0 50%)'
/** The size of the checkerboard's tile: two squares across. */
const CHECKER_TILE = 'calc(var(--spacing) * 2) calc(var(--spacing) * 2)'

/** How far an arrow key moves the area's mark; Shift moves ten times as far. */
const STEP = 0.01

/**
 * A picker for a color by eye. It has an area with the saturation across and the brightness up in the
 * chosen hue. Below the area are a hue strip and swatches for one press. The mark in the area moves
 * with the pointer. While it has the focus, it also moves with the arrow keys, in larger steps with
 * Shift. The hue does not change while the color is gray, so a drag into the gray and out again keeps
 * it.
 *
 * `alpha` adds a strip of the color from clear to opaque over a checkerboard. The color then includes
 * its alpha, as `#rrggbbaa`.
 */
export function ColorPicker({ value, onValueChange, alpha = false, swatches = [], words: given, className }: ColorPickerProps) {
    const words = useWords(COLOR_PICKER_PART, given)
    const read = (text: string) => readColor(text, { alpha })
    const none = alpha ? withAlpha(BLACK, 1) : BLACK
    const [kept, setKept] = useState<Hsv>(() => toHsv(read(value) ?? none))
    const shown =
        fromHsv(kept) === read(value)
            ? kept
            : {
                  ...toHsv(read(value) ?? none),
                  ...grayHue(read(value) ?? none, kept),
              }
    const area = useRef<HTMLDivElement>(null)

    const change = (next: Hsv) => {
        setKept(next)
        onValueChange(fromHsv(next))
    }
    const pointAt = (event: PointerEvent<HTMLDivElement>) => {
        const box = area.current?.getBoundingClientRect()
        if (box === undefined || box.width === 0) return
        change({
            ...shown,
            s: clamp((event.clientX - box.left) / box.width),
            v: clamp(1 - (event.clientY - box.top) / box.height),
        })
    }
    const onAreaKey = (event: KeyboardEvent<HTMLDivElement>) => {
        const step = event.shiftKey ? STEP * 10 : STEP
        const moves: Record<string, Partial<Hsv>> = {
            ArrowLeft: { s: clamp(shown.s - step) },
            ArrowRight: { s: clamp(shown.s + step) },
            ArrowUp: { v: clamp(shown.v + step) },
            ArrowDown: { v: clamp(shown.v - step) },
        }
        const move = moves[event.key] as Partial<Hsv> | undefined
        if (move === undefined) return
        event.preventDefault()
        change({ ...shown, ...move })
    }

    const pure = `hsl(${String(shown.h)} 100% 50%)`
    const opaque = fromHsv({ h: shown.h, s: shown.s, v: shown.v })
    return (
        <div data-slot="color-picker" className={cn('flex w-56 flex-col gap-3', className)}>
            <div
                ref={area}
                role="slider"
                tabIndex={0}
                aria-label={words.area}
                aria-valuetext={words.areaValue(Math.round(shown.s * 100), Math.round(shown.v * 100))}
                aria-valuenow={Math.round(shown.s * 100)}
                data-slot="color-area"
                onPointerDown={(event) => {
                    event.currentTarget.setPointerCapture(event.pointerId)
                    pointAt(event)
                }}
                onPointerMove={(event) => {
                    if (event.currentTarget.hasPointerCapture(event.pointerId)) pointAt(event)
                }}
                onKeyDown={onAreaKey}
                className="relative h-36 cursor-crosshair touch-none rounded-control outline-none focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid"
                style={{
                    backgroundColor: pure,
                    backgroundImage: `linear-gradient(to top, hsl(${String(0)} 0% 0%), transparent), linear-gradient(to right, hsl(${String(0)} 0% 100%), transparent)`,
                }}
            >
                <span
                    aria-hidden
                    className="pointer-events-none absolute size-3.5 -translate-1/2 rounded-full border-2 border-background shadow-surface ring-1 ring-foreground/40"
                    style={{
                        left: `${String(shown.s * 100)}%`,
                        top: `${String((1 - shown.v) * 100)}%`,
                        backgroundColor: fromHsv(shown),
                    }}
                />
            </div>
            <SliderPrimitive.Root
                value={shown.h}
                min={0}
                max={359}
                onValueChange={(hue) => change({ ...shown, h: Array.isArray(hue) ? hue[0] : hue })}
                thumbAlignment="edge"
                data-slot="color-hue"
            >
                <SliderPrimitive.Control className="relative flex h-4 w-full touch-none items-center select-none">
                    <SliderPrimitive.Track
                        className="relative h-3 w-full rounded-full"
                        style={{
                            backgroundImage: `linear-gradient(to right, ${[0, 60, 120, 180, 240, 300, 360].map((hue) => `hsl(${String(hue)} 100% 50%)`).join(', ')})`,
                        }}
                    >
                        <SliderPrimitive.Thumb
                            aria-label={words.hue}
                            className="block size-4 rounded-full border-2 border-background shadow-surface ring-1 ring-foreground/40 outline-none focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid"
                            style={{ backgroundColor: pure }}
                        />
                    </SliderPrimitive.Track>
                </SliderPrimitive.Control>
            </SliderPrimitive.Root>
            {alpha && (
                <SliderPrimitive.Root
                    value={Math.round((shown.a ?? 1) * 100)}
                    min={0}
                    max={100}
                    onValueChange={(percent) =>
                        change({
                            ...shown,
                            a: (Array.isArray(percent) ? percent[0] : percent) / 100,
                        })
                    }
                    thumbAlignment="edge"
                    data-slot="color-alpha"
                >
                    <SliderPrimitive.Control className="relative flex h-4 w-full touch-none items-center select-none">
                        <SliderPrimitive.Track
                            className="relative h-3 w-full rounded-full"
                            style={{
                                backgroundImage: `linear-gradient(to right, transparent, ${opaque}), ${CHECKERBOARD}`,
                                backgroundSize: `100% 100%, ${CHECKER_TILE}`,
                            }}
                        >
                            <SliderPrimitive.Thumb
                                aria-label={words.alpha}
                                getAriaValueText={(text) => `${text}%`}
                                className="block size-4 rounded-full border-2 border-background shadow-surface ring-1 ring-foreground/40 outline-none focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid"
                                style={{
                                    backgroundImage: `linear-gradient(${fromHsv(shown)}, ${fromHsv(shown)}), ${CHECKERBOARD}`,
                                    backgroundSize: `100% 100%, ${CHECKER_TILE}`,
                                }}
                            />
                        </SliderPrimitive.Track>
                    </SliderPrimitive.Control>
                </SliderPrimitive.Root>
            )}
            {swatches.length > 0 && (
                <div role="group" aria-label={words.swatches} className="grid grid-cols-8 gap-1.5">
                    {swatches.map((swatch) => {
                        const isChosen = read(swatch.value) === read(value)
                        return (
                            <button
                                key={swatch.value}
                                type="button"
                                aria-label={swatch.name}
                                aria-pressed={isChosen}
                                title={swatch.name}
                                data-slot="color-swatch"
                                onClick={() => {
                                    const picked = read(swatch.value)
                                    if (picked !== null) change(toHsv(picked))
                                }}
                                className={cn(
                                    'aspect-square w-full cursor-pointer rounded-control ring-1 ring-foreground/15 outline-none ring-inset focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid',
                                    isChosen && 'ring-2 ring-foreground ring-offset-2 ring-offset-popover',
                                )}
                                style={{ backgroundColor: swatch.value }}
                            />
                        )
                    })}
                </div>
            )}
        </div>
    )
}

/** The hue and saturation kept while the color is gray or black, which carry none of their own. */
function grayHue(color: string, kept: Hsv): Partial<Hsv> {
    const read = toHsv(color)
    if (read.v === 0) return { h: kept.h, s: kept.s }
    return read.s === 0 ? { h: kept.h } : {}
}

export interface ColorFieldWords extends FieldWords, ColorPickerWords {
    /** The text when the typed text is not a color. */
    unreadable: string
    /** An example of how to write a color. */
    example: string
    /** The button that opens the picker. */
    pick: string
    /** The button that clears the field. */
    clear: string
}

export interface ColorFieldProps extends Omit<EntryFieldProps<string>, 'min' | 'max'> {
    swatches?: readonly ColorSwatch[]
    /**
     * The color includes its alpha, and the value is `#rrggbbaa`. The swatch is over a checkerboard,
     * and the picker has an alpha strip. The input shows the hex, with an alpha percent beside it.
     */
    alpha?: boolean
    /** The height and text of the frame: `md` in a form, `sm` and `xs` in a dense row, such as in an inspector. */
    size?: FieldSize
    /** Whether the picker is open, when the app controls it with `onOpenChange`. */
    open?: boolean
    /** Whether the picker is open at the start, when there is no `open`. */
    defaultOpen?: boolean
    onOpenChange?: (open: boolean) => void
    words?: Partial<ColorFieldWords>
}

/**
 * A field for a color that the user types or picks. The typed text is six or three hex digits after
 * `#`, or `rgb(r, g, b)`, and the value is always `#rrggbb`. A swatch at the end of the frame shows
 * the color and opens a `ColorPicker` below it. Alt and the down arrow open the picker from the
 * input. Text that is not a color makes the value null, and the field says so. An optional field has
 * a clear button.
 *
 * With `alpha` the value is `#rrggbbaa`. The input shows only the hex, and an alpha percent beside it
 * sets the alpha. A typed color with an alpha (`#rrggbbaa`, `rgba()`) sets both, and one without it
 * keeps the old alpha. The swatch shows the color over a checkerboard.
 */
export function ColorField({
    swatches,
    alpha = false,
    size,
    open,
    defaultOpen,
    onOpenChange,
    words: said,
    placeholder,
    value,
    defaultValue,
    onValueChange,
    ...field
}: ColorFieldProps) {
    const words = useWords(COLOR_FIELD_PART, said)
    const [opened, setOpened] = useOpen(open, defaultOpen, onOpenChange)
    const [own, setOwn] = useState<string | null>(defaultValue ?? null)
    const current = value === undefined ? own : value
    const set = (next: string | null) => {
        if (value === undefined) setOwn(next)
        onValueChange?.(next)
    }
    const kept = current === null ? 1 : alphaOf(readColor(current, { alpha: true }) ?? BLACK)
    return (
        <TypedField
            {...field}
            size={size}
            value={current}
            onValueChange={set}
            placeholder={placeholder ?? '#rrggbb'}
            read={(text) =>
                alpha
                    ? readColor(text) === null
                        ? readColor(text, { alpha })
                        : withAlpha(readColor(text) ?? BLACK, kept)
                    : readColor(text)
            }
            write={(color) => (alpha ? color.slice(0, 7) : color)}
            before={() => false}
            unreadable={() => ({
                tone: 'critical',
                text: words.unreadable,
                detail: words.example,
            })}
            bounds={{ under: () => '', over: () => '', use: () => '' }}
            fieldWords={words}
            clear={words.clear}
            onKeyDown={(event) => {
                if (!event.altKey || event.key !== 'ArrowDown') return
                event.preventDefault()
                setOpened(true)
            }}
            end={(entry, frame) => (
                <>
                    {alpha && (
                        <AlphaPercent
                            label={words.alpha}
                            value={entry.value === null ? null : alphaOf(entry.value)}
                            onValueChange={(next) => entry.value !== null && entry.set(withAlpha(entry.value, next))}
                        />
                    )}
                    <Picker
                        label={words.pick}
                        icon={
                            <span
                                data-slot="color-field-swatch"
                                className="block size-4 rounded-mini ring-1 ring-foreground/20 ring-inset"
                                style={
                                    alpha
                                        ? {
                                              backgroundImage: `linear-gradient(${entry.value ?? 'transparent'}, ${entry.value ?? 'transparent'}), ${CHECKERBOARD}`,
                                              backgroundSize: `100% 100%, ${CHECKER_TILE}`,
                                          }
                                        : { backgroundColor: entry.value ?? 'transparent' }
                                }
                            />
                        }
                        anchor={frame}
                        open={opened}
                        onOpenChange={setOpened}
                        className="p-3"
                    >
                        <ColorPicker
                            value={entry.value ?? (alpha ? withAlpha(BLACK, 1) : BLACK)}
                            onValueChange={(color) => entry.set(color)}
                            alpha={alpha}
                            swatches={swatches}
                            words={words}
                        />
                    </Picker>
                </>
            )}
        />
    )
}

/**
 * A color's alpha as a whole percent typed beside its hex, after a rule: the arrows step it by one,
 * ten with Shift; what is not a percent from 0 to 100 is written back as it was once left.
 */
function AlphaPercent({ label, value, onValueChange }: { label: string; value: number | null; onValueChange: (alpha: number) => void }) {
    const entry = useEntry<number>({
        value: value === null ? null : Math.round(value * 100),
        defaultValue: undefined,
        onValueChange: (percent) => {
            if (percent !== null) onValueChange(percent / 100)
        },
        read: (text) => {
            const percent = readNumber(text.replace(/%$/, ''))
            return percent !== null && percent >= 0 && percent <= 100 ? percent : null
        },
        write: String,
        keep: true,
    })
    return (
        <span
            data-slot="color-field-alpha"
            className="flex shrink-0 items-center self-stretch border-s border-input ps-1.5 pe-0.5 text-muted-foreground"
        >
            <Input
                bare
                aria-label={label}
                value={entry.text}
                inputMode="numeric"
                autoComplete="off"
                disabled={value === null}
                onChange={(event) => entry.type(event.target.value)}
                onBlur={entry.leave}
                onKeyDown={(event) => {
                    const steps = { ArrowUp: 1, ArrowDown: -1 }[event.key]
                    if (steps === undefined || entry.value === null) return
                    event.preventDefault()
                    entry.set(Math.min(100, Math.max(0, entry.value + steps * (event.shiftKey ? 10 : 1))))
                }}
                className="h-full w-[3ch] min-w-0 text-right text-foreground tabular-nums"
            />
            %
        </span>
    )
}

function clamp(value: number): number {
    return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0
}
