'use client'

import { useCallback, useEffect, useState } from 'react'
import { writeClipboard } from './use-copy.shared'

export { writeClipboard } from './use-copy.shared'

/**
 * Copies text to the clipboard and shows it for a short time. `copied` is true after a successful
 * write, and false again after `hold` milliseconds. After a refused write, or on a page without a
 * clipboard, it stays false.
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
