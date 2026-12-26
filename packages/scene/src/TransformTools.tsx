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
    /** The current tool. In a `SceneCanvas`, the default is the tool of the canvas. */
    value?: SceneTool
    defaultValue?: SceneTool
    /** Called with the chosen tool on a press. */
    onValueChange?: (tool: SceneTool) => void
    /** The tools in the bar, in this order. The default is all five. */
    tools?: readonly SceneTool[]
    /** The direction of the buttons. In a `ViewportOverlay`, the default is that of the bar. In other places, it is vertical. */
    orientation?: 'horizontal' | 'vertical'
    size?: 'sm' | 'md'
    className?: string
    words?: Partial<TransformToolsWords>
}

/**
 * The tool bar of a 3D viewport, with select, move, rotate, scale and rect as icon buttons. One button is
 * pressed. The tooltip of each shows its name and the key for it in a `SceneCanvas` (Q, W, E, R). `tools`
 * gives fewer buttons.
 *
 * In a `SceneCanvas` and without `value`, the bar shows and sets the tool of the canvas, so the keys and the
 * bar agree. In other places, it controls the tool itself and starts with `defaultValue` (move), or follows
 * `value`.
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
