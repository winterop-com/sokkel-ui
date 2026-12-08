import type { WordsPart } from '../lib/words'
import type { ServiceNoticeWords } from './ServiceNotice'

export const SERVICE_NOTICE_WORDS: ServiceNoticeWords = {
    from: 'From',
    to: 'To',
    updated: 'Updated',
    lines: 'Lines that may be affected',
    stations: 'Stations that may be affected',
    links: 'More about your journey',
    leaves: 'Opens another site',
    incident: 'Incident',
    work: 'Work under way',
    planned: 'Planned work',
}

/** Where a catalog holds a service notice's words. */
export const SERVICE_NOTICE_PART: WordsPart<ServiceNoticeWords> = { id: 'serviceNotice', words: SERVICE_NOTICE_WORDS }
