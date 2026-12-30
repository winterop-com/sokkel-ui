import { fetched } from './deferred.shared'

/**
 * Whether a key press on the stand-in trigger of a menu opens the menu. The arrow keys always do.
 * Enter or Space do when the trigger is not a native button, because the click of a native button
 * handles them.
 */
export function standInOpens(key: string, nativeButton: boolean): boolean {
    return key === 'ArrowDown' || key === 'ArrowUp' || (!nativeButton && (key === 'Enter' || key === ' '))
}

export type ContextMenuParts = (typeof import('./context-menu-engine'))['ContextMenu']

// Pure, so an app that draws no context menu bundles no context menu.
export const contextMenuParts = /* @__PURE__ */ fetched(() => import('./context-menu-engine').then((module) => module.ContextMenu))

/** Loads the context menu, for a part that must not draw a stand-in first. It also answers after a failed load. */
export const contextMenuSettled = () => contextMenuParts.settled()
