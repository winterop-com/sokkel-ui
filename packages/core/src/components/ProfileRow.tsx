import type { ReactNode } from 'react'

import { cn } from '../lib/cn'
import type { KindColor } from '../lib/kind'
import { Link } from './Link'
import { PersonAvatar, type Presence } from './PersonAvatar'

export interface ProfileRowProps {
    name: string
    /** The short fact under the name. */
    detail?: ReactNode
    image?: string
    color?: KindColor
    /** Whether the person is present, as a dot at the picture's corner. */
    presence?: Presence
    /** The address of the person's own page, which the picture and the name open. */
    href?: string
    /** `lg` is for the head of the person's own page, with a large picture and the name as the page's title. */
    size?: 'md' | 'lg'
    /** The action beside the name, such as Follow or Message. */
    action?: ReactNode
    /** The actions at the row's end. */
    actions?: ReactNode
    className?: string
}

/**
 * A person who is the subject of a page, in one line. It has their picture, their name above a
 * short fact (followers, a team, a role), and an action beside them, such as Follow. The picture is
 * as tall as the two lines, and the action is centered on them, so that the row looks like one
 * piece.
 *
 * `actions` at the row's end are for the subject of the page itself (like, share, save). In a
 * narrow row, they wrap under it. The action goes under the name when the two do not fit on one
 * line. With `href`, the picture and the name open the person's own page. `size="lg"` is for the
 * head of that page, with the name as its title. With `presence`, a dot at the picture's corner
 * shows whether the person is present.
 */
export function ProfileRow({ name, detail, image, color, presence, href, size = 'md', action, actions, className }: ProfileRowProps) {
    const large = size === 'lg'
    const Name = large ? 'h1' : 'span'
    const Who = href === undefined ? 'div' : Link
    return (
        <div data-slot="profile-row" className={cn('flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-3', className)}>
            {/* The action goes under the name rather than cut it short, where the two do not fit on a line. */}
            <div className={cn('flex min-w-0 flex-wrap items-center', large ? 'gap-4' : 'gap-3')}>
                <Who
                    href={href}
                    className={cn(
                        'group/profile flex min-w-0 items-center',
                        large ? 'gap-4' : 'gap-3',
                        href !== undefined &&
                            'rounded-mini outline-none focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid',
                    )}
                >
                    <PersonAvatar name={name} image={image} color={color} presence={presence} size={large ? 'xl' : 'lg'} />
                    <div className="flex min-w-0 flex-col">
                        <Name
                            className={cn(
                                'truncate',
                                large ? 'text-page-title' : 'text-sm leading-5 font-medium',
                                href !== undefined && 'group-hover/profile:underline',
                            )}
                        >
                            {name}
                        </Name>
                        {detail !== undefined && (
                            <span className={cn('truncate text-muted-foreground', large ? 'text-help' : 'text-xs leading-4')}>
                                {detail}
                            </span>
                        )}
                    </div>
                </Who>
                {action !== undefined && <div className="ml-1 flex shrink-0 items-center">{action}</div>}
            </div>
            {actions !== undefined && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
    )
}
