import type { CSSProperties } from 'react'

/** Each part of a door's form rises a beat after the one before, or stands still without `reveal`. */
export function doorRise(reveal: boolean) {
    return (step: number): { className?: string; style?: CSSProperties } =>
        reveal ? { className: 'animate-[rise-in_420ms_ease-out_both]', style: { animationDelay: `${String(step * 60)}ms` } } : {}
}
