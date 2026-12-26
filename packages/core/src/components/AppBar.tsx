'use client'

import type { ReactNode } from 'react'

import { cn } from '../lib/cn'
import { useTrafficLights, type DesktopWindow } from '../lib/desktop'
import { trafficLightsStyle, windowPressHandler } from '../lib/desktop.shared'
import { useDesktopFullscreen } from '../lib/fullscreen'
import { TopBar, type TopBarProps } from './TopBar'

export type AppBarProps = TopBarProps & {
    children?: ReactNode
    className?: string
    /** The desktop window of the screen, when its native title bar is hidden. Do not set it in a browser. */
    desktop?: DesktopWindow
}

/**
 * The app's bar along the top of a screen without `Shell`, such as a page behind a dialog or a
 * separate screen. It holds the app's mark, the trail to the screen, the search and the actions. It
 * is the same bar that the shell draws, so the screen looks like part of the same app.
 *
 * `children` show on top of the bar, such as a `PageProgress` along its bottom edge. With
 * `desktop`, the bar is the title strip of the window, as in the shell. It drags the window and
 * leaves space for the window's buttons.
 */
export function AppBar({ children, className, desktop, ...bar }: AppBarProps) {
    const lights = useTrafficLights(desktop)
    useDesktopFullscreen(desktop)
    return (
        <header
            data-window-drag={desktop === undefined ? undefined : ''}
            style={trafficLightsStyle(desktop)}
            onMouseDown={windowPressHandler(desktop)}
            className={cn(
                'relative flex h-shell-top shrink-0 items-center gap-2 border-b border-border-strong bg-sidebar px-3 max-md:has-[[data-slot=top-bar-center]]:h-auto max-md:has-[[data-slot=top-bar-center]]:min-h-shell-top',
                lights && 'ps-(--spacing-traffic-lights)',
                className,
            )}
        >
            <TopBar {...bar} />
            {children}
        </header>
    )
}
