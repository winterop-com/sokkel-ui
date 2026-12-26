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
 * A short value as a chip. `kind` gives it one of the kind colors: a light tint, a thin edge and
 * the text color of the kind. Use it for a category that a reader learns to see quickly, such as
 * the type of a form, or the domain of a code. Give the same value the same color in every place.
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
