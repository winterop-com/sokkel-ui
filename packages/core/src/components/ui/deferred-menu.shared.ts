/**
 * Whether a key pressed on a menu's stand-in trigger opens the menu: the arrows always, and Enter or
 * Space when the trigger is not a native button, whose own click carries them otherwise.
 */
export function standInOpens(key: string, nativeButton: boolean): boolean {
    return key === 'ArrowDown' || key === 'ArrowUp' || (!nativeButton && (key === 'Enter' || key === ' '))
}
