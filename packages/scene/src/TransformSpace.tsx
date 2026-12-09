'use client'

import { Box, Globe } from 'lucide-react'
import { useState } from 'react'

import { useWords } from '@winterop-com/sokkel-ui/lib/words'
import { Toggle } from '@winterop-com/sokkel-ui/primitives/toggle'
import { Tooltip, TooltipContent, TooltipTrigger } from '@winterop-com/sokkel-ui/primitives/tooltip'

import { useScene } from './context'
import { TRANSFORM_SPACE_PART, type TransformSpaceValue } from './TransformSpace.shared'
import { useViewportOverlay } from './ViewportOverlay'

export { TRANSFORM_SPACE_PART, TRANSFORM_SPACE_WORDS } from './TransformSpace.shared'
export type { TransformSpaceValue } from './TransformSpace.shared'

export interface TransformSpaceWords {
    label: string
    world: string
    local: string
}

export interface TransformSpaceProps {
    /** The axes the handles use. Inside a `SceneCanvas` and without it, the canvas's. */
    value?: TransformSpaceValue
    defaultValue?: TransformSpaceValue
    /** Hears the space switched by a press. */
    onValueChange?: (space: TransformSpaceValue) => void
    size?: 'sm' | 'md'
    className?: string
    words?: Partial<TransformSpaceWords>
}

/**
 * The switch between world and local axes for a viewport's handles: one button that says which is
 * in use, World with a globe or Local with a box, and switches to the other when pressed; pressed
 * while local. Inside a `SceneCanvas` and without `value` it shows and sets the canvas's space;
 * elsewhere it holds the space itself from `defaultValue` (world), or follows `value`.
 */
export function TransformSpace({
    value,
    defaultValue = 'world',
    onValueChange,
    size = 'sm',
    className,
    words: given,
}: TransformSpaceProps) {
    const words = useWords(TRANSFORM_SPACE_PART, given)
    const scene = useScene()
    const bar = useViewportOverlay()
    const [own, setOwn] = useState(defaultValue)
    const shown = value ?? (scene === null ? own : scene.space)
    const local = shown === 'local'
    const Icon = local ? Box : Globe
    const toggle = () => {
        const next: TransformSpaceValue = local ? 'world' : 'local'
        if (value === undefined) {
            if (scene === null) setOwn(next)
            else scene.setSpace(next)
        }
        onValueChange?.(next)
    }
    return (
        <Tooltip>
            <TooltipTrigger render={<Toggle size={size} pressed={local} onPressedChange={toggle} className={className} />}>
                <Icon aria-hidden />
                {local ? words.local : words.world}
            </TooltipTrigger>
            <TooltipContent side={bar?.inward ?? 'bottom'}>{words.label}</TooltipContent>
        </Tooltip>
    )
}
