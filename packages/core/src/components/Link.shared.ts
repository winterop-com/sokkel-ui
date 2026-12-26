import type { RoutedLinkProps } from './Link'

const SCHEME = /^[a-z][a-z\d+.-]*:/i

function sameOrigin(href: string): boolean {
    if (typeof window === 'undefined') return false
    try {
        return new URL(href, window.location.href).origin === window.location.origin
    } catch {
        return false
    }
}

/**
 * Whether a link stays inside the app, so that the app's router can follow it. Such a link opens in
 * the same tab (no `target` other than `_self`) and downloads nothing (no `download`). Its address
 * is a path, a query or a fragment, or a full address on the page's own origin. A link to another
 * origin, a `mailto:` or `tel:` link, a new tab or a download is external.
 */
export function isInternalLink({ href, target, download }: Pick<RoutedLinkProps, 'href' | 'target' | 'download'>): boolean {
    if (target !== undefined && target !== '' && target !== '_self') return false
    if (download !== undefined && download !== false) return false
    if (href.startsWith('//') || SCHEME.test(href)) return sameOrigin(href)
    return true
}
