'use client'

import { CornerDownLeft } from 'lucide-react'
import { useId, useState } from 'react'
import { createPortal } from 'react-dom'

import { IconButton } from '@winterop-com/sokkel-ui/IconButton'
import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'
import { Input } from '@winterop-com/sokkel-ui/primitives/input'
import { useMapContext, type MapCorner } from './context'
import { parseCoordinates } from './geodesy'
import type { LngLat } from './geometry'
import { MAP_GO_TO_PART } from './MapGoTo.shared'

export { MAP_GO_TO_PART, MAP_GO_TO_WORDS } from './MapGoTo.shared'

/** The words of a go-to field. */
export interface MapGoToWords {
    /** The name of the field, for a screen reader. */
    label: string
    placeholder: string
    /** The name of the button that moves the map to the position. */
    go: string
    /** The text below the field when its content is not a position. */
    invalid: string
}

export interface MapGoToProps {
    /** The corner of the map for the field. The default is the top left. */
    corner?: MapCorner
    /** The zoom at the position, unless the map is already zoomed in more. */
    zoom?: number
    /** Called with each position to which the map goes. */
    onGo?: (position: LngLat) => void
    /**
     * Reads the typed text as a position, in place of latitude, longitude. It returns null when the text is
     * not a position. For example, an app that also accepts MGRS references gives a function that tries both,
     * and words that tell this.
     */
    parse?: (text: string) => LngLat | null
    className?: string
    words?: Partial<MapGoToWords>
}

/**
 * A small field on top of the map for a position as "lat, lon" (`60.39, 5.32`, or with hemisphere letters,
 * `60.39 N, 5.32 E`). On Enter, the map flies to the position, and after that it does not fit its layers. If
 * the text is not a position, the field shows an error, with a text below it.
 */
export function MapGoTo({ corner = 'top-left', zoom = 10, onGo, parse = parseCoordinates, className, words }: MapGoToProps) {
    const { map, corners, holdCamera } = useMapContext()
    const said = useWords(MAP_GO_TO_PART, words)
    const [text, setText] = useState('')
    const [invalid, setInvalid] = useState(false)
    const issue = useId()
    const go = () => {
        const position = parse(text)
        if (position === null) {
            setInvalid(true)
            return
        }
        setInvalid(false)
        holdCamera()
        map.flyTo({ center: position, zoom: Math.max(map.getZoom(), zoom), duration: 900 })
        onGo?.(position)
    }
    return createPortal(
        <form
            role="search"
            aria-label={said.label}
            className={cn('w-56 max-w-full rounded-surface bg-card/95 p-1 shadow-surface ring-1 ring-foreground/10', className)}
            onSubmit={(event) => {
                event.preventDefault()
                go()
            }}
        >
            <div className="flex items-center gap-1">
                <Input
                    value={text}
                    aria-label={said.label}
                    aria-invalid={invalid || undefined}
                    aria-describedby={invalid ? issue : undefined}
                    placeholder={said.placeholder}
                    inputMode={parse === parseCoordinates ? 'decimal' : 'text'}
                    autoComplete="off"
                    spellCheck={false}
                    className="tabular-nums"
                    onChange={(event) => {
                        setText(event.target.value)
                        if (invalid) setInvalid(false)
                    }}
                />
                <IconButton label={said.go} type="submit" side={corner.endsWith('left') ? 'right' : 'left'}>
                    <CornerDownLeft aria-hidden />
                </IconButton>
            </div>
            {invalid && (
                <p id={issue} className="px-1 pt-1 text-help text-critical-ink">
                    {said.invalid}
                </p>
            )}
        </form>,
        corners[corner],
    )
}
