'use client'

import { Avatar } from '@base-ui/react/avatar'
import { ChevronsUpDown, Keyboard, LogIn, LogOut, Palette, Settings, User, type LucideIcon } from 'lucide-react'
import { useContext } from 'react'

import { ShortcutRegistry, useShortcuts } from '../hooks/use-shortcuts'
import { cn } from '../lib/cn'
import { POPUP } from '../lib/popup'
import { useWords } from '../lib/words'
import { RailCollapsed, RailStripFoot, ShellDrawer, ShellShortcuts } from './shell-context'
import { menu as Menu } from './ui/deferred-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'
import { ACCOUNT_MENU_PART } from './AccountMenu.shared'

export { ACCOUNT_MENU_PART, ACCOUNT_MENU_WORDS } from './AccountMenu.shared'

/** A row that an app adds to the account menu: its words, its icon and its action. */
export interface AccountMenuRow {
    id: string
    label: string
    icon?: LucideIcon
    /** The keys that do the same outside the menu, shown at the end of the row. */
    keys?: string
    onSelect: () => void
}

export interface AccountMenuProps {
    name: string
    /** The person's picture. It replaces the initial after it loads. */
    image?: string
    /**
     * A short word about the account, such as its role ("admin"). It shows in the muted color beside the
     * name, in the expanded face and in the head of the menu.
     *
     * The name has priority for the space. Where the row is narrower than 13rem, as in a narrow rail, the
     * face leaves the word out and only the menu's head shows it. A collapsed face is the avatar alone, and
     * never shows the word.
     */
    detail?: string
    /** Where the person is signed in: a host, an instance or a version, in the code face. */
    where?: string
    collapsed?: boolean
    /** No one is signed in. The avatar is a neutral figure in place of an initial or picture, and there is no sign-out. */
    local?: boolean
    onSettings?: () => void
    /**
     * Opens the appearance settings: the theme, the scheme and the density. The menu itself has no scheme
     * choice. The user chooses light or dark in Settings and in the command palette.
     */
    onAppearance?: () => void
    /**
     * Opens the app's own keyboard shortcuts from the menu. Outside a `Shell`, the `?` key also opens them
     * when no field has the focus.
     *
     * In a `Shell` with `shortcuts`, the menu opens the shell's shortcuts without this prop. The shell binds
     * `?` one time, for any number of account menus in the frame.
     */
    onShortcuts?: () => void
    onSignOut?: () => void
    /**
     * Signs the person in. The menu shows it in place of Sign out where no one is signed in: with `local`, or
     * where there is no `onSignOut`.
     */
    onSignIn?: () => void
    /** More rows, each with its icon, before Sign out. */
    extra?: readonly AccountMenuRow[]
    /** Whether the menu is open at the start. */
    defaultOpen?: boolean
    words?: Partial<AccountMenuWords>
}

/**
 * The account control in the foot cell of the rail. It is a full-cell row with the initial, the name and a
 * chevron, and `detail`, such as a role, shows muted beside the name. The row opens a menu upward, and the
 * head of the menu shows who is signed in and where. With `image`, the picture replaces the initial after it
 * loads. The initial stays if the picture fails.
 *
 * - Expanded, the control fills the cell from edge to edge.
 * - Collapsed, it is the picture or the initial alone.
 * - In the foot of a strip (`Rail` `variant="strip"`, with or without its labels), it shows its compact face
 *   for any value of `collapsed`. This is the avatar alone, in the center of a square tile as large as the
 *   strip's other foot controls. The library's tooltip shows the name, and the same menu opens beside the
 *   strip.
 * - In the shell's drawer on a narrow window, it is expanded, as the rail is there. A row that the user
 *   chooses in the menu also closes the drawer.
 *
 * Appearance (`onAppearance`) opens the appearance settings. The user chooses the scheme there and in the
 * command palette, never in the menu itself. On a phone, the rows are tall enough for a finger. Keyboard
 * shortcuts is left out there, because a phone has no keyboard.
 *
 * Every app has this control in the foot of the rail, also before the app has sign-in. Then it is `local`:
 * its name is the local user or "Local", its avatar is a neutral figure, and it has no sign-out. Thus the
 * frame looks the same in every app. `onSignIn` adds Sign in there.
 */
