import { weekOf } from './events'
import { startOfMonth, endOfMonth, addDays } from 'date-fns'

/** The days a month view shows: whole weeks from the one holding the 1st to the one holding the last day. */
export function monthDays(month: Date, weekStartsOn: 0 | 1 = 1): Date[] {
    const first = weekOf(startOfMonth(month), weekStartsOn)[0]
    const last = endOfMonth(month)
    const days: Date[] = []
    for (let day = first; day <= last || days.length % 7 !== 0; day = addDays(day, 1)) days.push(day)
    return days
}
