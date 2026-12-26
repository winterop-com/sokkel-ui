'use client'

import { SlidersHorizontal } from 'lucide-react'
import type { ReactElement, ReactNode } from 'react'

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuLabel,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@winterop-com/sokkel-ui/primitives/dropdown-menu'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'
import { GraphToolbarButton } from './GraphToolbar'
import type { GraphDirection, GraphRouting, GraphSpacing } from './layout'
import { GRAPH_LAYOUT_MENU_PART } from './GraphLayoutMenu.shared'

export { GRAPH_LAYOUT_MENU_PART, GRAPH_LAYOUT_MENU_WORDS } from './GraphLayoutMenu.shared'

/** The user's choice of layout for a graph. */
export interface GraphLayoutChoice {
    direction: GraphDirection
    routing: GraphRouting
    spacing: GraphSpacing
}

/** The words of a layout menu. */
export interface GraphLayoutMenuWords {
    /** The name of the button and of the menu. */
    label: string
    direction: string
    right: string
    down: string
    routing: string
    orthogonal: string
    polyline: string
    splines: string
    spacing: string
    compact: string
    normal: string
    roomy: string
}

const DIRECTIONS: readonly GraphDirection[] = ['right', 'down']
const ROUTINGS: readonly GraphRouting[] = ['orthogonal', 'polyline', 'splines']
const SPACINGS: readonly GraphSpacing[] = ['compact', 'normal', 'roomy']

export interface GraphLayoutMenuProps {
    value: GraphLayoutChoice
    onValueChange: (value: GraphLayoutChoice) => void
    /** Removes a choice from the menu, such as the direction when the app decides it. */
    omit?: readonly (keyof GraphLayoutChoice)[]
    /** The routings in the menu, in this order. The default is all three. */
    routings?: readonly GraphRouting[]
    /** The icon on the toolbar button, in place of the sliders. */
    icon?: ReactNode
    /**
     * The button that opens the menu, in place of the toolbar's own button. Use it, for example, for a button
     * with the app's tooltip. The element must accept a ref and spread the given props.
     */
    trigger?: ReactElement
    /** Closes the menu after a choice. By default, the menu stays open for another choice. */
    closeOnChoice?: boolean
    words?: Partial<GraphLayoutMenuWords>
    className?: string
}

/**
 * A toolbar button that opens the layout choices of a graph. The choices are the direction, the routes of the
 * edges and the space in the layout, with one value for each.
 *
 * It looks like a graph toolbar's own button, so it fits in a `GraphToolbar` or in the head of a section. A
 * view that gets the new choice fits the graph again.
 */
export function GraphLayoutMenu({
    value,
    onValueChange,
    omit = [],
    routings = ROUTINGS,
    icon,
    trigger,
    closeOnChoice = false,
    words: given,
    className,
}: GraphLayoutMenuProps) {
    const words = useWords(GRAPH_LAYOUT_MENU_PART, given)
    const groups = (
        [
            ['direction', DIRECTIONS],
            ['routing', routings],
            ['spacing', SPACINGS],
        ] as const
    ).filter(([key]) => !omit.includes(key))
    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                render={
                    trigger ?? (
                        <GraphToolbarButton label={words.label} className={className}>
                            {icon ?? <SlidersHorizontal aria-hidden />}
                        </GraphToolbarButton>
                    )
                }
            />
            <DropdownMenuContent align="end" className="w-48">
                {groups.map(([key, options], index) => (
                    <DropdownMenuGroup key={key}>
                        {index > 0 && <DropdownMenuSeparator />}
                        <DropdownMenuLabel>{words[key]}</DropdownMenuLabel>
                        <DropdownMenuRadioGroup
                            value={value[key]}
                            onValueChange={(next: string) => onValueChange({ ...value, [key]: next })}
                        >
                            {options.map((option) => (
                                <DropdownMenuRadioItem key={option} value={option} closeOnClick={closeOnChoice}>
                                    {words[option]}
                                </DropdownMenuRadioItem>
                            ))}
                        </DropdownMenuRadioGroup>
                    </DropdownMenuGroup>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
