/**
 * Writes text to the clipboard and resolves whether it landed. A page with no clipboard (one served
 * over plain http from a host other than localhost has none), a write that throws and a refused
 * write all resolve false.
 */
export async function writeClipboard(text: string): Promise<boolean> {
    const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard
    if (clipboard?.writeText === undefined) return false
    try {
        await clipboard.writeText(text)
        return true
    } catch {
        return false
    }
}
