import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'

import type { TransformToolsWords } from './TransformTools'

/** What a press in a viewport does: pick, move, rotate or scale the picked object, or draw a box. */
export type SceneTool = 'select' | 'move' | 'rotate' | 'scale' | 'rect'

export const SCENE_TOOLS: readonly SceneTool[] = ['select', 'move', 'rotate', 'scale', 'rect']

/** The key that picks each tool while a viewport has focus, as editors share them; the box tool has none. */
export const TOOL_KEYS: Partial<Record<SceneTool, string>> = { select: 'Q', move: 'W', rotate: 'E', scale: 'R' }

/** The tool a key picks, or undefined; the letter alone, in either case. */
export function toolOfKey(key: string): SceneTool | undefined {
    const upper = key.toUpperCase()
    return (Object.keys(TOOL_KEYS) as SceneTool[]).find((tool) => TOOL_KEYS[tool] === upper)
}

export const TRANSFORM_TOOLS_WORDS: TransformToolsWords = {
    label: 'Tools',
    select: 'Select',
    move: 'Move',
    rotate: 'Rotate',
    scale: 'Scale',
    rect: 'Rect',
}

/** Where a catalog holds a transform tool bar's words. */
export const TRANSFORM_TOOLS_PART: WordsPart<TransformToolsWords> = { id: 'transformTools', words: TRANSFORM_TOOLS_WORDS }
