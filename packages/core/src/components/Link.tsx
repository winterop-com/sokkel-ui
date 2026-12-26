'use client'

import { createContext, useCallback, useContext, useMemo, type AnchorHTMLAttributes, type ReactNode, type Ref } from 'react'
import { isInternalLink } from './Link.shared'

export { isInternalLink } from './Link.shared'

/** The props of a link: the attributes of an anchor, with its ref. */
export interface LinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
    ref?: Ref<HTMLAnchorElement>
}

/** The props of a link that the app's router draws. The `href` is always given. */
export type RoutedLinkProps = LinkProps & { href: string }

/**
 * Draws a link with the app's router. It must spread every prop that it gets onto its anchor, also
 * `ref`, `className` and `onClick`. Thus the link stays a real link, and the library's own handlers
 * still run.
 */
export type LinkRender = (props: RoutedLinkProps) => ReactNode

export interface LinkProviderProps {
    /** Draws every internal link inside, such as `(props) => <RouterLink to={props.href} {...props} />`. */
    render: LinkRender
    /**
     * Decides which links go through `render`. The others are plain anchors. The default is
     * `isInternalLink`, which takes every path on the page's origin. Use this prop to exclude the
     * paths that the server answers and the router does not own, such as `/docs`.
     */
    internal?: (props: RoutedLinkProps) => boolean
    children: ReactNode
}

interface LinkSettings {
    render: LinkRender
    internal: (props: RoutedLinkProps) => boolean
}

const LinkContext = createContext<LinkSettings | null>(null)

/**
 * Sets how the library draws every link inside it. Use it once, at the app's root. An app with a
 * client router passes a `render` that draws its router's link. Then a press on a place, a crumb, a
 * card or a link in text moves without a reload. Each link is still a real anchor for a middle
 * click, Cmd-click or "Copy link address".
 *
 * Only internal links go through `render` (`isInternalLink`). A link that opens a new tab, a
 * download, or an address on another origin stays a plain anchor. `internal` replaces that test, so
 * that an app's renderer can also take external links. A provider inside another one replaces it
 * for its own part of the page. Without a provider, every link is a plain anchor.
 */
export function LinkProvider({ render, internal = isInternalLink, children }: LinkProviderProps) {
    const settings = useMemo(() => ({ render, internal }), [render, internal])
    return <LinkContext.Provider value={settings}>{children}</LinkContext.Provider>
}

/**
 * The function that draws a link as the nearest `LinkProvider` sets it. An internal link goes
 * through the provider's `render`. An external link, or a link with no provider, is a plain anchor.
 * Use it for a part that takes a render function, where you cannot use `Link` itself.
 */
export function useLink(): (props: LinkProps) => ReactNode {
    const settings = useContext(LinkContext)
    return useCallback(
        (given: LinkProps) => {
            const { href } = given
            // WebKit leaves links out of the Tab order unless they carry a tab index.
            const props = href !== undefined && given.tabIndex === undefined ? { tabIndex: 0, ...given } : given
            if (settings === null || href === undefined) return <a {...props} />
            const routed = { ...props, href }
            return settings.internal(routed) ? settings.render(routed) : <a {...props} />
        },
        [settings],
    )
}

/**
 * An anchor that the app's `LinkProvider` draws. For an internal address, it is the link of the
 * app's router, and for all others a plain anchor. The library draws all its links with it. It
 * takes the attributes of an anchor.
 */
export function Link(props: LinkProps) {
    return useLink()(props)
}
