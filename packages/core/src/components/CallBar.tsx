'use client'

import { ChevronUp, Ellipsis, Hand, Mic, MicOff, PhoneOff, ScreenShare, SmilePlus, Video, VideoOff } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactElement, type ReactNode } from 'react'

import { useShortcuts, type KeyBinding } from '../hooks/use-shortcuts'
import { cn } from '../lib/cn'
import { isApple, keyLabels, type KeyChord } from '../lib/keys'
import { useWords } from '../lib/words'
import { ReactionBar, type QuickReaction, type ReactionBarWords, type ReactionPickerOptions } from './ReactionBar'
import { Button } from './ui/button'
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSeparator,
    DropdownMenuSub,
    DropdownMenuSubContent,
    DropdownMenuSubTrigger,
    DropdownMenuTrigger,
} from './ui/dropdown-menu'
import { Kbd } from './ui/kbd'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'
import { CALL_BAR_PART, CALL_BAR_SHORTCUTS } from './CallBar.shared'

export { CALL_BAR_PART, CALL_BAR_SHORTCUTS, CALL_BAR_WORDS } from './CallBar.shared'

/** One input or output that a call can use: a microphone, a camera, a speaker. */
export interface CallDevice {
    id: string
    label: string
}

/** A list of devices of one kind below its heading, such as the microphones or the speakers. The chosen device has a check. */
export interface CallDeviceList {
    id: string
    /** The heading of the list in the menu, such as Microphone or Speaker. */
    label: string
    devices: readonly CallDevice[]
    /** The id of the device in use. */
    selected?: string
    onSelect: (id: string) => void
}

/** A row that the app adds to the more menu of the bar: captions, a layout, settings. */
export interface CallBarItem {
    id: string
    label: string
    icon?: ReactNode
    onSelect: () => void
    /** On or off, for a row that toggles. The row shows a check for on. */
    checked?: boolean
    disabled?: boolean
}

/** The menus of the bar and its reactions. Only one is open at a time. */
export type CallBarMenu = 'microphone' | 'camera' | 'reactions' | 'more'

/** The keys that turn the microphone and the camera on and off. `false` binds no key. */
export interface CallBarShortcuts {
    microphone?: KeyChord | false
    camera?: KeyChord | false
}

/** The words of a call bar. */
export interface CallBarWords {
    /** The name of the bar. */
    label: string
    mute: string
    unmute: string
    /** The name of the chevron of the microphone, which opens its devices. */
    microphoneDevices: string
    cameraOff: string
    cameraOn: string
    /** The name of the chevron of the camera, which opens its devices. */
    cameraDevices: string
    /** The rows of the microphone and the camera in the more menu, in a narrow space. They open their devices. */
    microphone: string
    camera: string
    share: string
    reactions: string
    raiseHand: string
    more: string
    leave: string
    /** The heading of the bar's keys in the shortcuts dialog. */
    shortcutGroup: string
    /** The rows of the bar's keys in the shortcuts dialog. */
    shortcutMicrophone: string
    shortcutCamera: string
    /** The words of the reaction bar. */
    reactionBar: Partial<ReactionBarWords>
}

export interface CallBarProps {
    /** Whether the microphone is muted. The button is then in the critical tone. */
    muted?: boolean
    /** Adds the microphone button. Called with the new state on a press. */
    onMutedChange?: (muted: boolean) => void
    /** The devices of the microphone (microphones, speakers), in the menu of the chevron beside it. */
    microphones?: readonly CallDeviceList[]
    /** Whether the camera is off. The button is then in the critical tone. */
    cameraOff?: boolean
    /** Adds the camera button. Called with the new state on a press. */
    onCameraOffChange?: (off: boolean) => void
    /** The devices of the camera, in the menu of the chevron beside it. */
    cameras?: readonly CallDeviceList[]
    /** Whether the user shares the screen. The button then shows as pressed. */
    sharing?: boolean
    /** Adds the share button. */
    onSharingChange?: (sharing: boolean) => void
    /** Adds the reactions toggle, which shows the reaction bar above this bar. Called with the chosen emoji and its name. */
    onReact?: (emoji: string, name: string) => void
    /** The quick reactions. The default is `QUICK_REACTIONS`. */
    reactions?: readonly (string | QuickReaction)[]
    /** The options of the full list in the reaction bar: recent emoji, skin tone. */
    reactionPicker?: ReactionPickerOptions
    /** Whether the user's hand is raised. The button then shows as pressed. */
    handRaised?: boolean
    /** Adds the raise-hand button. */
    onHandRaisedChange?: (raised: boolean) => void
    /** The rows of the app in the more menu: captions, a layout, settings. */
    more?: readonly CallBarItem[]
    /** Adds the leave button. */
    onLeave?: () => void
    /** Which menu is open, when the app controls it. */
    openMenu?: CallBarMenu | null
    defaultOpenMenu?: CallBarMenu | null
    onOpenMenuChange?: (menu: CallBarMenu | null) => void
    /**
     * `floating` is a round bar with the ground of a popup, on top of the picture of the call.
     * `docked` is a strip across the bottom of the picture.
     */
    placement?: 'floating' | 'docked'
    /**
     * Binds the keys of the microphone and the camera while the bar is mounted. `true` uses
     * `CALL_BAR_SHORTCUTS`, and an object gives the app's own keys.
     */
    shortcuts?: boolean | CallBarShortcuts
    className?: string
    words?: Partial<CallBarWords>
}

