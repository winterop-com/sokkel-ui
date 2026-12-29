import type { ReactNode } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@winterop-com/sokkel-ui/primitives/tooltip'

import type { MapCorner } from './context'

/**
 * The look of an outline button that lies on a map. The hover color is a tint, so it is drawn on top of the
 * card and not in its place. Otherwise the names on the map show through the button. The same applies while a
 * menu of the button is open.
 */
export const ON_MAP = cn(
    'bg-card text-foreground shadow-surface dark:bg-card',
    'not-aria-disabled:hover:bg-card not-aria-disabled:hover:bg-[image:linear-gradient(var(--hover),var(--hover))]',
    'aria-expanded:bg-card aria-expanded:bg-[image:linear-gradient(var(--hover),var(--hover))] dark:aria-expanded:bg-card',
)

/** On top of `ON_MAP`, the look of a button whose tool is on. It is the same under the pointer. */
const ON_MAP_PRESSED = cn(
    'border-primary bg-accent text-accent-foreground dark:border-primary dark:bg-accent',
    'not-aria-disabled:hover:bg-accent not-aria-disabled:hover:bg-none not-aria-disabled:hover:text-accent-foreground',
)

export interface ControlButtonProps {
    label: string
    /** The element its tooltip is drawn in, so it shows in full screen too. */
    container: HTMLElement | null
    onClick: () => void
    /** Drawn pressed, for a tool that is on. */
    pressed?: boolean
    /** The corner the button stands in, which its tooltip opens away from; the top right by default. */
    corner?: MapCorner
    children: ReactNode
}

/** One of the map's own buttons, in the library's look, with its name as a tooltip. */
export function ControlButton({ label, container, onClick, pressed, corner = 'top-right', children }: ControlButtonProps) {
    return (
        <Tooltip>
            <TooltipTrigger
                render={
                    <Button
                        variant="outline"
                        size="sm"
                        square
                        aria-label={label}
                        aria-pressed={pressed}
                        className={cn(ON_MAP, pressed === true && ON_MAP_PRESSED)}
                        onClick={onClick}
                    />
                }
            >
                {children}
            </TooltipTrigger>
            <TooltipContent side={corner.endsWith('left') ? 'right' : 'left'} container={container}>
                {label}
            </TooltipContent>
        </Tooltip>
    )
}
