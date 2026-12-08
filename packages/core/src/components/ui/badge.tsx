'use client'

import { mergeProps } from '@base-ui/react/merge-props'
import { useRender } from '@base-ui/react/use-render'
import { type VariantProps } from 'class-variance-authority'
import { cn } from '../../lib/cn'
import { KIND_CHIP, type KindColor } from '../../lib/kind'
import { badgeVariants } from './badge.shared'

export { badgeVariants } from './badge.shared'

export type BadgeProps = useRender.ComponentProps<'span'> & VariantProps<typeof badgeVariants> & { kind?: KindColor }

/**
 * A short value as a chip. `kind` draws it in one of the kind colors, a wash edged faintly in the
 * color with its ink, for a categorical value a reader learns to tell apart at a glance: what sort
 * of form a card is, which domain a code belongs to. The same value wears the same color wherever
 * it is shown.
 */
function Badge({ className, variant = 'default', kind, render, ...props }: BadgeProps) {
    return useRender({
        defaultTagName: 'span',
        props: mergeProps<'span'>(
            {
                className: cn(badgeVariants({ variant }), kind !== undefined && KIND_CHIP[kind], className),
            },
            props,
        ),
        render,
        state: {
            slot: 'badge',
            variant,
        },
    })
}

export { Badge }