/** How much the room holds: everything; the share and hand buttons moved into more; the device menus moved there too. */
type Room = 'wide' | 'mid' | 'narrow'

/** The room's widths, in rem, below which the bar moves controls into more. */
const MID = 36
const NARROW = 26

/** A round control on the bar, finger-sized below `md`. */
const ROUND = 'size-(--density-control-lg) rounded-full max-md:min-h-finger max-md:min-w-finger'

/** The floating bar's corners while it holds the reactions: round with its round controls, half a control and the bar's pad. */
const TRAY_CORNERS = 'rounded-[calc(var(--density-control-lg)/2+--spacing(1.5))]'

/** The bar's menus stand clear of the bar, its pad and edge. */
const MENU_OFFSET = 12

/** The bar's menus round as the bar does, padded so a row's corners stay inside theirs. */
const MENU_CORNERS = cn(TRAY_CORNERS, 'p-2')

/** A control at rest, pressed, and off; off is the critical tone, as a chip in it is. */
const REST = 'bg-muted text-foreground not-aria-disabled:hover:bg-hover'
const PRESSED = 'aria-pressed:bg-primary/12 aria-pressed:text-primary-ink aria-pressed:ring-1 aria-pressed:ring-primary/60'
const OFF = 'bg-critical/15 text-critical-ink not-aria-disabled:hover:bg-critical/25 not-aria-disabled:hover:text-critical-ink'

/** A shortcut's keys as this device writes them. */
function written(chord: KeyChord): string {
    const apple = isApple()
    return keyLabels(chord, apple).join(apple ? '' : ' ')
}

/** A shortcut as `aria-keyshortcuts` names it. */
function ariaKeys(chord: KeyChord): string {
    const held = [chord.mod === true && (isApple() ? 'Meta' : 'Control'), chord.alt === true && 'Alt', chord.shift === true && 'Shift']
    const key = chord.key.length === 1 ? chord.key.toUpperCase() : chord.key
    return [...held.filter((name): name is string => typeof name === 'string'), key].join('+')
}

/** A control with its name in the library's tooltip, and the key that does the same. */
function Tip({ label, keys, children, icon }: { label: string; keys?: string; children: ReactElement; icon: ReactNode }) {
    return (
        <Tooltip>
            <TooltipTrigger render={children}>{icon}</TooltipTrigger>
            <TooltipContent side="top">
                {label}
                {keys !== undefined && <Kbd>{keys}</Kbd>}
            </TooltipContent>
        </Tooltip>
    )
}

/** The device lists as radio groups under their headings. */
function DeviceGroups({ lists }: { lists: readonly CallDeviceList[] }) {
    return lists.map((list, index) => (
        <DropdownMenuGroup key={list.id}>
            {index > 0 && <DropdownMenuSeparator />}
            <DropdownMenuLabel>{list.label}</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={list.selected ?? ''} onValueChange={(value: string) => list.onSelect(value)}>
                {list.devices.map((device) => (
                    <DropdownMenuRadioItem key={device.id} value={device.id}>
                        {device.label}
                    </DropdownMenuRadioItem>
                ))}
            </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
    ))
}

