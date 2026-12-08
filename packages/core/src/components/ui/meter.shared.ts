import type { MeterOptimum, MeterTone } from './meter'

/** The tone a value takes between its bounds, the good end set by `optimum`. */
export function meterTone(value: number, low: number | undefined, high: number | undefined, optimum: MeterOptimum = 'low'): MeterTone {
    if (low === undefined && high === undefined) return 'none'
    const [good, bad] = optimum === 'low' ? [low ?? high ?? 0, high ?? low ?? 0] : [high ?? low ?? 0, low ?? high ?? 0]
    if (optimum === 'low') return value <= good ? 'good' : value <= bad ? 'warning' : 'critical'
    return value >= good ? 'good' : value >= bad ? 'warning' : 'critical'
}
