'use client'

import { ChevronDown, CircleAlert, PlugZap, RefreshCw, ServerCrash } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '../lib/cn'
import type { StatusMap } from '../lib/status'
import { Dot } from './Dot'
import { type RelativeTimeOptions } from './RelativeTime'
import { relativeTime } from './RelativeTime.shared'
import { useStatus } from './StatusProvider'
import { Badge } from './ui/badge'
import { Button } from './ui/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from './ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'
import { useWords } from '../lib/words'
import { SERVER_MENU_PART, SERVER_WELL, serverStates } from './ServerMenu.shared'

export { SERVER_MENU_MESSAGES, SERVER_MENU_PART, SERVER_MENU_WORDS, SERVER_WELL, serverStates } from './ServerMenu.shared'

/**
 * Whether the server answers: `up`, `down`, or `checking` while the app asks it. It can also be a
 * state that the app names in `states`, such as `degraded`.
 */
export type ServerState = 'up' | 'down' | 'checking' | (string & {})

/** The words of a server menu. */
export interface ServerMenuWords {
    up: string
    down: string
    checking: string
    /** The item that asks the server again. */
    check: string
    /** The name of the trigger for a screen reader, before the state. */
    label: string
    /** The line in the tooltip that tells when the app last asked the server. It gets the time since then in words. */
    checkedAt: (ago: string) => string
}

/** One thing that the app checks on the server, such as a service that the server needs. */
export interface ServerCheck {
    name: string
    /**
     * The state of the check. The menu finds it as it finds the server's own state: in `states`, then
     * in up, down and checking, then in the run states.
     */
    state: string
    /** A line after the state, such as the time of the answer or the reason for the failure. */
    detail?: ReactNode
}

export interface ServerMenuProps {
    /** The name of the server, such as the name of the deployment. */
    name: string
    /** The version that the server answers with. It shows in the code face beside the name. */
    version?: string
    /** The type of the deployment, such as `production` or `staging`. It shows beside the name in the tooltip and the menu. */
    environment?: string
    /** `up`, `down`, `checking`, or a state from `states`. */
    state: ServerState
    /**
     * The app's own states with their words and colors, such as `degraded` in warning and `unhealthy`
     * in critical. A state with the name `up`, `down` or `checking` changes the words or the color of
     * that state.
     */
    states?: StatusMap
    /**
     * Shows only the dot while the server is healthy (its state has the color good or succeeded) or
     * while the app asks it. In other states, the face shows the dot with the words of the state. The
     * name and the version stay in the menu and in the accessible name of the face.
     */
    quiet?: boolean
    /**
     * Every check behind the state, each with its dot, name, state and detail. They are in the menu,
     * and in a tooltip on the face below a head with the name, the environment and the version.
     */
    checks?: readonly ServerCheck[]
    /** When the app last asked the server. The tooltip shows it relative to `now`, "Checked 2 minutes ago". */
    checkedAt?: Date | number
    /** The time that `checkedAt` is relative to. The default is the clock when the tooltip opens. */
    now?: Date
    /** The locale of the time. The default is the reader's locale. */
    locale?: string
    /** The format of the time, as for `RelativeTime`, so that it reads as the other times in the app. */
    relative?: Omit<RelativeTimeOptions, 'locale'>
    /**
     * Called when the tooltip opens, unless the app already asks the server. The app can then ask
     * again, and the tooltip shows a new answer.
     */
    recheck?: () => void
    /**
     * A press on the face calls this and does not open the menu. Use it for an app that opens its own
     * pane about the server. There is then no menu, and thus no `facts`, `onCheck` or `children`.
     */
    onPress?: () => void
    /** Lines under the name in the menu: the address of the server, what it serves, how it stores data. */
    facts?: readonly ReactNode[]
    /** Asks the server again. It adds Check again to the menu, with an icon that turns while `checking`. */
    onCheck?: () => void
    /** The app's own items after Check again, as `DropdownMenuItem`s, such as a link to a page about the server. */
    children?: ReactNode
    /** Whether the menu is open at the start. */
    defaultOpen?: boolean
    className?: string
    words?: Partial<ServerMenuWords>
}

/**
 * The server that an app uses, for the actions of the top bar. It shows a dot in the color of the
 * state, the name of the server, and its version in the code face. The dot pulses while the app asks
 * the server. It opens a menu with the state in words, the facts about the server, Check again, and
 * the app's own items. On a phone, the name does not show, and the dot and the version stay.
 *
 * - `states` adds the app's own states, such as degraded and unhealthy.
 * - `quiet` shows only a dot until there is a problem.
 * - `checks` lists every check behind the state, in the menu and in a tooltip on the face. The head
 *   of the tooltip has the name, `environment` and version. With `checkedAt`, it also shows when the
 *   app last asked the server.
 * - `recheck` lets the app ask again when the tooltip opens.
 * - `onPress` makes the face a button that calls the app, in place of the menu.
 */