/**
 * The controls of a video or audio call. The bar is round and floats on top of the call's picture,
 * or is docked across its bottom. Each control shows only with its handler:
 *
 * - the microphone and the camera, each with a chevron that opens the app's list of devices, with a
 *   check on the chosen one
 * - the share button for the screen
 * - the reactions, a toggle that shows the `ReactionBar` above the bar
 * - the raise-hand button
 * - more, with the app's own rows
 * - leave
 *
 * A muted microphone and a camera that is off are in the critical tone. A shared screen, a raised
 * hand and open reactions show as pressed.
 *
 * Every control is round, and large enough for a finger below `md`. The arrows move between the
 * buttons of the bar, and stop at the first and the last. `shortcuts` binds ⌘D and ⌘E (Ctrl on
 * other systems) for the microphone and the camera. Their tooltips and the shortcuts dialog show
 * the keys.
 *
 * The bar measures its space. Under 36rem, the share and hand buttons move into more. Under 26rem,
 * the device lists also move there, as submenus. Thus the bar never makes the page wider.
 */
export function CallBar({
    muted = false,
    onMutedChange,
    microphones = [],
    cameraOff = false,
    onCameraOffChange,
    cameras = [],
    sharing = false,
    onSharingChange,
    onReact,
    reactions,
    reactionPicker,
    handRaised = false,
    onHandRaisedChange,
    more = [],
    onLeave,
    openMenu,
    defaultOpenMenu = null,
    onOpenMenuChange,
    placement = 'floating',
    shortcuts = false,
    className,
    words: given,
}: CallBarProps) {
    const words = useWords(CALL_BAR_PART, given)
    const root = useRef<HTMLDivElement>(null)
    const tray = useRef<HTMLDivElement>(null)
    const reactionsToggle = useRef<HTMLButtonElement>(null)
    const trayId = useId()
    const [room, setRoom] = useState<Room>('wide')
    const [ownMenu, setOwnMenu] = useState<CallBarMenu | null>(defaultOpenMenu)
    const menu = openMenu === undefined ? ownMenu : openMenu
    const setMenu = (next: CallBarMenu | null) => {
        if (openMenu === undefined) setOwnMenu(next)
        onOpenMenuChange?.(next)
    }
    const opener = (name: CallBarMenu) => (open: boolean) => {
        if (open) setMenu(name)
        else if (menu === name) setMenu(null)
    }

    useLayoutEffect(() => {
        const element = root.current
        if (element === null) return
        const measure = () => {
            const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
            const width = element.clientWidth / rem
            // An element not laid out yet (width 0) keeps the room it has.
            if (width === 0) return
            setRoom(width < NARROW ? 'narrow' : width < MID ? 'mid' : 'wide')
        }
        measure()
        if (typeof ResizeObserver === 'undefined') return
        const watch = new ResizeObserver(measure)
        watch.observe(element)
        return () => watch.disconnect()
    }, [])

    const reacting = onReact !== undefined && menu === 'reactions'
    // The reactions open in the bar's own surface: focus goes to the first reaction, and a press outside the bar closes them.
    useEffect(() => {
        if (!reacting) return
        tray.current?.querySelector<HTMLButtonElement>('[data-reaction]')?.focus()
        const outside = (event: PointerEvent) => {
            const target = event.target as Node | null
            if (
                target !== null &&
                root.current?.contains(target) !== true &&
                !(target instanceof Element && target.closest('[data-slot="popover-content"]') !== null)
            )
                setMenu(null)
        }
        document.addEventListener('pointerdown', outside)
        return () => document.removeEventListener('pointerdown', outside)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [reacting])

    const keys = shortcuts === false ? undefined : { ...CALL_BAR_SHORTCUTS, ...(shortcuts === true ? {} : shortcuts) }
    const micKey = keys?.microphone === false ? undefined : keys?.microphone
    const cameraKey = keys?.camera === false ? undefined : keys?.camera
    const bindings: KeyBinding[] = []
    if (micKey !== undefined && onMutedChange !== undefined)
        bindings.push({
            ...micKey,
            id: 'call-microphone',
            label: words.shortcutMicrophone,
            group: words.shortcutGroup,
            inFields: 'inputs',
            run: () => onMutedChange(!muted),
        })
    if (cameraKey !== undefined && onCameraOffChange !== undefined)
        bindings.push({
            ...cameraKey,
            id: 'call-camera',
            label: words.shortcutCamera,
            group: words.shortcutGroup,
            inFields: 'inputs',
            run: () => onCameraOffChange(!cameraOff),
        })
    useShortcuts(bindings, [
        muted,
        cameraOff,
        onMutedChange,
        onCameraOffChange,
        micKey,
        cameraKey,
        words.shortcutMicrophone,
        words.shortcutCamera,
        words.shortcutGroup,
    ])

    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
        if (step === 0) return
        const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('[data-call-control]')]
        const at = buttons.indexOf(event.target as HTMLButtonElement)
        // A key from the reaction bar or a menu standing over the bar is theirs.
        if (at < 0) return
        event.preventDefault()
        // Like every list of choices, the bar stops at its first and last button.
        buttons[Math.min(Math.max(at + step, 0), buttons.length - 1)]?.focus()
    }

    const inline = room === 'wide'
    const devicesInline = room !== 'narrow'
    const moved = {
        share: !inline && onSharingChange !== undefined,
        hand: !inline && onHandRaisedChange !== undefined,
        microphones: !devicesInline && microphones.length > 0,
        cameras: !devicesInline && cameras.length > 0,
    }
    const movedAny = moved.share || moved.hand || moved.microphones || moved.cameras
    const control = (extra?: string) => cn(ROUND, REST, PRESSED, extra)

    /** A toggle with a chevron beside it opening its devices, joined as one round control. */
    const split = (
        name: 'microphone' | 'camera',
        off: boolean,
        onChange: ((off: boolean) => void) | undefined,
        lists: readonly CallDeviceList[],
        on: ReactNode,
        offIcon: ReactNode,
        label: string,
        devicesLabel: string,
        chord: KeyChord | undefined,
    ) => {
        if (onChange === undefined) return null
        const withDevices = devicesInline && lists.length > 0
        const toggle = (
            <Tip label={label} keys={chord === undefined ? undefined : written(chord)} icon={off ? offIcon : on}>
                <Button
                    data-call-control
                    data-off={off || undefined}
                    variant="ghost"
                    aria-label={label}
                    aria-keyshortcuts={chord === undefined ? undefined : ariaKeys(chord)}
                    onClick={() => onChange(!off)}
                    className={cn(control(), off && OFF, withDevices && 'rounded-r-none pr-0.5 pl-1')}
                />
            </Tip>
        )
        if (!withDevices) return toggle
        return (
            <div role="group" aria-label={label} className="flex shrink-0">
                {toggle}
                <DropdownMenu open={menu === name} onOpenChange={opener(name)}>
                    <Tip label={devicesLabel} icon={<ChevronUp aria-hidden />}>
                        <DropdownMenuTrigger
                            render={
                                <Button
                                    data-call-control
                                    variant="ghost"
                                    aria-label={devicesLabel}
                                    className={cn(ROUND, REST, 'w-6 rounded-l-none max-md:min-w-8 [&_svg]:size-3.5', off && OFF)}
                                />
                            }
                        />
                    </Tip>
                    <DropdownMenuContent side="top" align="start" sideOffset={MENU_OFFSET} className={MENU_CORNERS}>
                        <DeviceGroups lists={lists} />
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        )
    }

    const press = (pressed: boolean, label: string, icon: ReactNode, onChange: (next: boolean) => void) => (
        <Tip label={label} icon={icon}>
            <Button
                data-call-control
                variant="ghost"
                aria-label={label}
                aria-pressed={pressed}
                onClick={() => onChange(!pressed)}
                className={control()}
            />
        </Tip>
    )

    const hasMore = more.length > 0 || movedAny
    return (
        <div
            ref={root}
            data-slot="call-bar"
            data-placement={placement}
            className={cn(
                'flex w-full min-w-0 justify-center',
                placement === 'docked' && 'border-t border-border bg-background px-3 py-2',
                className,
            )}
        >
            <div
                data-slot="call-bar-panel"
                className={cn(
                    'flex max-w-full min-w-0 flex-col items-center gap-1.5',
                    placement === 'floating' &&
                        cn(
                            'border border-border-strong bg-popover p-1.5 text-popover-foreground shadow-pop',
                            reacting ? TRAY_CORNERS : 'rounded-full',
                        ),
                )}
            >
                {reacting && (
                    <div
                        ref={tray}
                        id={trayId}
                        data-slot="call-bar-tray"
                        onKeyDown={(event) => {
                            if (event.key !== 'Escape' || event.defaultPrevented) return
                            event.preventDefault()
                            setMenu(null)
                            reactionsToggle.current?.focus()
                        }}
                        className="flex max-w-full min-w-0 justify-center"
                    >
                        <ReactionBar
                            onReact={onReact}
                            reactions={reactions}
                            picker={reactionPicker}
                            pickerPopup={{ sideOffset: MENU_OFFSET, className: TRAY_CORNERS }}
                            framed={false}
                            words={{ label: words.reactions, ...words.reactionBar }}
                        />
                    </div>
                )}
                <div
                    role="toolbar"
                    aria-label={words.label}
                    onKeyDown={onKeyDown}
                    className="flex max-w-full min-w-0 flex-wrap items-center justify-center gap-2"
                >
                    {split(
                        'microphone',
                        muted,
                        onMutedChange,
                        microphones,
                        <Mic aria-hidden />,
                        <MicOff aria-hidden />,
                        muted ? words.unmute : words.mute,
                        words.microphoneDevices,
                        micKey,
                    )}
                    {split(
                        'camera',
                        cameraOff,
                        onCameraOffChange,
                        cameras,
                        <Video aria-hidden />,
                        <VideoOff aria-hidden />,
                        cameraOff ? words.cameraOn : words.cameraOff,
                        words.cameraDevices,
                        cameraKey,
                    )}
                    {inline && onSharingChange !== undefined && press(sharing, words.share, <ScreenShare aria-hidden />, onSharingChange)}
                    {onReact !== undefined && (
                        <Tip label={words.reactions} icon={<SmilePlus aria-hidden />}>
                            <Button
                                ref={reactionsToggle}
                                data-call-control
                                variant="ghost"
                                aria-label={words.reactions}
                                aria-pressed={reacting}
                                aria-expanded={reacting}
                                aria-controls={reacting ? trayId : undefined}
                                onClick={() => setMenu(reacting ? null : 'reactions')}
                                className={control()}
                            />
                        </Tip>
                    )}
                    {inline &&
                        onHandRaisedChange !== undefined &&
                        press(handRaised, words.raiseHand, <Hand aria-hidden />, onHandRaisedChange)}
                    {hasMore && (
                        <DropdownMenu open={menu === 'more'} onOpenChange={opener('more')}>
                            <Tip label={words.more} icon={<Ellipsis aria-hidden />}>
                                <DropdownMenuTrigger
                                    render={<Button data-call-control variant="ghost" aria-label={words.more} className={control()} />}
                                />
                            </Tip>
                            <DropdownMenuContent side="top" align="center" sideOffset={MENU_OFFSET} className={MENU_CORNERS}>
                                {moved.microphones && (
                                    <DropdownMenuSub>
                                        <DropdownMenuSubTrigger>
                                            <Mic aria-hidden />
                                            {words.microphone}
                                        </DropdownMenuSubTrigger>
                                        <DropdownMenuSubContent>
                                            <DeviceGroups lists={microphones} />
                                        </DropdownMenuSubContent>
                                    </DropdownMenuSub>
                                )}
                                {moved.cameras && (
                                    <DropdownMenuSub>
                                        <DropdownMenuSubTrigger>
                                            <Video aria-hidden />
                                            {words.camera}
                                        </DropdownMenuSubTrigger>
                                        <DropdownMenuSubContent>
                                            <DeviceGroups lists={cameras} />
                                        </DropdownMenuSubContent>
                                    </DropdownMenuSub>
                                )}
                                {moved.share && (
                                    <DropdownMenuCheckboxItem checked={sharing} onClick={() => onSharingChange?.(!sharing)}>
                                        <ScreenShare aria-hidden />
                                        {words.share}
                                    </DropdownMenuCheckboxItem>
                                )}
                                {moved.hand && (
                                    <DropdownMenuCheckboxItem checked={handRaised} onClick={() => onHandRaisedChange?.(!handRaised)}>
                                        <Hand aria-hidden />
                                        {words.raiseHand}
                                    </DropdownMenuCheckboxItem>
                                )}
                                {movedAny && more.length > 0 && <DropdownMenuSeparator />}
                                {more.map((item) =>
                                    item.checked === undefined ? (
                                        <DropdownMenuItem key={item.id} disabled={item.disabled} onClick={item.onSelect}>
                                            {item.icon}
                                            {item.label}
                                        </DropdownMenuItem>
                                    ) : (
                                        <DropdownMenuCheckboxItem
                                            key={item.id}
                                            checked={item.checked}
                                            disabled={item.disabled}
                                            onClick={item.onSelect}
                                        >
                                            {item.icon}
                                            {item.label}
                                        </DropdownMenuCheckboxItem>
                                    ),
                                )}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    )}
                    {onLeave !== undefined && (
                        <Tip
                            label={words.leave}
                            icon={
                                <>
                                    <PhoneOff aria-hidden />
                                    {inline && <span>{words.leave}</span>}
                                </>
                            }
                        >
                            <Button
                                data-call-control
                                aria-label={words.leave}
                                onClick={onLeave}
                                className={cn(
                                    ROUND,
                                    'bg-critical text-critical-foreground not-aria-disabled:hover:bg-critical-hover',
                                    inline && 'w-auto px-4',
                                )}
                            />
                        </Tip>
                    )}
                </div>
            </div>
        </div>
    )
}
