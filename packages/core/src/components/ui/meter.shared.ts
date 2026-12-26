import type { MeterOptimum, MeterTone } from './meter'

/** The tone of a value between its limits. `optimum` sets which end is good. */
export function meterTone(value: number, low: number | undefined, high: number | undefined, optimum: MeterOptimum = 'low'): MeterTone {
    if (low === undefined && high === undefined) return 'none'
    const [good, bad] = optimum === 'low' ? [low ?? high ?? 0, high ?? low ?? 0] : [high ?? low ?? 0, low ?? high ?? 0]
    if (optimum === 'low') return value <= good ? 'good' : value <= bad ? 'warning' : 'critical'
    return value >= good ? 'good' : value >= bad ? 'warning' : 'critical'
}
