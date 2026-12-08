import type { DragEvent } from 'react'

/** Whether a drag carries files from the desktop, rather than text or an element of the page. */
export function carriesFiles(event: DragEvent): boolean {
    return [...event.dataTransfer.types].includes('Files')
}
