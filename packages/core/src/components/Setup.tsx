'use client'

import { useWords } from '../lib/words'
import { SignUp, type SignUpProps, type SignUpWords } from './SignUp'
import { SETUP_PART } from './Setup.shared'

export { SETUP_PART, SETUP_WORDS } from './Setup.shared'

export interface SetupWords {
    title: string
    /** The heading over the app's own fields. */
    fields: string
    /** The heading over the first account's fields. */
    account: string
    submit: string
    busy: string
}

export interface SetupProps extends Omit<SignUpProps, 'words' | 'fieldsTitle' | 'accountTitle' | 'signInHref' | 'onSignIn'> {
    words?: Partial<SetupWords>
    /** The account fields' words, as `SignUp` takes them. */
    fieldWords?: Partial<Omit<SignUpWords, keyof SetupWords>>
}

/**
 * The screen a fresh installation opens on, to set it up and make its first account: `SignUp`'s
 * form with the app's own `fields` first under a heading of their own (such as the service's name
 * and address), then the account's name, email address and new password under theirs, beside the
 * same brand pane. Each field's issue shows once the field is left, and every issue when the form is
 * sent with any, so `onSubmit` hears only values that pass; `issues`, `error`, `busy` and `ready`
 * work as on `SignUp`. There is no link to signing in, as no account exists yet.
 */
export function Setup({ words: given, fieldWords, ...props }: SetupProps) {
    const words = useWords(SETUP_PART, given)
    return (
        <SignUp
            {...props}
            fieldsTitle={words.fields}
            accountTitle={words.account}
            words={{ ...fieldWords, title: words.title, submit: words.submit, busy: words.busy }}
        />
    )
}
