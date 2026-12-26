import { isValidElement, type ReactElement, type ReactNode } from 'react'

import type { SoundVisualizerProps } from './SoundVisualizer'

/**
 * Whether a node is a `SoundVisualizer` element. It checks the mark on the part and not its
 * identity. Thus a player that takes a visualizer in a slot does not have to import it for this
 * check.
 */
export function isSoundVisualizer(node: ReactNode): node is ReactElement<SoundVisualizerProps> {
    return isValidElement(node) && typeof node.type === 'function' && (node.type as { soundVisualizer?: unknown }).soundVisualizer === true
}
