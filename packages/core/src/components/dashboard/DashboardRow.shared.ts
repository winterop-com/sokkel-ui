import type { WordsPart, WordMessages } from '../../lib/words'
import type { DashboardRowWords } from './DashboardRow'

export const DASHBOARD_ROW_WORDS: DashboardRowWords = {
    panels: (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'panel' : 'panels'}`,
}

/** Where a catalog holds a dashboard row's words, and the arguments its phrases name. */
export const DASHBOARD_ROW_PART: WordsPart<DashboardRowWords> = { id: 'dashboardRow', words: DASHBOARD_ROW_WORDS, args: { panels: 'n' } }

/** A dashboard row's phrases as ICU messages in English, for the catalog. */
export const DASHBOARD_ROW_MESSAGES: WordMessages<DashboardRowWords> = {
    panels: '{n, plural, one {# panel} other {# panels}}',
}
