import type { WordsPart } from '../../lib/words'
import type { DashboardEditWords } from './DashboardEdit'

export const DASHBOARD_EDIT_WORDS: DashboardEditWords = {
    edit: 'Edit',
    done: 'Done',
    cancel: 'Cancel',
    reset: 'Reset',
    isDefault: 'The dashboard is as it comes.',
}

/** Where a catalog holds the words of a dashboard's edit controls. */
export const DASHBOARD_EDIT_PART: WordsPart<DashboardEditWords> = { id: 'dashboardEdit', words: DASHBOARD_EDIT_WORDS }
