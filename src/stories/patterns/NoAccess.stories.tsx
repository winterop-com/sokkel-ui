import type { Meta, StoryObj } from '@storybook/react-vite'
import { Send } from 'lucide-react'
import { useState } from 'react'

import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { NoAccess } from '@winterop-com/sokkel-ui/NoAccess'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { SelectField } from '@winterop-com/sokkel-ui/SelectField'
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

/**
 * A form as the way on: picking the project to continue in, as wide as the account card, with Sign out
 * under it.
 */
export const FormAction: StoryObj = {
    name: 'Form action',
    render: function Render() {
        const [project, setProject] = useState<string>()
        return (
            <NoAccess
                mark={<TidevannMark />}
                name="Tidevann"
                account="Grace"
                detail="grace@example.org"
                reason="Your account has no project yet. Pick the one to start in."
                onSignOut={() => undefined}
                action={
                    <Stack as="form" className="w-full" onSubmit={(event) => event.preventDefault()}>
                        <SelectField
                            id="start-project"
                            label="Project"
                            placeholder="Pick a project"
                            options={[
                                { value: 'harbor', label: 'harbor' },
                                { value: 'juniper', label: 'juniper' },
                                { value: 'larkspur', label: 'larkspur' },
                            ]}
                            value={project}
                            onValueChange={setProject}
                        />
                        <Button type="submit" disabled={project === undefined}>
                            Continue
                        </Button>
                    </Stack>
                }
            />
        )
    },
}