export function ServerMenu({
    name,
    version,
    state,
    states,
    environment,
    quiet = false,
    checks = [],
    checkedAt,
    now,
    locale,
    relative,
    recheck,
    onPress,
    facts = [],
    onCheck,
    children,
    defaultOpen,
    className,
    words: given,
}: ServerMenuProps) {
    const words = useWords(SERVER_MENU_PART, given)
    const known = serverStates(words, states)
    const look = useStatus(state, known)
    const said = look.label
    const checking = state === 'checking'
    const well = SERVER_WELL.has(look.color)
    const wrong = !well && !look.live
    const Icon = checking ? RefreshCw : state === 'down' ? ServerCrash : well ? PlugZap : CircleAlert
    const face = (
        <>
            <Dot color={look.css} className={cn(look.live && 'animate-pulse')} say={quiet && wrong ? said : undefined} />
            {!quiet && <span className="min-w-0 truncate max-md:hidden">{name}</span>}
            {!quiet && version !== undefined && (
                <Badge variant="secondary" className="font-mono">
                    {version}
                </Badge>
            )}
            {!quiet && onPress === undefined && <ChevronDown aria-hidden className="size-4 shrink-0 text-muted-foreground" />}
        </>
    )
    const buttonProps = {
        variant: 'ghost',
        size: 'sm',
        'aria-label': `${words.label}: ${name}${version === undefined ? '' : ` ${version}`}, ${said}`,
        onClick: onPress,
        className: cn('min-w-0 gap-2 px-2', className),
    } as const
    const button = <Button {...buttonProps} />
    const tip = checks.length > 0 || checkedAt !== undefined
    const tipped = (trigger: ReactNode) =>
        !tip ? (
            trigger
        ) : (
            <Tooltip
                onOpenChange={(open) => {
                    if (open && !checking) recheck?.()
                }}
            >
                {trigger}
                <TooltipContent side="bottom" align="end" className="flex max-w-sm flex-col items-stretch gap-1.5">
                    <TipHead
                        name={name}
                        environment={environment}
                        version={version}
                        checkedAt={checkedAt}
                        now={now}
                        locale={locale}
                        relative={relative}
                        words={words}
                    />
                    {checks.length > 0 && <CheckList checks={checks} states={known} />}
                </TooltipContent>
            </Tooltip>
        )
    if (onPress !== undefined)
        return tipped(!tip ? <Button {...buttonProps}>{face}</Button> : <TooltipTrigger render={button}>{face}</TooltipTrigger>)
    return (
        <DropdownMenu defaultOpen={defaultOpen}>
            {tipped(
                !tip ? (
                    <DropdownMenuTrigger render={button}>{face}</DropdownMenuTrigger>
                ) : (
                    <TooltipTrigger render={<DropdownMenuTrigger render={button} />}>{face}</TooltipTrigger>
                ),
            )}
            <DropdownMenuContent align="end" className="w-72">
                <DropdownMenuGroup>
                    <DropdownMenuLabel className="flex items-center gap-2">
                        <Icon aria-hidden className={cn('size-4 shrink-0', checking && 'animate-spin')} />
                        {said}
                    </DropdownMenuLabel>
                </DropdownMenuGroup>
                <div className="flex flex-col gap-1 px-2 pb-1.5 text-help text-muted-foreground">
                    <span className="font-medium text-foreground">
                        {name}
                        {environment !== undefined && <span className="ml-1.5 font-normal text-muted-foreground">{environment}</span>}
                        {quiet && version !== undefined && (
                            <span className="ml-1.5 font-mono font-normal text-muted-foreground">{version}</span>
                        )}
                    </span>
                    {facts.map((fact, index) => (
                        <span key={index}>{fact}</span>
                    ))}
                </div>
                {checks.length > 0 && (
                    <>
                        <DropdownMenuSeparator />
                        <div className="px-2 py-1.5 text-help">
                            <CheckList checks={checks} states={known} />
                        </div>
                    </>
                )}
                {(onCheck !== undefined || children !== undefined) && <DropdownMenuSeparator />}
                {onCheck !== undefined && (
                    <DropdownMenuItem closeOnClick={false} disabled={checking} onClick={onCheck}>
                        <RefreshCw aria-hidden className={cn(checking && 'animate-spin')} />
                        {checking ? words.checking : words.check}
                    </DropdownMenuItem>
                )}
                {children}
            </DropdownMenuContent>
        </DropdownMenu>
    )
}

/** The tooltip's head: the name, the environment and the version on a line, and when the server was last asked under it. */
function TipHead({
    name,
    environment,
    version,
    checkedAt,
    now,
    locale,
    relative,
    words,
}: {
    name: string
    environment?: string
    version?: string
    checkedAt?: Date | number
    now?: Date
    locale?: string
    relative?: Omit<RelativeTimeOptions, 'locale'>
    words: ServerMenuWords
}) {
    const when = checkedAt === undefined ? undefined : new Date(checkedAt)
    return (
        <div className="flex min-w-0 flex-col">
            <p className="flex min-w-0 items-baseline gap-1.5">
                <span className="min-w-0 truncate font-medium">{name}</span>
                {environment !== undefined && <span className="opacity-80">{environment}</span>}
                {version !== undefined && <span className="font-mono opacity-80">{version}</span>}
            </p>
            {when !== undefined && !Number.isNaN(when.getTime()) && (
                <p className="opacity-80">
                    <time dateTime={when.toISOString()}>
                        {words.checkedAt(relativeTime(when, now ?? new Date(), { ...relative, locale }))}
                    </time>
                </p>
            )}
        </div>
    )
}

/** The checks, one a line: the dot in its state's color, the name, the state's words and the detail. */
function CheckList({ checks, states }: { checks: readonly ServerCheck[]; states: StatusMap }) {
    return (
        <ul className="flex flex-col gap-1">
            {checks.map((check, index) => (
                <CheckLine key={`${check.name}-${index}`} check={check} states={states} />
            ))}
        </ul>
    )
}

function CheckLine({ check, states }: { check: ServerCheck; states: StatusMap }) {
    const look = useStatus(check.state, states)
    return (
        <li className="flex min-w-0 items-center gap-2">
            <Dot color={look.css} size="md" className={cn(look.live && 'animate-pulse')} />
            <span className="font-medium">{check.name}</span>
            <span className="opacity-80">{look.label}</span>
            {check.detail !== undefined && <span className="min-w-0 truncate opacity-80">{check.detail}</span>}
        </li>
    )
}
