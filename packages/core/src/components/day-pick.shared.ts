/** The calendar and its date library, fetched when a date field is first pointed at, focused or opened. */
export const loadCalendar = () => import('./ui/calendar')

/** Fetches the calendar ahead, so it is there when the picker opens. */
export const prefetchCalendar = () => void loadCalendar()
