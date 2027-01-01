import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

/**
 * Tailwind's merge, told the text sizes and type roles the tokens add, so a size such as `text-page` is not taken
 * for a color and dropped beside `text-muted-foreground`, and the spacings they add, so a later `min-w-*`
 * overrides `min-w-finger`, and the corners they add, so a later `rounded-composer` overrides `rounded-surface`. So too the shadows, so a later `shadow-none` overrides `shadow-pop`. So too the focus and invalid rings' widths and offsets (`outline-offset-focus-inset` draws it inside) (`outline-focus` is a width
 * beside `outline-ring`, a color), the disabled opacity, the layers, and the motion's durations and curve.
 */
const merge = extendTailwindMerge({
    extend: {
        theme: {
            spacing: ['finger'],
            radius: ['mini', 'chip', 'control', 'thumb', 'node', 'surface', 'composer'],
            shadow: ['surface', 'node', 'pop', 'dialog'],
        },
        classGroups: {
            'outline-w': [{ outline: ['focus'] }],
            'outline-offset': [{ 'outline-offset': ['focus', 'focus-inset'] }],
            'ring-w': [{ ring: ['focus', 'invalid'] }],
            opacity: [{ opacity: ['disabled'] }],
            z: [{ z: ['drawer', 'dialog', 'popover', 'toast'] }],
            duration: [{ duration: ['fast', 'base'] }],
            ease: [{ ease: ['motion'] }],
            'font-size': [
                {
                    text: [
                        'title',
                        'page',
                        'stat',
                        'display',
                        'graph-small',
                        'graph-title',
                        'page-title',
                        'detail-title',
                        'section-title',
                        'head',
                        'column-head',
                        'body',
                        'action',
                        'label',
                        'help',
                        'badge',
                        'statistic',
                        'statistic-hero',
                        'media-title',
                        'eyebrow',
                        'brand-name',
                        'welcome-title',
                        'emoji',
                        '2xs',
                    ],
                },
            ],
        },
    },
})

/** Joins class names. When two classes set the same thing, the later one applies. */
export function cn(...inputs: ClassValue[]): string {
    return merge(clsx(inputs))
}
