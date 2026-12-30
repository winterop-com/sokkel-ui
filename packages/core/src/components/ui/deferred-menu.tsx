'use client'

import type { ContextMenu as BaseContextMenu } from '@base-ui/react/context-menu'
import type { Menu as BaseMenu } from '@base-ui/react/menu'
import { mergeProps } from '@base-ui/react/merge-props'
import { useRender } from '@base-ui/react/use-render'
import { createContext, useContext, type KeyboardEvent, type MouseEvent } from 'react'
import { loadedPart, useMissed, useMissedRecord, useParts, useReplay, type StandInRender } from './deferred'
import { fetched, focusHandlers } from './deferred.shared'
import { standInOpens } from './deferred-menu.shared'

export { standInOpens } from './deferred-menu.shared'

type MenuParts = (typeof import('./menu-engine'))['Menu']

/** Base UI's menu handed down by a part that has it at once, such as a menu bar, whose menus are then never stand-ins. */
export const menuPartsAtOnce = createContext<MenuParts | undefined>(undefined)

type ContextMenuParts = (typeof import('./context-menu-engine'))['ContextMenu']

// Pure, so an app that draws no context menu bundles no context menu.
const menuParts = /* @__PURE__ */ fetched(() => import('./menu-engine').then((module) => module.Menu))
const contextMenuParts = /* @__PURE__ */ fetched(() => import('./context-menu-engine').then((module) => module.ContextMenu))

/** Loads the context menu, for a part that must not draw a stand-in first. It also answers after a failed load. */
export const contextMenuSettled = () => contextMenuParts.settled()

function useMenuParts(): MenuParts | undefined {
    const given = useContext(menuPartsAtOnce)
    return useParts(menuParts, given)
}

function useContextMenuParts(): ContextMenuParts | undefined {
    return useParts(contextMenuParts, undefined)
}

/**
 * A menu's trigger before the menu has arrived: the same element with the same attributes as Base
 * UI's closed trigger. A press on it opens the menu once the parts are here.
 */
function MenuTriggerStandIn({
    render,
    className,
    style,
    disabled: own = false,
    nativeButton = true,
    // The rest of the trigger's options only matter to the real one.
    openOnHover: _openOnHover,
    delay: _delay,
    closeDelay: _closeDelay,
    handle: _handle,
    payload: _payload,
    ...props
}: BaseMenu.Trigger.Props) {
    const missed = useMissedRecord()
    const disabled = own || missed?.disabled === true
    const state: BaseMenu.Trigger.State = { disabled, open: false }
    const load = menuParts.load
    const press = () => {
        if (disabled) return
        if (missed !== undefined) missed.press = true
        load()
    }
    const button = nativeButton
        ? { type: 'button' as const, tabIndex: 0, disabled }
        : { role: 'button', tabIndex: disabled ? -1 : 0, 'aria-disabled': disabled || undefined }
    return useRender({
        defaultTagName: 'button',
        render: render as StandInRender,
        state: { ...state },
        props: mergeProps<'button'>(
            {
                ...button,
                'aria-haspopup': 'menu',
                'aria-expanded': false,
                className: typeof className === 'function' ? className(state) : className,
                style: typeof style === 'function' ? style(state) : style,
                onPointerEnter: load,
                ...focusHandlers(missed, load),
                onMouseDown: (event: MouseEvent) => {
                    if (event.button === 0) press()
                },
                onClick: press,
                onKeyDown: (event: KeyboardEvent) => {
                    if (standInOpens(event.key, nativeButton)) press()
                },
            },
            props,
        ),
    })
}

/**
 * A context menu's trigger before the menu has arrived: the same element as Base UI's, keeping the
 * browser's own menu away. A right click on it opens the menu at its point once the parts are here.
 */
function ContextMenuTriggerStandIn({ render, className, style, ...props }: BaseContextMenu.Trigger.Props) {
    const missed = useMissedRecord()
    const state: BaseContextMenu.Trigger.State = { open: false }
    const load = contextMenuParts.load
    return useRender({
        defaultTagName: 'div',
        render: render as StandInRender,
        state: { ...state },
        props: mergeProps<'div'>(
            {
                className: typeof className === 'function' ? className(state) : className,
                style: { WebkitTouchCallout: 'none', ...(typeof style === 'function' ? style(state) : style) },
                onContextMenu: (event: MouseEvent) => {
                    if (missed?.disabled === true) return
                    event.preventDefault()
                    event.stopPropagation()
                    if (missed !== undefined) missed.point = { x: event.clientX, y: event.clientY }
                    load()
                },
                onTouchStart: load,
            },
            props,
        ),
    })
}

function MenuRoot({ children, ...props }: BaseMenu.Root.Props) {
    const Parts = useMenuParts()
    const inner = useMissed(children, props.disabled, Parts !== undefined)
    if (Parts === undefined) return typeof inner === 'function' ? null : inner
    return <Parts.Root {...props}>{inner}</Parts.Root>
}

function MenuTrigger(props: BaseMenu.Trigger.Props) {
    const Parts = useMenuParts()
    return Parts === undefined ? <MenuTriggerStandIn {...props} /> : <MenuTriggerReal Trigger={Parts.Trigger} {...props} />
}

function MenuTriggerReal({ Trigger, ref, onClick, ...props }: BaseMenu.Trigger.Props & { Trigger: MenuParts['Trigger'] }) {
    const replay = useReplay(ref)
    return <Trigger ref={replay.ref} onClick={replay.once(onClick)} {...props} />
}

