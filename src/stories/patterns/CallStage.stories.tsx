import type { Meta, StoryObj } from '@storybook/react-vite'

import { CallBar } from '@winterop-com/sokkel-ui/CallBar'
import { CallStage } from '@winterop-com/sokkel-ui/CallStage'
import { CallTile } from '@winterop-com/sokkel-ui/CallTile'
import { pictureOf } from '../fixtures/portraits'

const meta: Meta = { title: 'Patterns/Conversation/Call stage', parameters: { frame: 'padded' } }
export default meta

/** Two on a call: their tiles on the call's dark ground in either scheme. */
export const Two: StoryObj = {
    render: () => (
        <CallStage>
            <CallTile name="Ada Berg" image={pictureOf('ada')} />
            <CallTile name="Grace Holm" image={pictureOf('grace')} muted />
        </CallStage>
    ),
}

/** Four on a call with the call bar floating over the stage's foot, room kept under the last row. */
export const WithBar: StoryObj = {
    name: 'With bar',
    render: () => (
        <CallStage bar={<CallBar muted={false} onMutedChange={() => {}} onLeave={() => {}} />}>
            <CallTile name="Ada Berg" image={pictureOf('ada')} />
            <CallTile name="Grace Holm" image={pictureOf('grace')} muted />
            <CallTile name="Linus Dahl" image={pictureOf('linus')} handRaised />
            <CallTile name="Margaret Lund" muted />
        </CallStage>
    ),
}
