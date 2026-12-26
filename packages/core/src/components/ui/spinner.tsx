'use client'

import { cn } from '../../lib/cn'
import { Loader2Icon } from 'lucide-react'

import { useWords } from '../../lib/words'
import { SPINNER_PART } from './spinner.shared'

export { SPINNER_PART, SPINNER_WORDS } from './spinner.shared'

/** The words of a spinner for a screen reader. */
export interface SpinnerWords {
    /** The name of the spinner, when there is no `aria-label`. */
    label: string
}

export type SpinnerProps = React.ComponentProps<'svg'>

function Spinner({ className, ...props }: SpinnerProps) {
    const words = useWords(SPINNER_PART)
    return (
        <Loader2Icon
            data-slot="spinner"
            role="status"
            aria-label={words.label}
            className={cn('size-4 animate-spin', className)}
            {...props}
        />
    )
}

export { Spinner }
