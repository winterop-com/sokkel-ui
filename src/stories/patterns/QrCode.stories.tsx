import type { Meta, StoryObj } from '@storybook/react-vite'

import { CodeReadout } from '@winterop-com/sokkel-ui/CodeReadout'
import { Columns, Stack } from '@winterop-com/sokkel-ui/Layout'
import { QrCode } from '@winterop-com/sokkel-ui/QrCode'

/**
 * A text as a QR code for the camera of a phone. The page makes the code itself, dark on light in each
 * theme.
 */
const meta: Meta = { title: 'Patterns/Values/QR code', parameters: { frame: 'padded' } }
export default meta

const KEY = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP'
const SETUP = `otpauth://totp/Tidevann:ada@example.org?secret=${KEY}&issuer=Tidevann&algorithm=SHA1&digits=6&period=30`

/** A link to pair a screen, with a line under it. */
export const Plain: StoryObj = {
    render: () => (
        <QrCode
            value="https://tidevann.example.org/pair/481226"
            label="Code that pairs this screen"
            note="Scan it with your phone to pair this screen."
        />
    ),
}

/** The setup of an authenticator app, with the same key below for a person who cannot scan. */
export const Authenticator: StoryObj = {
    render: () => (
        <Stack gap="md">
            <QrCode value={SETUP} label="Code for your authenticator app" note="Scan it with your authenticator app." size={240} />
            <CodeReadout label="Setup key" value={KEY} group={4} note="Type this key if you cannot scan the code." />
        </Stack>
    ),
}

/** The same text at the lowest and the highest level: a higher level has more modules. */
export const Levels: StoryObj = {
    render: () => (
        <Columns count={2} min="sm" gap="md">
            <QrCode value={SETUP} label="Code at level L" level="L" size={280} note="Level L" />
            <QrCode value={SETUP} label="Code at level H" level="H" size={280} note="Level H" />
        </Columns>
    ),
}

/** A text that is too long for the size: a sentence in place of the code. */
export const TooLong: StoryObj = {
    render: () => <QrCode value={'nightly-export '.repeat(80)} label="Code of the run" note="Scan it to open the run." />,
}
