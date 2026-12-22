'use client'

import { Avatar } from '@base-ui/react/avatar'
import { LogOut, ShieldX } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '../lib/cn'
import type { DesktopWindow } from '../lib/desktop'
import { useWords } from '../lib/words'
import { AppBar } from './AppBar'
import { Button } from './ui/button'
import { NO_ACCESS_PART, initialOf } from './NoAccess.shared'

export { NO_ACCESS_PART, NO_ACCESS_WORDS, initialOf } from './NoAccess.shared'

export interface NoAccessWords {
    title: string
    /** Why, said under the title when the app gives no `reason` of its own. */
    reason: string
    /** Over the account's name. */
    signedInAs: string
    signOut: string
}

export interface NoAccessProps {
    /** The app's mark, at the start of its bar. */
    mark?: ReactNode
    /** The app's name, in its bar after the mark. */
    name?: string
    /** Who is signed in. */
    account: string
    /** A line under the account's name, such as the address or the role it holds. */
    detail?: ReactNode
    /** The account's picture, drawn over its initial once it has loaded. */
    image?: string
    /** Why this account cannot use the app, such as the role it lacks; a general line when not given. */
    reason?: ReactNode
    /** Signs the account out, so another can sign in. */
    onSignOut: () => void
    /** A sign-out under way: its button waits. */
    busy?: boolean
    /**
     * Another way on beside Sign out, such as a button that asks for access. The row is the card's
     * width, so an action that takes the full width (a form) is as wide as the card, with Sign out
     * under it.
     */
    action?: ReactNode
    /** The icon over the title; a crossed shield by default. */
    icon?: ReactNode
    /** The desktop window the screen stands in, when its native title bar is hidden; leave it off in a browser. */
    desktop?: DesktopWindow
    className?: string
    words?: Partial<NoAccessWords>
}

/**
 * The full-window screen for an account that is signed in but cannot use the app, drawn outside the
 * shell: the app's bar with its `mark` and `name`, and under it, centered, a title saying there is
 * no access and the `reason` why, who is signed in (`account`, with a `detail` such as the address
 * and the `image`, or else the initial), and Sign out, with an `action` of the app's beside it, such
 * as asking for access. With `desktop` the bar is the window's title strip.
 */
export function NoAccess({
    mark,
    name,
    account,
    detail,
    image,
    reason,
    onSignOut,
    busy = false,
    action,
    icon,
    desktop,
    className,
    words: given,
}: NoAccessProps) {
    const words = useWords(NO_ACCESS_PART, given)
    return (
        <div data-slot="no-access" className={cn('flex min-h-svh w-full flex-col bg-background text-foreground', className)}>
            <AppBar mark={mark} trail={name === undefined ? undefined : [{ label: name }]} palette={false} desktop={desktop} />
            <main className="flex flex-1 items-center justify-center px-5 py-10">
                <div className="flex w-full max-w-md flex-col items-center gap-6 text-center">
                    <span className="flex size-12 items-center justify-center rounded-surface bg-muted text-muted-foreground [&_svg]:size-6">
                        {icon ?? <ShieldX aria-hidden />}
                    </span>
                    <div className="flex flex-col gap-2">
                        <h1 className="text-page-title">{words.title}</h1>
                        <p className="text-sm text-balance text-muted-foreground">{reason ?? words.reason}</p>
                    </div>
                    <div className="flex w-full min-w-0 items-center gap-3 rounded-surface border border-border bg-card px-4 py-3 text-left">
                        <Avatar.Root className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                            {image !== undefined && <Avatar.Image src={image} alt="" className="size-full object-cover" />}
                            <Avatar.Fallback className="flex size-full items-center justify-center">{initialOf(account)}</Avatar.Fallback>
                        </Avatar.Root>
                        <div className="flex min-w-0 flex-col">
                            <span className="text-help text-muted-foreground">{words.signedInAs}</span>
                            <span className="truncate font-medium">{account}</span>
                            {detail !== undefined && <span className="truncate text-xs text-muted-foreground">{detail}</span>}
                        </div>
                    </div>
                    <div className="flex w-full flex-wrap justify-center gap-2">
                        {action}
                        <Button variant="outline" busy={busy} onClick={onSignOut}>
                            <LogOut data-icon="inline-start" aria-hidden />
                            {words.signOut}
                        </Button>
                    </div>
                </div>
            </main>
        </div>
    )
}
