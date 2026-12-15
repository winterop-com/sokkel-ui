import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'

import { ChoiceList } from '@winterop-com/sokkel-ui/ChoiceList'
import { Money } from '@winterop-com/sokkel-ui/Money'
import { PersonRow } from '@winterop-com/sokkel-ui/PersonRow'
import { pictureOf } from '../fixtures/portraits'

const meta: Meta = { title: 'Primitives/Inputs/Choice list', parameters: { frame: 'column' } }
export default meta

const ON_FAILURE = [
    { value: 'stop', label: 'Stop the run', description: 'Later steps are skipped and the run ends failed.' },
    { value: 'continue', label: 'Continue', description: 'Later steps run; the run ends completed with errors.' },
    { value: 'retry', label: 'Retry the step', description: 'Up to 3 times, 10s apart, then stop.' },
] as const

/** A few choices, each saying what it means; the chosen one is filled. */
export const Described: StoryObj = {
    render: function Render() {
        const [value, setValue] = useState<(typeof ON_FAILURE)[number]['value']>('retry')
        return <ChoiceList label="When a step fails" options={ON_FAILURE} value={value} onValueChange={setValue} className="max-w-md" />
    },
}

const PEOPLE = [
    { username: 'grace', email: 'grace@example.org', role: 'admin' },
    { username: 'linus', email: 'linus@example.org', role: 'editor' },
    { username: 'margaret', email: 'margaret@example.org', role: 'operator' },
] as const

/** Choosing a person: each choice is a person row. */
export const People: StoryObj = {
    render: function Render() {
        const [to, setTo] = useState<(typeof PEOPLE)[number]['username']>('grace')
        return (
            <ChoiceList
                label="New owner"
                value={to}
                onValueChange={setTo}
                className="max-w-md"
                options={PEOPLE.map((person) => ({
                    value: person.username,
                    label: (
                        <PersonRow name={person.username} image={pictureOf(person.username)} detail={person.email} aside={person.role} />
                    ),
                }))}
            />
        )
    },
}

const PLANS = [
    { value: 'starter', label: 'Starter', description: 'One project, nightly runs.', aside: <Money value={1900} currency="USD" /> },
    {
        value: 'team',
        label: 'Team',
        description: 'Five projects, hourly runs.',
        aside: <Money value={7200} was={9000} currency="USD" />,
    },
    {
        value: 'workspace',
        label: 'Workspace',
        description: 'Every project, runs on demand.',
        aside: <Money value={21000} was={24000} currency="USD" />,
    },
] as const

/** A value at each row's end, a price here, two of them lowered: the prices line up down the list. */
export const Aside: StoryObj = {
    render: function Render() {
        const [plan, setPlan] = useState<(typeof PLANS)[number]['value']>('team')
        return <ChoiceList label="Plan" options={PLANS} value={plan} onValueChange={setPlan} className="max-w-md" />
    },
}

/** Held while its form is sent: the choice stays shown, and a press, the arrows and Space leave it as it is. */
export const ReadOnly: StoryObj = {
    name: 'Read only',
    render: () => <ChoiceList label="Plan" options={PLANS} value="team" onValueChange={() => undefined} readOnly className="max-w-md" />,
}
