/**
 * Writes text to the clipboard and resolves to true if the write succeeds. It resolves to false
 * when the page has no clipboard, when the write throws, and when the browser refuses it. A page on
 * plain http from a host other than localhost has no clipboard.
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
