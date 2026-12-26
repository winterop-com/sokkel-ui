import { weekOf } from './events'
import { startOfMonth, endOfMonth, addDays } from 'date-fns'

/** The days that a month view shows: whole weeks, from the week of the 1st to the week of the last day. */
export function monthDays(month: Date, weekStartsOn: 0 | 1 = 1): Date[] {
    const first = weekOf(startOfMonth(month), weekStartsOn)[0]
    const last = endOfMonth(month)
    const days: Date[] = []
    for (let day = first; day <= last || days.length % 7 !== 0; day = addDays(day, 1)) days.push(day)
    return days
}
