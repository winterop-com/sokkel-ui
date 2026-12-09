import { AssistantReply } from '@winterop-com/sokkel-ui/AssistantReply'
import { Composer } from '@winterop-com/sokkel-ui/Composer'
import { Conversation } from '@winterop-com/sokkel-ui/Conversation'
import { Bubble, BubbleContent } from '@winterop-com/sokkel-ui/primitives/bubble'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@winterop-com/sokkel-ui/primitives/empty'
import { Message, MessageContent } from '@winterop-com/sokkel-ui/primitives/message'
import { Bot, Box } from 'lucide-react'
import { useState } from 'react'

/** One turn of the chat. */
export type Turn = { id: string; who: 'person'; text: string } | { id: string; who: 'assistant'; text: string; time: string }

/** Asks the scene's assistant about the selected object, which stands in the composer as its context. */
export function Chat({
    turns,
    context,
    onAsk,
}: {
    turns: readonly Turn[]
    /** The selected object, as the composer's context. */
    context: { id: string; name: string } | undefined
    onAsk: (text: string, withContext: boolean) => void
}) {
    const [draft, setDraft] = useState('')
    // The person can take the object out of the context; picking another puts the context back.
    const [dropped, setDropped] = useState<string | null>(null)
    const withContext = context !== undefined && dropped !== context.id
    const send = () => {
        const text = draft.trim()
        if (text === '') return
        onAsk(text, withContext)
        setDraft('')
    }
    return (
        <Conversation
            composer={
                <Composer
                    value={draft}
                    onValueChange={setDraft}
                    onSend={send}
                    layout="stacked"
                    context={withContext ? [{ id: context.id, label: context.name, icon: <Box aria-hidden /> }] : []}
                    onRemoveContext={(id) => setDropped(id)}
                    note={withContext ? `Changes apply to ${context.name}; undo takes them back.` : 'Select an object to ask about it.'}
                />
            }
        >
            {turns.length === 0 ? (
                <Empty>
                    <EmptyHeader>
                        <EmptyTitle>Ask for a change</EmptyTitle>
                        <EmptyDescription>Try “move it up 2”, “turn 45”, “make it red” or “add a buoy”.</EmptyDescription>
                    </EmptyHeader>
                </Empty>
            ) : (
                turns.map((turn) =>
                    turn.who === 'person' ? (
                        <Message key={turn.id} align="end">
                            <MessageContent>
                                <Bubble align="end" variant="secondary">
                                    <BubbleContent>{turn.text}</BubbleContent>
                                </Bubble>
                            </MessageContent>
                        </Message>
                    ) : (
                        <AssistantReply
                            key={turn.id}
                            mark={<Bot aria-hidden />}
                            name="Scene assistant"
                            time={turn.time}
                            content={turn.text}
                            state="done"
                        />
                    ),
                )
            )}
        </Conversation>
    )
}
