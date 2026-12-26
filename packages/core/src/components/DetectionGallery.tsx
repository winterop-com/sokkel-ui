'use client'

import { useRef } from 'react'

import { cn } from '../lib/cn'
import { cropAround, cropBackground, type DetectionBox } from '../lib/detections'
import { usePercent } from '../lib/percent'
import { TRACK_COLORS, type TrackAffiliation } from '../lib/tracks'
import { useWords } from '../lib/words'
import { Columns } from './Layout'
import { DETECTION_GALLERY_PART } from './DetectionGallery.shared'

export { DETECTION_GALLERY_MESSAGES, DETECTION_GALLERY_PART, DETECTION_GALLERY_WORDS } from './DetectionGallery.shared'

/** One time that something was seen: the place, the time, and a frame that shows it. */
export interface Sighting {
    id: string
    /** What was seen, such as a person or a vehicle. */
    label?: string
    affiliation?: TrackAffiliation
    /** Where it was seen, such as the camera's name. */
    place?: string
    /** When it was seen, as the app writes it. */
    when: string
    /** A frame of the video, or an image that is already cut from it. */
    image: string
    /**
     * The box of the detection in the frame, in shares of the frame. The tile shows a square around
     * it. Without it, the tile shows the full image.
     */
    box?: DetectionBox
    /** The width of the frame for each unit of its height. The default is 16:9. */
    aspect?: number
    /** The confidence of the finder, from 0 to 1. */
    confidence?: number
    /** A short clip of the sighting. It plays muted while the pointer is on its tile. */
    preview?: string
    /** The sighting needs attention. Its tile has a ring in the critical color. */
    alert?: boolean
}

export interface DetectionGalleryWords {
    /** The name of a sighting as a button, from what it is and when it was. */
    open: (name: string, when: string) => string
}

export interface DetectionGalleryProps {
    sightings: readonly Sighting[]
    /** The id of the chosen sighting. */
    selected?: string
    /** Makes each tile a button that chooses its sighting, for example to move the player to it. */
    onSelect?: (id: string) => void
    /** Writes a confidence. The default is a whole percent in the locale. */
    format?: (value: number) => string
    /** The minimum width of a tile. Below it, the gallery removes a column. */
    min?: 'xs' | 'sm' | 'md'
    words?: Partial<DetectionGalleryWords>
    className?: string
}

/**
 * All the times that something was seen, one tile each. The tile shows a square part of the frame
 * around the thing. The browser cuts it from the frame and the box that the app gives. The confidence
 * of the finder is on top of its corner. Below the image are what it is (with a dot in the color of
 * its affiliation), where and when.
 *
 * A tile with a `preview` plays it muted while the pointer is on the tile. With `onSelect`, each tile
 * is a button, so that a press can move the player to the moment. A sighting that needs attention has
 * a ring in the critical color.
 */
export function DetectionGallery({
    sightings,
    selected,
    onSelect,
    format: givenFormat,
    min = 'xs',
    words: given,
    className,
}: DetectionGalleryProps) {
    const words = useWords(DETECTION_GALLERY_PART, given)
    const format = usePercent(givenFormat)
    return (
        <Columns count="fill" min={min} gap="sm" className={className}>
            {sightings.map((sighting) => (
                <SightingTile
                    key={sighting.id}
                    sighting={sighting}
                    isSelected={sighting.id === selected}
                    format={format}
                    label={words.open(sighting.label ?? sighting.id, sighting.when)}
                    onPress={onSelect === undefined ? undefined : () => onSelect(sighting.id)}
                />
            ))}
        </Columns>
    )
}

interface SightingTileProps {
    sighting: Sighting
    isSelected: boolean
    format: (value: number) => string
    label: string
    onPress?: () => void
}

function SightingTile({ sighting, isSelected, format, label, onPress }: SightingTileProps) {
    const clip = useRef<HTMLVideoElement>(null)
    const crop = sighting.box === undefined ? { x: 0, y: 0, w: 1, h: 1 } : cropAround(sighting.box, sighting.aspect ?? 16 / 9)
    const Tile = onPress === undefined ? 'div' : 'button'
    return (
        <Tile
            type={onPress === undefined ? undefined : 'button'}
            aria-label={onPress === undefined ? undefined : label}
            aria-pressed={onPress === undefined ? undefined : isSelected}
            data-slot="sighting"
            data-selected={isSelected || undefined}
            data-alert={sighting.alert === true || undefined}
            onClick={onPress}
            onPointerEnter={() => void clip.current?.play().catch(() => undefined)}
            onPointerLeave={() => {
                clip.current?.pause()
            }}
            className={cn(
                'group flex min-w-0 flex-col gap-1.5 rounded-surface p-1 text-start outline-none',
                onPress !== undefined &&
                    'cursor-pointer hover:bg-hover focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid',
                isSelected && 'bg-primary/10 ring-1 ring-primary',
            )}
        >
            <span
                className={cn(
                    'relative block aspect-square overflow-hidden rounded-control bg-terminal bg-no-repeat',
                    sighting.alert === true && 'ring-2 ring-critical',
                )}
                style={{ backgroundImage: `url("${sighting.image}")`, ...cropBackground(crop) }}
            >
                {sighting.preview !== undefined && (
                    <video
                        ref={clip}
                        src={sighting.preview}
                        muted
                        loop
                        playsInline
                        preload="none"
                        className="absolute inset-0 size-full object-cover opacity-0 transition-opacity group-hover:opacity-100"
                    />
                )}
                {sighting.confidence !== undefined && (
                    <span className="absolute end-1 top-1 rounded-mini bg-terminal/75 px-1 text-2xs font-medium text-terminal-foreground tabular-nums">
                        {format(sighting.confidence)}
                    </span>
                )}
            </span>
            <span className="flex min-w-0 items-center gap-1.5 px-0.5 text-xs font-medium">
                <span
                    aria-hidden
                    className="size-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: sighting.affiliation === undefined ? 'var(--primary)' : TRACK_COLORS[sighting.affiliation] }}
                />
                <span className="truncate">{sighting.label ?? sighting.id}</span>
            </span>
            <span className="truncate px-0.5 text-2xs text-muted-foreground">
                {[sighting.place, sighting.when].filter(Boolean).join(' · ')}
            </span>
        </Tile>
    )
}
