'use client'

import { Move, MousePointer2, Rotate3d, Scaling, SquareDashed, type LucideIcon } from 'lucide-react'
import { useState } from 'react'

import { useWords } from '@winterop-com/sokkel-ui/lib/words'
import { Kbd } from '@winterop-com/sokkel-ui/primitives/kbd'
import { ToggleGroup, ToggleGroupItem } from '@winterop-com/sokkel-ui/primitives/toggle-group'
import { Tooltip, TooltipContent, TooltipTrigger } from '@winterop-com/sokkel-ui/primitives/tooltip'

import { useScene } from './context'
import { SCENE_TOOLS, TOOL_KEYS, TRANSFORM_TOOLS_PART, type SceneTool } from './TransformTools.shared'
import { useViewportOverlay } from './ViewportOverlay'

export { SCENE_TOOLS, TOOL_KEYS, TRANSFORM_TOOLS_PART, TRANSFORM_TOOLS_WORDS, toolOfKey } from './TransformTools.shared'
export type { SceneTool } from './TransformTools.shared'

export interface TransformToolsWords {
    label: string
    select: string
    move: string
    rotate: string
    scale: string
    rect: string
}

const ICONS: Record<SceneTool, LucideIcon> = { select: MousePointer2, move: Move, rotate: Rotate3d, scale: Scaling, rect: SquareDashed }

export interface TransformToolsProps {
    /** The tool in use. Inside a `SceneCanvas` and without it, the canvas's tool. */
    value?: SceneTool
    defaultValue?: SceneTool
    /** Hears the tool picked by a press. */
    onValueChange?: (tool: SceneTool) => void
    /** The tools offered, in this order; all five by default. */
    tools?: readonly SceneTool[]
    /** The way the buttons run; the bar's way inside a `ViewportOverlay`, else down. */
    orientation?: 'horizontal' | 'vertical'
    size?: 'sm' | 'md'
    className?: string
    words?: Partial<TransformToolsWords>
}

/**
 * The tool bar of a 3D viewport: select, move, rotate, scale and rect as icon buttons, one pressed.
 * Each is named in a tooltip with the key that picks it in a `SceneCanvas` (Q, W, E, R). `tools`
 * offers fewer. Inside a `SceneCanvas` and without `value` it shows and sets the canvas's own tool,
 * so the keys and the bar agree; elsewhere it holds the tool itself from `defaultValue` (move), or
 * follows `value`.
 */
export function TransformTools({
    value,
    defaultValue = 'move',
    onValueChange,
    tools = SCENE_TOOLS,
    orientation,
    size = 'sm',
    className,
    words: given,
}: TransformToolsProps) {
    const words = useWords(TRANSFORM_TOOLS_PART, given)
    const scene = useScene()
    const bar = useViewportOverlay()
    const [own, setOwn] = useState(defaultValue)
    const shown = value ?? (scene === null ? own : scene.tool)
    const runs = orientation ?? bar?.orientation ?? 'vertical'
    const side = bar?.inward ?? (runs === 'vertical' ? 'right' : 'bottom')
    const pick = (tool: SceneTool) => {
        if (value === undefined) {
            if (scene === null) setOwn(tool)
            else scene.setTool(tool)
        }
        onValueChange?.(tool)
    }
    return (
        <ToggleGroup
            aria-label={words.label}
            orientation={runs}
            size={size}
            spacing={0.5}
            value={[shown]}
            onValueChange={(next: unknown[]) => {
                const tool = next.find((item): item is SceneTool => tools.includes(item as SceneTool) && item !== shown)
                if (tool !== undefined) pick(tool)
            }}
            className={className}
        >
            {tools.map((tool) => {
                const Icon = ICONS[tool]
                const key = TOOL_KEYS[tool]
                return (
                    <Tooltip key={tool}>
                        <TooltipTrigger
                            render={
                                <ToggleGroupItem
                                    value={tool}
                                    aria-label={words[tool]}
                                    className="aria-pressed:bg-primary/15 aria-pressed:text-primary-ink"
                                />
                            }
                        >
                            <Icon aria-hidden />
                        </TooltipTrigger>
                        <TooltipContent side={side}>
                            {words[tool]}
                            {key !== undefined && <Kbd>{key}</Kbd>}
                        </TooltipContent>
                    </Tooltip>
                )
            })}
        </ToggleGroup>
    )
}
