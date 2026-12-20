import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'

import { SignUp, type SignUpValues } from '@winterop-com/sokkel-ui/SignUp'
import { LevelBars } from '@winterop-com/sokkel-ui/SignInArt'
import { TidevannMark } from '../fixtures/TidevannMark'

/** A sign-up screen, the sign-in screen's twin: the brand pane beside a form that makes an account. */
const meta: Meta = { title: 'Patterns/Frame/Sign up' }
export default meta

const BRAND = {
    mark: <TidevannMark />,
    name: 'Tidevann',
    facts: [
        { label: 'instance', value: 'tidevann.example.org' },
        { label: 'version', value: '1.4.2' },
    ],
    eyebrow: 'Welcome to Tidevann',
}

/** The addresses that already have an account in these stories. */
const TAKEN = ['ada@example.org', 'grace@example.org']

/**
 * A name, an email address and a new password, its rule under it, and a link back to signing in.
 * Each field's issue shows once it is left; ada@example.org and grace@example.org already have an
 * account, which the server says after a moment.
 */
export const Empty: StoryObj = {
    render: function Render() {
        const [busy, setBusy] = useState(false)
        const [issues, setIssues] = useState<Record<string, string>>({})
        const submit = (values: SignUpValues) => {
            setBusy(true)
            setTimeout(() => {
                setBusy(false)
                setIssues(TAKEN.includes(values.email.trim()) ? { email: 'That address already has an account.' } : {})
            }, 600)
        }
        return (
            <SignUp
                {...BRAND}
                art={<LevelBars seed={12} />}
                description="Make an account to follow the harbor's runs."
                busy={busy}
                issues={issues}
                onValuesChange={() => setIssues({})}
                onSubmit={submit}
                signInHref="#sign-in"
            />
        )
    },
}

/** Without the person's name, for a server that asks only for an address, and with a longer password rule. */
export const NoName: StoryObj = {
    name: 'No name',
    render: () => (
        <SignUp
            {...BRAND}
            art={<LevelBars seed={21} />}
            askName={false}
            minLength={12}
            onSubmit={() => undefined}
            onSignIn={() => undefined}
        />
    ),
}

/** The server refused the address: its issue shows at once at the field's end, with focus in it. */
export const Taken: StoryObj = {
    render: () => (
        <SignUp
            {...BRAND}
            art={<LevelBars seed={5} />}
            defaultValues={{ name: 'Ada', email: 'ada@example.org', password: 'tidewater-2' }}
            issues={{ email: 'That address already has an account.' }}
            onSubmit={() => undefined}
            signInHref="#sign-in"
        />
    ),
}

/** A try under way: the fields held, still focusable but taking no typing, and the submit saying so. */
export const Busy: StoryObj = {
    render: () => (
        <SignUp
            {...BRAND}
            art={<LevelBars seed={7} />}
            busy
            defaultValues={{ name: 'Linus', email: 'linus@example.org', password: 'tidewater-2' }}
            onSubmit={() => undefined}
        />
    ),
}
