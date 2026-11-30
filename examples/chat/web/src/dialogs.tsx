import { ConfirmDialog } from '@winterop-com/sokkel-ui/DialogShell'
import { PromptDialog } from '@winterop-com/sokkel-ui/PromptDialog'
import { useStore } from '@winterop-com/sokkel-ui/hooks/use-store'
import { go } from 'tidevann-shared/router'

import { channels, messages, PEOPLE, type Channel } from './data'
import { excerpt } from './format'
import { ask, asked, useChat } from './state'

/** A channel's name: lower-case letters, digits and dashes. */
const NAME = /^[a-z0-9][a-z0-9-]{1,39}$/

/** The questions a menu or a button asked, over the page: edit or delete a message, a new channel, a channel's topic. */
export function Dialogs() {
    const chat = useChat()
    const { edit, remove, channel } = useStore(asked)
    const topicOf: Channel | null = channel === null || channel === 'new' ? null : channel
    return (
        <>
            <PromptDialog
                open={edit !== null}
                onOpenChange={(open) => !open && ask({ edit: null })}
                title="Edit message"
                label="Message"
                defaultValue={edit?.text ?? ''}
                onSubmit={async (text) => {
                    if (edit === null) return
                    await messages.update(edit.id, { text: text.trim(), edited: Date.now() })
                }}
                words={{ submit: 'Save' }}
            />
            <ConfirmDialog
                open={remove !== null}
                onOpenChange={(open) => !open && ask({ remove: null })}
                question="Delete the message?"
                detail={remove === null ? undefined : `“${excerpt(remove.text, 80)}” is gone for everyone, with its replies.`}
                confirm={{
                    label: 'Delete',
                    destructive: true,
                    onConfirm: () => {
                        if (remove === null) return
                        const replies = chat.messages.filter((message) => message.parent === remove.id)
                        ask({ remove: null })
                        void Promise.all([...replies.map((reply) => messages.remove(reply.id)), messages.remove(remove.id)])
                    },
                }}
            />
            <PromptDialog
                open={channel === 'new'}
                onOpenChange={(open) => !open && ask({ channel: null })}
                title="New channel"
                description="Everyone in Tidevann joins it."
                label="Name"
                placeholder="larkspur-launch"
                help="Lower-case letters, digits and dashes."
                validate={(name) => {
                    if (!NAME.test(name)) return 'Use 2 to 40 lower-case letters, digits and dashes, starting with a letter or a digit.'
                    return chat.channels.some((one) => one.name === name || one.id === name) ? `#${name} is taken.` : null
                }}
                onSubmit={async (name) => {
                    const last = Math.max(0, ...chat.channels.filter((one) => one.kind !== 'direct').map((one) => one.place))
                    const now = Date.now()
                    const made = await channels.create(
                        {
                            name,
                            kind: 'channel',
                            topic: '',
                            members: PEOPLE.map((person) => person.id),
                            star: null,
                            place: last + 1,
                            read: now,
                            muted: false,
                            created: now,
                        },
                        name,
                    )
                    go(`/c/${made.id}`)
                }}
                words={{ submit: 'Create' }}
            />
            <PromptDialog
                open={topicOf !== null}
                onOpenChange={(open) => !open && ask({ channel: null })}
                title={topicOf === null ? 'Topic' : `Topic of #${topicOf.name}`}
                description="What the channel is for, shown in its header."
                label="Topic"
                defaultValue={topicOf?.topic ?? ''}
                allowEmpty
                onSubmit={async (topic) => {
                    if (topicOf !== null) await channels.update(topicOf.id, { topic: topic.trim() })
                }}
                words={{ submit: 'Save' }}
            />
        </>
    )
}
