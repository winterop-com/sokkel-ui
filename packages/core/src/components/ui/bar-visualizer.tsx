'use client'

import type { HTMLAttributes } from 'react'

import { cn } from '../../lib/cn'
import { useWords } from '../../lib/words'
import { SoundVisualizer, type SoundSource } from '../media/SoundVisualizer'
import { VOICE_RANGE } from '../media/sound'
import { BAR_VISUALIZER_PART } from './bar-visualizer.shared'

export { BAR_VISUALIZER_PART, BAR_VISUALIZER_WORDS } from './bar-visualizer.shared'

/** The state of a voice conversation. The bars react to the sound while someone speaks or is heard, and rest in other states. */
export type AgentState = 'connecting' | 'initializing' | 'listening' | 'speaking' | 'thinking'

export interface BarVisualizerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
    /** The state of the voice assistant. In connecting, initializing and thinking, the bars rest in the muted color. */
    state?: AgentState
    /** The number of bars. */
    barCount?: number
    /** The sound source: a live stream such as that of a microphone, or a media element that plays. */
    source?: SoundSource | null
    /** The minimum and maximum height of a bar, as a percentage of the full height. */
    minHeight?: number
    maxHeight?: number
    /** Puts the bars around the middle and not on the bottom. */
    centerAlign?: boolean
    /** The name of the bars for a screen reader. */
    label?: string
}

/** The widest a voice bar is drawn; a row of them is centered in a wider box. */
const VOICE_BAR = 12

const RESTING: readonly (AgentState | undefined)[] = ['connecting', 'initializing', 'thinking']

/** The words of the voice level. `label` replaces them. */
export interface BarVisualizerWords {
    label: string
}

/**
 * Level bars for a voice input while it listens, on a muted background by default.
 * `SoundVisualizer` draws them as a spectrum of the frequencies of a voice, so that a microphone
 * and a playing element look the same.
 */
export function BarVisualizer({
    state,
    barCount = 15,
    source = null,
    minHeight = 20,
    maxHeight = 100,
    centerAlign = false,
    label: givenLabel,
    className,
    ...props
}: BarVisualizerProps) {
    const words = useWords(BAR_VISUALIZER_PART)
    const label = givenLabel ?? words.label
    const resting = RESTING.includes(state)
    return (
        <div {...props} data-state={state} className={cn('h-32 w-full overflow-hidden rounded-lg bg-muted p-4', className)}>
            <SoundVisualizer
                source={resting ? null : source}
                kind="spectrum"
                align={centerAlign ? 'center' : 'bottom'}
                bands={barCount}
                range={VOICE_RANGE}
                floor={minHeight / 100}
                ceiling={maxHeight / 100}
                barWidth={VOICE_BAR}
                label={label}
                color={resting ? 'muted-foreground' : 'primary'}
            />
        </div>
    )
}
