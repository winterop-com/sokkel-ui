'use client'

import { useCallback, useEffect, useState } from 'react'
import { writeClipboard } from './use-copy.shared'

export { writeClipboard } from './use-copy.shared'

/**
 * Copies text to the clipboard and says so for a moment: `copied` turns true when a write lands
 * and back after `hold` milliseconds. A refused write, or a page with no clipboard, leaves it false.
 */
export function useCopy(hold = 1500) {
    const [copied, setCopied] = useState(false)
    useEffect(() => {
        if (!copied) return
        const timer = setTimeout(() => setCopied(false), hold)
        return () => clearTimeout(timer)
    }, [copied, hold])
    const copy = useCallback((text: string) => {
        void writeClipboard(text).then((landed) => {
            if (landed) setCopied(true)
        })
    }, [])
    return { copied, copy }
}
