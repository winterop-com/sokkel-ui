import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'

import { AddressInput, type Address, type Contact } from '@winterop-com/sokkel-ui/AddressInput'
import { Stack } from '@winterop-com/sokkel-ui/Layout'

/** A field of recipients as chips: empty, filled, with an address that is not one, and bare in a form. */
function Ground({ children }: { children: React.ReactNode }) {
    return (
        <Stack gap="lg" className="mx-auto w-full max-w-lg">
            {children}
        </Stack>
    )
}

const CONTACTS: Contact[] = [
    { name: 'Ada', address: 'ada@example.org' },
    { name: 'Grace', address: 'grace@example.org' },
    { name: 'Linus', address: 'linus@example.org' },
    { name: 'Margaret', address: 'margaret@example.org' },
    { name: 'Tidevann scheduler', address: 'scheduler@tidevann.example.org' },
    { name: 'Tidevann digest', address: 'digest@tidevann.example.org' },
]

function Live({
    start,
    label,
    bare = false,
    contacts,
    defaultText,
}: {
    start: Address[]
    label?: string
    bare?: boolean
    contacts?: Contact[]
    defaultText?: string
}) {
    const [value, setValue] = useState(start)
    return (
        <AddressInput
            value={value}
            onValueChange={setValue}
            label={label}
            bare={bare}
            contacts={contacts}
            defaultText={defaultText}
            className={bare ? 'border-b border-border' : undefined}
        />
    )
}

const meta: Meta = { title: 'Patterns/Address input', parameters: { frame: 'padded' } }
export default meta

/** No recipients yet. */
export const Empty: StoryObj = {
    render: () => (
        <Ground>
            <Live start={[]} />
        </Ground>
    ),
}

/** Named and bare addresses, and one marked because it has no dotted host. */
export const Filled: StoryObj = {
    render: () => (
        <Ground>
            <Live
                label="To"
                start={[
                    { address: 'grace@example.org', name: 'Grace' },
                    { address: 'linus@example.org' },
                    { address: 'margaret@example', name: 'Margaret' },
                ]}
            />
        </Ground>
    ),
}

/** Contacts offered as an address is typed, best match first; one already in the field is not offered again. */
export const Suggestions: StoryObj = {
    render: () => (
        <Ground>
            <Live label="To" contacts={CONTACTS} start={[{ address: 'grace@example.org', name: 'Grace' }]} defaultText="a" />
        </Ground>
    ),
}

/** Bare rows divided by rules, as the head of a message being written. */
export const Bare: StoryObj = {
    render: () => (
        <Ground>
            <Stack gap="none">
                <Live bare label="To" start={[{ address: 'ada@example.org', name: 'Ada' }]} />
                <Live bare label="Cc" start={[]} />
            </Stack>
        </Ground>
    ),
}
