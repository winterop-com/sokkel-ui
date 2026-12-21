import type { Meta, StoryObj } from '@storybook/react-vite'
import { Globe, Tag } from 'lucide-react'
import { useState } from 'react'

import { Setup } from '@winterop-com/sokkel-ui/Setup'
import type { SignUpField } from '@winterop-com/sokkel-ui/SignUp'
import { FlowLines } from '@winterop-com/sokkel-ui/SignInArt'
import { TidevannMark } from '../fixtures/TidevannMark'

/** The screen a fresh installation opens on: its own settings first, then the first account. */
const meta: Meta = { title: 'Patterns/Frame/Setup' }
export default meta

const BRAND = {
    mark: <TidevannMark />,
    name: 'Tidevann',
    facts: [{ label: 'version', value: '1.4.2' }],
}

/** The installation's own fields: what it is called, and where it is reached. */
const FIELDS: readonly SignUpField[] = [
    { id: 'service', label: 'Name', placeholder: 'Tidevann', help: 'Shown on the sign-in screen.', icon: <Tag aria-hidden /> },
    {
        id: 'address',
        label: 'Address',
        type: 'url',
        mono: true,
        placeholder: 'https://tidevann.example.org',
        icon: <Globe aria-hidden />,
        check: (value) => (/^https?:\/\/\S+$/.test(value.trim()) ? undefined : 'Enter an address that starts with https://'),
    },
]

/**
 * A fresh installation: its name and address, then the first account. Each field's issue shows once
 * it is left; sending holds the form for a moment, as a server setting up would.
 */
export const Fresh: StoryObj = {
    render: function Render() {
        const [busy, setBusy] = useState(false)
        return (
            <Setup
                {...BRAND}
                art={<FlowLines seed={15} />}
                eyebrow="Welcome to Tidevann"
                description="Name this installation and make the first account, which can invite the rest."
                fields={FIELDS}
                busy={busy}
                onSubmit={() => {
                    setBusy(true)
                    setTimeout(() => setBusy(false), 600)
                }}
            />
        )
    },
}

/** The last try refused: the reason over the submit, the values kept. */
export const Refused: StoryObj = {
    render: () => (
        <Setup
            {...BRAND}
            art={<FlowLines seed={4} />}
            fields={FIELDS}
            defaultValues={{
                fields: { service: 'Tidevann', address: 'https://tidevann.example.org' },
                name: 'Margaret',
                email: 'margaret@example.org',
                password: 'tidewater-2',
            }}
            error="The database did not answer. Check that it is running and try again."
            onSubmit={() => undefined}
        />
    ),
}
