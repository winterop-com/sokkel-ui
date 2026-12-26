'use client'

import { useWords } from '../lib/words'
import { SignUp, type SignUpProps, type SignUpWords } from './SignUp'
import { SETUP_PART } from './Setup.shared'

export { SETUP_PART, SETUP_WORDS } from './Setup.shared'

export interface SetupWords {
    title: string
    /** The heading above the app's own fields. */
    fields: string
    /** The heading above the fields of the first account. */
    account: string
    submit: string
    busy: string
}

export interface SetupProps extends Omit<SignUpProps, 'words' | 'fieldsTitle' | 'accountTitle' | 'signInHref' | 'onSignIn'> {
    words?: Partial<SetupWords>
    /** The words of the account fields, as for `SignUp`. */
    fieldWords?: Partial<Omit<SignUpWords, keyof SetupWords>>
}

/**
 * The first screen of a new installation, to set it up and create its first account. It is the form
 * of `SignUp`, beside the same brand pane. The app's own `fields` are first, below their own heading
 * (such as the name and address of the service). Then come the name, email address and new password
 * of the account, below their heading.
 *
 * The issue of each field shows after the user leaves the field. Every issue shows when the user
 * submits a form with issues, so `onSubmit` gets only valid values. `issues`, `error`, `busy` and
 * `ready` are the same as for `SignUp`. There is no link to sign in, because no account exists yet.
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