export function AccountMenu({
    name,
    image,
    detail,
    where,
    collapsed: kept = false,
    local = false,
    onSettings,
    onAppearance,
    onShortcuts,
    onSignOut,
    onSignIn,
    extra = [],
    defaultOpen = false,
    words: given,
}: AccountMenuProps) {
    const words = useWords(ACCOUNT_MENU_PART, given)
    const drawer = useContext(ShellDrawer)
    // A rail a screen narrows through the shell decides in place of the app's own.
    const narrowed = useContext(RailCollapsed)
    const strip = useContext(RailStripFoot)
    const collapsed = drawer === undefined && (narrowed ?? kept)
    const inShell = useContext(ShortcutRegistry) !== undefined
    const shellShortcuts = useContext(ShellShortcuts)
    // Outside a shell the menu binds `?` for the app's shortcuts; in one, the shell binds it.
    useShortcuts(!inShell && onShortcuts !== undefined ? [{ id: 'shortcuts', key: '?', label: words.shortcuts, run: onShortcuts }] : [], [
        inShell,
        onShortcuts,
        words.shortcuts,
    ])
    const openShortcuts = onShortcuts ?? shellShortcuts
    // The `?` beside Keyboard shortcuts is drawn only where the key works.
    const keyed = inShell ? shellShortcuts !== undefined : onShortcuts !== undefined
    // By code point, so a name that starts outside the basic plane keeps its whole first letter.
    const initial = ([...name][0] ?? '').toUpperCase()
    const avatar = (size: string) => (
        <Avatar.Root
            className={cn(
                `flex ${size} shrink-0 items-center justify-center overflow-hidden rounded-full text-xs font-semibold`,
                local ? 'bg-muted text-muted-foreground' : 'bg-primary text-primary-foreground',
            )}
        >
            {!local && image !== undefined && <Avatar.Image src={image} alt="" className="size-full object-cover" />}
            <Avatar.Fallback className="flex size-full items-center justify-center">
                {local ? <User className="size-[62%]" aria-hidden /> : <span aria-hidden>{initial}</span>}
            </Avatar.Fallback>
        </Avatar.Root>
    )
    // The button shows who is signed in, so its name says it too.
    const label = `${words.account}: ${name}${detail === undefined ? '' : `, ${detail}`}`
    const signedIn = !local && onSignOut !== undefined
    const leave = signedIn
        ? { label: words.signOut, icon: LogOut, onSelect: onSignOut }
        : onSignIn !== undefined && (local || onSignOut === undefined)
          ? { label: words.signIn, icon: LogIn, onSelect: onSignIn }
          : undefined
    return (
        <Menu.Root
            defaultOpen={defaultOpen}
            loopFocus={false}
            // A row chosen in the shell's drawer closes the drawer too, so what it opens is not drawn under it.
            onOpenChange={(open, details) => {
                if (!open && details.reason === 'item-press') drawer?.close()
            }}
        >
            {strip === undefined ? (
                <Menu.Trigger
                    aria-label={label}
                    className="@container mx-1.5 my-1 flex h-[calc(100%-0.5rem)] w-[calc(100%-0.75rem)] items-center gap-2.5 rounded-md pr-1.5 pl-2.5 text-sm outline-none hover:bg-hover focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid data-popup-open:bg-hover"
                >
                    {avatar('size-6')}
                    {!collapsed && (
                        <>
                            <span className="flex min-w-0 flex-1 items-baseline gap-1.5 text-left">
                                <span className="max-w-full shrink-0 truncate font-medium">{name}</span>
                                {detail !== undefined && (
                                    <span className="min-w-0 truncate text-xs text-muted-foreground @max-[13rem]:hidden">{detail}</span>
                                )}
                            </span>
                            <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                        </>
                    )}
                </Menu.Trigger>
            ) : (
                <Tooltip>
                    <TooltipTrigger
                        render={
                            <Menu.Trigger
                                aria-label={label}
                                className={cn(
                                    'flex shrink-0 items-center justify-center rounded-md outline-none hover:bg-hover focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid data-popup-open:bg-hover',
                                    strip === 'labels' ? 'size-(--density-control-lg)' : 'size-(--density-control)',
                                )}
                            />
                        }
                    >
                        {avatar(strip === 'labels' ? 'size-8' : 'size-6')}
                    </TooltipTrigger>
                    <TooltipContent side="right" sideOffset={8}>
                        {name}
                    </TooltipContent>
                </Tooltip>
            )}
            <Menu.Portal>
                <Menu.Positioner
                    className="isolate z-popover outline-none"
                    // Beside a strip, level with its foot; over the foot cell elsewhere.
                    side={strip === undefined ? 'top' : 'right'}
                    align={strip === undefined ? 'start' : 'end'}
                    sideOffset={strip === undefined ? 4 : 8}
                    alignOffset={strip === undefined ? 4 : 0}
                >
                    <Menu.Popup data-slot="dropdown-menu-content" className={cn(POPUP, 'w-64 p-1')}>
                        <div className="flex items-center gap-2.5 px-2 py-2">
                            {avatar('size-8')}
                            <div className="min-w-0">
                                <p className="flex min-w-0 items-baseline gap-1.5 text-sm">
                                    <span className="min-w-0 truncate font-medium">{name}</span>
                                    {detail !== undefined && (
                                        <span className="min-w-0 truncate text-xs text-muted-foreground">{detail}</span>
                                    )}
                                </p>
                                {where !== undefined && <p className="truncate font-mono text-xs text-muted-foreground">{where}</p>}
                            </div>
                        </div>
                        <Separator />
                        {onSettings !== undefined && <Row icon={Settings} label={words.settings} onSelect={onSettings} />}
                        {onAppearance !== undefined && <Row icon={Palette} label={words.appearance} onSelect={onAppearance} />}
                        {openShortcuts !== undefined && (
                            <Row
                                icon={Keyboard}
                                label={words.shortcuts}
                                keys={keyed ? '?' : undefined}
                                onSelect={openShortcuts}
                                className="max-md:hidden"
                            />
                        )}
                        {extra.map((row) => (
                            <Row key={row.id} icon={row.icon} label={row.label} keys={row.keys} onSelect={row.onSelect} />
                        ))}
                        {leave !== undefined && (
                            <>
                                <Separator />
                                <Row {...leave} />
                            </>
                        )}
                    </Menu.Popup>
                </Menu.Positioner>
            </Menu.Portal>
        </Menu.Root>
    )
}

/** A row of the menu: a finger's height on a phone, its icon, its words and the keys that do the same. */
const ITEM =
    'flex h-(--density-control) cursor-default items-center gap-2.5 rounded-md px-2 text-sm outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground max-md:h-finger'

function Row({
    icon: Icon,
    label,
    keys,
    onSelect,
    className,
}: {
    icon?: LucideIcon
    label: string
    keys?: string
    onSelect: () => void
    className?: string
}) {
    return (
        <Menu.Item className={cn(ITEM, className)} onClick={onSelect}>
            {Icon === undefined ? (
                <span className="size-4 shrink-0" aria-hidden />
            ) : (
                <Icon className="size-4 text-muted-foreground" aria-hidden />
            )}
            {label}
            {keys !== undefined && <kbd className="ml-auto font-mono text-xs text-faint">{keys}</kbd>}
        </Menu.Item>
    )
}

function Separator() {
    return <div className="my-1 h-px bg-border" />
}

export interface AccountMenuWords {
    settings: string
    appearance: string
    shortcuts: string
    signOut: string
    signIn: string
    account: string
}
