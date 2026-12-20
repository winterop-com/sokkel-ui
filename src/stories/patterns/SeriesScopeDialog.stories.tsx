import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'

import { SeriesScopeDialog, type SeriesAction, type SeriesScope } from '@winterop-com/sokkel-ui/calendar/SeriesScopeDialog'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'

/** The question a change to a repeating event asks: this event, this and the following ones, or all of them. */
const meta: Meta = { title: 'Patterns/Overlays/Series scope dialog', parameters: { frame: 'padded' } }
export default meta

function Ask({ action, scopes }: { action: SeriesAction; scopes?: readonly SeriesScope[] }) {
    const [open, setOpen] = useState(true)
    const [chosen, setChosen] = useState<SeriesScope | null>(null)
    return (
        <>
            <Button variant="outline" onClick={() => setOpen(true)}>
                {chosen === null ? 'Ask again' : `Chose ${chosen}`}
            </Button>
            <SeriesScopeDialog
                open={open}
                onOpenChange={setOpen}
                action={action}
                event="Planning"
                scopes={scopes}
                onSelect={(scope) => {
                    setChosen(scope)
                    setOpen(false)
                }}
            />
        </>
    )
}

/** Planning moved to another time: this event is chosen, Save makes the change. */
export const Change: StoryObj = { render: () => <Ask action="change" /> }

/** Planning deleted: the same question, its verb Delete in the critical tone. */
export const Delete: StoryObj = { render: () => <Ask action="delete" /> }

/** Two scopes only, for an app that cannot split a series: this event or all of them. */
export const TwoScopes: StoryObj = { name: 'Two scopes', render: () => <Ask action="change" scopes={['this', 'all']} /> }
