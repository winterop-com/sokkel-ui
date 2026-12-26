import type { MouseEvent, CSSProperties } from 'react'
import type { DesktopWindow, DesktopShell } from './desktop'

/**
 * The controls in the strip that use a press themselves, so that the press never moves the window.
 * The stylesheet of the library excludes the same list from the drag region of Electron.
 * `data-window-no-drag` marks any other element.
 */
export const WINDOW_CONTROLS = [
    'a',
    'button',
    'input',
    'label',
    'select',
    'textarea',
    'summary',
    '[role="button"]',
    '[role="link"]',
    '[role="checkbox"]',
    '[role="switch"]',
    '[role="slider"]',
    '[role="tab"]',
    '[role="combobox"]',
    '[role="menuitem"]',
    '[contenteditable="true"]',
    '[data-window-no-drag]',
] as const

const CONTROLS = WINDOW_CONTROLS.join(', ')

/** The pointer button that moves a window; another one is the page's or the window menu's. */
const PRIMARY = 0

/**
 * The effect of a press on `target` on the window. There is an effect only when the press is in a
 * `data-window-drag` strip and not on its controls. It is `drag`, or `zoom` for the second press of
 * a double click.
 */
export function windowPress({ button, detail, target }: { button: number; detail: number; target: unknown }): 'drag' | 'zoom' | undefined {
    if (button !== PRIMARY || !isElement(target)) return undefined
    const strip = target.closest('[data-window-drag]')
    if (strip === null) return undefined
    const control = target.closest(CONTROLS)
    if (control !== null && strip.contains(control)) return undefined
    return detail === 2 ? 'zoom' : 'drag'
}

/** Whether a press landed on an element, read by its `closest`: a text node or the window never counts. */
function isElement(target: unknown): target is Pick<Element, 'closest'> {
    return typeof target === 'object' && target !== null && typeof (target as Element).closest === 'function'
}

/**
 * The mouse-down handler for the root of a frame, which handles every strip inside it. A press
 * calls `onWindowDrag`, and a double press calls `onWindowZoom`. It is undefined when the app gives
 * neither.
 */
export function windowPressHandler(desktop: DesktopWindow | undefined): ((event: MouseEvent) => void) | undefined {
    if (desktop?.onWindowDrag === undefined && desktop?.onWindowZoom === undefined) return undefined
    return (event) => {
        const press = windowPress({ button: event.button, detail: event.detail, target: event.target })
        if (press === 'zoom') desktop.onWindowZoom?.()
        else if (press === 'drag') desktop.onWindowDrag?.()
    }
}

/**
 * Whether the frame leaves space for the window's own buttons. It does when the app requests it,
 * but not in full screen.
 */
export function hasTrafficLights(desktop: DesktopWindow | undefined, fullscreen = false): boolean {
    const lights = desktop?.trafficLights
    if (fullscreen || desktop?.fullscreen === true) return false
    return lights === true || (typeof lights === 'number' && lights > 0)
}

/** The style that sets the space for the window's buttons, when the app gives it in pixels. */
export function trafficLightsStyle(desktop: DesktopWindow | undefined): CSSProperties | undefined {
    const lights = desktop?.trafficLights
    return typeof lights === 'number' && lights > 0 ? ({ '--spacing-traffic-lights': `${String(lights)}px` } as CSSProperties) : undefined
}

/** The desktop shell for a user agent and the globals of the window, or undefined for a browser. */
export function desktopShellOf(userAgent: string, globals: object): DesktopShell | undefined {
    if ('__TAURI_INTERNALS__' in globals || '__TAURI__' in globals) return 'tauri'
    return /\belectron\//i.test(userAgent) ? 'electron' : undefined
}

/** The desktop shell this page runs in, or undefined in a browser. */
export function desktopShell(): DesktopShell | undefined {
    if (typeof window === 'undefined') return undefined
    return desktopShellOf(navigator.userAgent, window)
}

/** Whether this page runs in a desktop shell (Electron or Tauri) and not in a browser. */
export function isDesktopShell(): boolean {
    return desktopShell() !== undefined
}
