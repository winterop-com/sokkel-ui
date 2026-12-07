import * as React from 'react'
import {
    MessageScroller as MessageScrollerPrimitive,
    useMessageScroller,
    useMessageScrollerScrollable,
    useMessageScrollerVisibility,
} from '@shadcn/react/message-scroller'
import { cn } from '../../lib/cn'
import { useWords, type WordsPart } from '../../lib/words'

import { Button } from './button'
import { ArrowDownIcon } from 'lucide-react'

export type MessageScrollerProviderProps = React.ComponentProps<typeof MessageScrollerPrimitive.Provider>

function MessageScrollerProvider(props: MessageScrollerProviderProps) {
    return <MessageScrollerPrimitive.Provider {...props} />
}

export type MessageScrollerProps = React.ComponentProps<typeof MessageScrollerPrimitive.Root>

function MessageScroller({ className, ...props }: MessageScrollerProps) {
    return (
        <MessageScrollerPrimitive.Root
            data-slot="message-scroller"
            className={cn('group/message-scroller relative flex size-full min-h-0 flex-col overflow-hidden', className)}
            {...props}
        />
    )
}

export type MessageScrollerViewportProps = React.ComponentProps<typeof MessageScrollerPrimitive.Viewport>

function MessageScrollerViewport({ className, ...props }: MessageScrollerViewportProps) {
    return (
        <MessageScrollerPrimitive.Viewport
            data-slot="message-scroller-viewport"
            className={cn(
                'size-full min-h-0 min-w-0 scroll-fade-b scrollbar-thin scrollbar-gutter-stable overflow-y-auto overscroll-contain contain-content data-autoscrolling:scrollbar-thumb-transparent data-autoscrolling:scrollbar-track-transparent data-pending-scroll:invisible',
                className,
            )}
            {...props}
        />
    )
}

export type MessageScrollerContentProps = React.ComponentProps<typeof MessageScrollerPrimitive.Content>

function MessageScrollerContent({ className, ...props }: MessageScrollerContentProps) {
    return (
        <MessageScrollerPrimitive.Content
            data-slot="message-scroller-content"
            className={cn('flex h-max min-h-full flex-col gap-6', className)}
            {...props}
        />
    )
}

export type MessageScrollerItemProps = React.ComponentProps<typeof MessageScrollerPrimitive.Item>

function MessageScrollerItem({ className, scrollAnchor = false, ...props }: MessageScrollerItemProps) {
    return (
        <MessageScrollerPrimitive.Item
            data-slot="message-scroller-item"
            scrollAnchor={scrollAnchor}
            className={cn('min-w-0 shrink-0 [contain-intrinsic-size:auto_10rem] [content-visibility:auto]', className)}
            {...props}
        />
    )
}

/** The words a message scroller's jump button says to a screen reader, by the end it goes to. */
export interface MessageScrollerWords {
    toEnd: string
    toStart: string
}

export const MESSAGE_SCROLLER_WORDS: MessageScrollerWords = { toEnd: 'Scroll to end', toStart: 'Scroll to start' }

/** Where a catalog holds a message scroller's words. */
export const MESSAGE_SCROLLER_PART: WordsPart<MessageScrollerWords> = { id: 'messageScroller', words: MESSAGE_SCROLLER_WORDS }

export type MessageScrollerButtonProps = React.ComponentProps<typeof MessageScrollerPrimitive.Button> &
    Pick<React.ComponentProps<typeof Button>, 'variant' | 'size'>

function MessageScrollerButton({
    direction = 'end',
    className,
    children,
    render,
    variant = 'secondary',
    size = 'sm',
    ...props
}: MessageScrollerButtonProps) {
    const words = useWords(MESSAGE_SCROLLER_PART)
    return (
        <MessageScrollerPrimitive.Button
            data-slot="message-scroller-button"
            data-direction={direction}
            data-variant={variant}
            data-size={size}
            direction={direction}
            className={cn(
                'absolute inset-s-1/2 -translate-x-1/2 border-border bg-background text-foreground transition-[translate,scale,opacity] duration-base hover:bg-hover hover:text-foreground data-[active=false]:pointer-events-none data-[active=false]:scale-95 data-[active=false]:opacity-0 data-[active=false]:duration-400 data-[active=false]:ease-[cubic-bezier(0.7,0,0.84,0)] data-[active=true]:translate-y-0 data-[active=true]:scale-100 data-[active=true]:opacity-100 data-[active=true]:ease-[cubic-bezier(0.23,1,0.32,1)] data-[direction=end]:bottom-4 data-[direction=end]:data-[active=false]:translate-y-full data-[direction=start]:top-4 data-[direction=start]:data-[active=false]:-translate-y-full rtl:translate-x-1/2 data-[direction=start]:[&_svg]:rotate-180',
                className,
            )}
            render={render ?? <Button variant={variant} size={size} square />}
            {...props}
        >
            {children ?? (
                <>
                    <ArrowDownIcon />
                    <span className="sr-only">{direction === 'end' ? words.toEnd : words.toStart}</span>
                </>
            )}
        </MessageScrollerPrimitive.Button>
    )
}

export {
    MessageScrollerProvider,
    MessageScroller,
    MessageScrollerViewport,
    MessageScrollerContent,
    MessageScrollerItem,
    MessageScrollerButton,
    useMessageScroller,
    useMessageScrollerScrollable,
    useMessageScrollerVisibility,
}
