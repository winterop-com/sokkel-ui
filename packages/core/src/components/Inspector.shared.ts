import type { WordsPart } from '../lib/words'
import type { ComponentSectionWords, InspectorWords } from './Inspector'

export const INSPECTOR_WORDS: InspectorWords = {
    menu: 'More actions',
    close: 'Close',
    resize: 'Resize the panel',
    copy: 'Copy',
    copied: 'Copied',
}

/** Where a catalog holds an inspector's words. */
export const INSPECTOR_PART: WordsPart<InspectorWords> = { id: 'inspector', words: INSPECTOR_WORDS }

export const COMPONENT_SECTION_WORDS: ComponentSectionWords = {
    menu: 'More actions',
    enabled: 'Enabled',
}

/** Where a catalog holds a component section's words. */
export const COMPONENT_SECTION_PART: WordsPart<ComponentSectionWords> = { id: 'componentSection', words: COMPONENT_SECTION_WORDS }