function ContextMenuRoot({ children, ...props }: BaseContextMenu.Root.Props) {
    const Parts = useContextMenuParts()
    const inner = useMissed(children, props.disabled, Parts !== undefined)
    if (typeof inner === 'function') return null
    return Parts === undefined ? inner : <Parts.Root {...props}>{inner}</Parts.Root>
}

function ContextMenuTrigger(props: BaseContextMenu.Trigger.Props) {
    const Parts = useContextMenuParts()
    return Parts === undefined ? <ContextMenuTriggerStandIn {...props} /> : <ContextMenuTriggerReal Trigger={Parts.Trigger} {...props} />
}

function ContextMenuTriggerReal({
    Trigger,
    ref,
    onContextMenu,
    ...props
}: BaseContextMenu.Trigger.Props & { Trigger: ContextMenuParts['Trigger'] }) {
    const replay = useReplay(ref)
    return <Trigger ref={replay.ref} onContextMenu={replay.once(onContextMenu)} {...props} />
}

/** The menu's parts for a part drawn in a menu bar, which has them at once, else once they are fetched. */
function useMenuPartsHere(): MenuParts | undefined {
    return useContext(menuPartsAtOnce) ?? menuParts.get()
}

function loadedContextMenu(): ContextMenuParts | undefined {
    return contextMenuParts.get()
}

/**
 * Base UI's menu with the same parts and props, loaded on first use. Until the menu has arrived the
 * root draws its children and the trigger a stand-in that looks and reads as Base UI's closed trigger;
 * the menu is fetched once the page is drawn, or as soon as a trigger is pointed at, focused or
 * pressed, and a press on the stand-in opens the menu once it is here. The rest draw only in an open
 * menu, which never opens before.
 */
export const menu = {
    Root: MenuRoot,
    Trigger: MenuTrigger,
    Portal: /* @__PURE__ */ loadedPart(useMenuPartsHere, 'Portal'),
    Positioner: /* @__PURE__ */ loadedPart(useMenuPartsHere, 'Positioner'),
    Popup: /* @__PURE__ */ loadedPart(useMenuPartsHere, 'Popup'),
    Group: /* @__PURE__ */ loadedPart(useMenuPartsHere, 'Group'),
    GroupLabel: /* @__PURE__ */ loadedPart(useMenuPartsHere, 'GroupLabel'),
    Item: /* @__PURE__ */ loadedPart(useMenuPartsHere, 'Item'),
    LinkItem: /* @__PURE__ */ loadedPart(useMenuPartsHere, 'LinkItem'),
    CheckboxItem: /* @__PURE__ */ loadedPart(useMenuPartsHere, 'CheckboxItem'),
    CheckboxItemIndicator: /* @__PURE__ */ loadedPart(useMenuPartsHere, 'CheckboxItemIndicator'),
    RadioGroup: /* @__PURE__ */ loadedPart(useMenuPartsHere, 'RadioGroup'),
    RadioItem: /* @__PURE__ */ loadedPart(useMenuPartsHere, 'RadioItem'),
    RadioItemIndicator: /* @__PURE__ */ loadedPart(useMenuPartsHere, 'RadioItemIndicator'),
    SubmenuRoot: /* @__PURE__ */ loadedPart(useMenuPartsHere, 'SubmenuRoot'),
    SubmenuTrigger: /* @__PURE__ */ loadedPart(useMenuPartsHere, 'SubmenuTrigger'),
    Separator: /* @__PURE__ */ loadedPart(useMenuPartsHere, 'Separator'),
} as const

/** Base UI's context menu with the same parts and props, loaded on first use as `menu` is. */
export const contextMenu = {
    Root: ContextMenuRoot,
    Trigger: ContextMenuTrigger,
    Portal: /* @__PURE__ */ loadedPart(loadedContextMenu, 'Portal'),
    Positioner: /* @__PURE__ */ loadedPart(loadedContextMenu, 'Positioner'),
    Popup: /* @__PURE__ */ loadedPart(loadedContextMenu, 'Popup'),
    Group: /* @__PURE__ */ loadedPart(loadedContextMenu, 'Group'),
    GroupLabel: /* @__PURE__ */ loadedPart(loadedContextMenu, 'GroupLabel'),
    Item: /* @__PURE__ */ loadedPart(loadedContextMenu, 'Item'),
    CheckboxItem: /* @__PURE__ */ loadedPart(loadedContextMenu, 'CheckboxItem'),
    CheckboxItemIndicator: /* @__PURE__ */ loadedPart(loadedContextMenu, 'CheckboxItemIndicator'),
    RadioGroup: /* @__PURE__ */ loadedPart(loadedContextMenu, 'RadioGroup'),
    RadioItem: /* @__PURE__ */ loadedPart(loadedContextMenu, 'RadioItem'),
    RadioItemIndicator: /* @__PURE__ */ loadedPart(loadedContextMenu, 'RadioItemIndicator'),
    SubmenuRoot: /* @__PURE__ */ loadedPart(loadedContextMenu, 'SubmenuRoot'),
    SubmenuTrigger: /* @__PURE__ */ loadedPart(loadedContextMenu, 'SubmenuTrigger'),
    Separator: /* @__PURE__ */ loadedPart(loadedContextMenu, 'Separator'),
} as const
