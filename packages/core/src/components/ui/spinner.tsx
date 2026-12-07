import { cn } from '../../lib/cn'
import { Loader2Icon } from 'lucide-react'

import { useWords, type WordsPart } from '../../lib/words'

/** The words a spinner says to a screen reader. */
export interface SpinnerWords {
    /** Its name, unless `aria-label` gives one. */
    label: string
}

export const SPINNER_WORDS: SpinnerWords = { label: 'Loading' }

/** Where a catalog holds a spinner's words. */
export const SPINNER_PART: WordsPart<SpinnerWords> = { id: 'spinner', words: SPINNER_WORDS }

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
