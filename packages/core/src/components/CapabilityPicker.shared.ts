import type { WordsPart } from '../lib/words'
import type { CapabilityPickerWords } from './CapabilityPicker'

export const CAPABILITY_PICKER_WORDS: CapabilityPickerWords = {
    search: 'Search',
    filters: 'Filter by what it can do',
    empty: 'Nothing matches.',
    clear: 'Clear the filters',
    other: 'Other',
}

/** Where a catalog holds a capability picker's words. */
export const CAPABILITY_PICKER_PART: WordsPart<CapabilityPickerWords> = { id: 'capabilityPicker', words: CAPABILITY_PICKER_WORDS }
