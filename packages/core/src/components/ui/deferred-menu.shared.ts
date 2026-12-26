/**
 * Whether a key press on the stand-in trigger of a menu opens the menu. The arrow keys always do.
 * Enter or Space do when the trigger is not a native button, because the click of a native button
 * handles them.
 */
export function standInOpens(key: string, nativeButton: boolean): boolean {
    return key === 'ArrowDown' || key === 'ArrowUp' || (!nativeButton && (key === 'Enter' || key === ' '))
}
