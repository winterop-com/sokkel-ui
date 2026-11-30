/**
 * What a tile says of its camera beside the picture: a battery camera's charge, the signal it
 * sends on, and how far behind live its picture runs, moving slowly with the scene's clock.
 */
import type { CameraFact } from '@winterop-com/sokkel-ui/CameraWall'
import { BatteryLow, BatteryMedium, Timer, Wifi } from 'lucide-react'

import type { CameraRow } from './data'
import type { CameraSpec } from './sim/world'
import { sending } from './watch'

/** A slow swing between 0 and 1, its own for each camera. */
const swing = (seed: number, t: number, period: number) => 0.5 + 0.5 * Math.sin(t / period + seed)

/** The charge a battery camera holds: it runs down through the day and is topped up at midnight. */
export const chargeOf = (t: number): number => Math.round(96 - ((t % 86_400) / 86_400) * 70)

/** A camera's facts as its tile shows them: the charge while it rests, and the signal and the lag too while it sends. */
export function factsOf(spec: CameraSpec, row: CameraRow | undefined, t: number): CameraFact[] {
    const facts: CameraFact[] = []
    const on = sending(row)
    if (spec.battery === true && (on || row?.state === 'asleep')) {
        const charge = chargeOf(t)
        const Icon = charge < 30 ? BatteryLow : BatteryMedium
        facts.push({ id: 'battery', label: 'Battery', value: `${String(charge)}%`, icon: <Icon aria-hidden /> })
    }
    if (on) {
        const signal = Math.round(-48 - 22 * swing(spec.seed, t, 90))
        facts.push({ id: 'signal', label: 'Signal', value: `−${String(-signal)} dBm`, icon: <Wifi aria-hidden /> })
        const behind = 0.4 + 0.8 * swing(spec.seed * 2, t, 40)
        facts.push({ id: 'behind', label: 'Behind live', value: `${behind.toFixed(1)} s`, icon: <Timer aria-hidden /> })
    }
    return facts
}
