import { early } from '../lib/early'

/** The calendar and its date library, fetched when a date field is first pointed at, focused or opened. */
const { load: loadCalendar, Part } = early(
    () => import('./ui/calendar'),
    (module) => module.Calendar,
)

export const Calendar = Part

/** Fetches the calendar ahead, so it is there when the picker opens. */
export const prefetchCalendar = () => void loadCalendar()
