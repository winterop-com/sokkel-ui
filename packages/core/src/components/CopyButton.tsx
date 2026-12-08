'use client'

import { Check, Copy } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { useCopy } from '../hooks/use-copy'
import { Button } from './ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'
import { COPY_BUTTON_PART } from './CopyButton.shared'

export { COPY_BUTTON_PART, COPY_BUTTON_WORDS } from './CopyButton.shared'

/** The words a copy button says: its name, and its name for a moment after a press. */
export interface CopyButtonWords {
    copy: string
    copied: string
}

export interface CopyButtonProps {
    value: string
    size?: 'xs' | 'sm' | 'md'
    className?: string
    words?: Partial<CopyButtonWords>
    showLabel?: boolean
    icon?: ReactNode
    /** The button's look, as `IconButton` takes it: a ghost draws in muted ink, an outline in the body's. */
    variant?: 'ghost' | 'outline'
}

/**
 * A button that copies a value. Its name and its tooltip turn to the copied word for a moment after
 * a press, so the announcement matches what is drawn. `showLabel` draws the word beside the icon
 * and drops the tooltip, for a footer where the action wants saying; `icon` replaces the copy glyph,
 * such as a link for copying an address.
 */
export function CopyButton({ value, size = 'sm', className, words: given, showLabel = false, icon, variant = 'ghost' }: CopyButtonProps) {
    const words = useWords(COPY_BUTTON_PART, given)
    const { copied, copy: write } = useCopy()
    const word = copied ? words.copied : words.copy
    const copy = () => write(value)
    if (showLabel)
        return (
            <Button variant={variant} size="sm" className={className} onClick={copy}>
                {copied ? <Check aria-hidden /> : (icon ?? <Copy aria-hidden />)}
                {word}
            </Button>
        )
    return (
        <Tooltip>
            <TooltipTrigger
                render={
                    <Button
                        variant={variant}
                        size={size}
                        square
                        aria-label={word}
                        className={cn(variant === 'ghost' && 'text-muted-foreground', className)}
                        onClick={copy}
                    />
                }
            >
                {copied ? <Check aria-hidden /> : (icon ?? <Copy aria-hidden />)}
            </TooltipTrigger>
            <TooltipContent>{word}</TooltipContent>
        </Tooltip>
    )
}
