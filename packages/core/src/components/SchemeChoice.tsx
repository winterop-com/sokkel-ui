'use client'

import { useWords } from '../lib/words'
import type { Scheme } from '../lib/appearance'
import { Segmented } from './Segmented'
import { SCHEMES_OFFERED, SCHEME_CHOICE_PART } from './SchemeChoice.shared'

export { SCHEMES_OFFERED, SCHEME_CHOICE_PART, SCHEME_CHOICE_WORDS } from './SchemeChoice.shared'

export type { Scheme } from '../lib/appearance'

export interface SchemeChoiceWords {
    /** The name of the group for a screen reader. */
    scheme: string
    system: string
    light: string
    dark: string
}

export interface SchemeChoiceProps {
    value: Scheme
    onValueChange: (value: Scheme) => void
    /** The schemes to select from, in their order. The default is system, light and dark. */
    schemes?: readonly Scheme[]
    /** Makes the control as wide as its container. */
    fill?: boolean
    className?: string
    words?: Partial<SchemeChoiceWords>
}

/**
 * A segmented control for the scheme: light, dark, or the scheme of the device. It is the scheme
 * row in the settings of an app, beside `ThemeCards` for the theme. System is first because it is
 * the look before the user selects one, and then light and dark. The control keeps no state.
 * `onValueChange` gets the selected scheme, and `useAppearance` or `useScheme` keeps and applies
 * it.
 */
export function SchemeChoice({
    value,
    onValueChange,
    schemes = SCHEMES_OFFERED,
    fill = false,
    className,
    words: given,
}: SchemeChoiceProps) {
    const words = useWords(SCHEME_CHOICE_PART, given)
    return (
        <Segmented
            label={words.scheme}
            value={value}
            options={schemes.map((scheme) => ({ value: scheme, label: words[scheme] }))}
            fill={fill}
            onValueChange={onValueChange}
            className={className}
        />
    )
}
