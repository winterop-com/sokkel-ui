import { useEffect, useState } from 'react'

/** The time in seconds, moved on each second. */
export function useNow(): number {
    const [now, setNow] = useState(() => Date.now() / 1000)
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now() / 1000), 1000)
        return () => clearInterval(timer)
    }, [])
    return now
}
