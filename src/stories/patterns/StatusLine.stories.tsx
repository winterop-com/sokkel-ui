import type { Meta, StoryObj } from '@storybook/react-vite'

import { StatusItem, StatusLine } from '@winterop-com/sokkel-ui/StatusLine'
import { StatusServer } from '@winterop-com/sokkel-ui/StatusServer'
import { Stack } from '@winterop-com/sokkel-ui/Layout'

/** The foot strip in each tone, as the shell's foot draws it. */
function Lines() {
    return (
        <Stack gap="xl" className="min-h-svh bg-background p-6 text-foreground">
            <StatusLine note="import-orders is running" tone="live" live>
                <StatusItem label="run" code>
                    run_01JCF8Q2
                </StatusItem>
                <StatusItem>step 3 of 5</StatusItem>
            </StatusLine>
            <StatusLine note="248 runs, 12 failed">
                <StatusItem label="trace" code>
                    4bf92f35
                </StatusItem>
            </StatusLine>
            <StatusLine note="The event stream dropped; reconnecting" tone="warn" />
            <StatusLine note="The server stopped answering at 14:02" tone="error">
                <StatusItem>retry in 8s</StatusItem>
            </StatusLine>
            <StatusLine>
                <StatusItem label="branch" code>
                    main
                </StatusItem>
                <StatusItem>1.4.0</StatusItem>
            </StatusLine>
        </Stack>
    )
}

const meta: Meta = { title: 'Patterns/Frame/Status line' }
export default meta

/** The foot strip in each tone: live with a running run, plain, a warning, an error with its retry, and items alone. */
export const Tones: StoryObj = { render: () => <Lines /> }

/** The server in the foot, in each state the line says it in. */
function Servers() {
    return (
        <Stack gap="xl" className="min-h-svh bg-background p-6 text-foreground">
            <StatusLine note="248 runs, 12 failed">
                <StatusServer name="api.example.org" state="up" code />
            </StatusLine>
            <StatusLine note="Asking the server">
                <StatusServer name="api.example.org" state="checking" code />
            </StatusLine>
            <StatusLine note="The server stopped answering at 14:02" tone="error">
                <StatusItem>retry in 8s</StatusItem>
                <StatusServer name="api.example.org" state="down" code />
            </StatusLine>
            <StatusLine note="Exports run slowly">
                <StatusServer name="worker" state="degraded" states={{ degraded: { label: 'Degraded', color: 'warning' } }} />
            </StatusLine>
        </Stack>
    )
}

/** The server as one fact at the foot's end: a dot alone while it answers, pulsing while it is asked, and its state's words beside its name when it does not answer or names a state of the app's own. */
export const Server: StoryObj = { render: () => <Servers /> }
