import type { Meta, StoryObj } from '@storybook/react-vite'
import { Send } from 'lucide-react'
import { useState } from 'react'

import { NoAccess } from '@winterop-com/sokkel-ui/NoAccess'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { TidevannMark } from '../fixtures/TidevannMark'

/** The screen for an account that is signed in but cannot use the app, outside the shell. */
const meta: Meta = { title: 'Patterns/Feedback/No access' }
export default meta

/** The general reason, who is signed in and Sign out. */
export const Plain: StoryObj = {
    render: () => (
        <NoAccess mark={<TidevannMark />} name="Tidevann" account="Linus" detail="linus@example.org" onSignOut={() => undefined} />
    ),
}

/**
 * The app's own reason and a second way on: asking for access, which the button says once sent, and
 * Sign out, which waits while it is under way.
 */
export const AskAccess: StoryObj = {
    name: 'Ask for access',
    render: function Render() {
        const [asked, setAsked] = useState(false)
        const [leaving, setLeaving] = useState(false)
        return (
            <NoAccess
                mark={<TidevannMark />}
                name="Tidevann"
                account="Margaret"
                detail="margaret@example.org"
                reason="Your account is not a member of the harbor project. A project admin can add you."
                busy={leaving}
                onSignOut={() => setLeaving(true)}
                action={
                    <Button disabled={asked} onClick={() => setAsked(true)}>
                        <Send data-icon="inline-start" aria-hidden />
                        {asked ? 'Access asked for' : 'Ask for access'}
                    </Button>
                }
            />
        )
    },
}
