'use client'

import { Radio as RadioPrimitive } from '@base-ui/react/radio'
import { RadioGroup as RadioGroupPrimitive } from '@base-ui/react/radio-group'
import { Check } from 'lucide-react'

import { THEMES, type ThemeOption } from '../lib/appearance'
import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { THEME_CARDS_PART } from './ThemeCards.shared'

export { THEME_CARDS_PART, THEME_CARDS_WORDS } from './ThemeCards.shared'

export type { ThemeOption } from '../lib/appearance'

export interface ThemeCardsWords {
    /** The name of the group for a screen reader. */
    theme: string
}

export interface ThemeCardsProps {
    /** The selected theme, by its name in `data-theme`. */
    value: string
    onValueChange: (value: string) => void
    /** The themes to select from. The default is every theme in the tokens. */
    themes?: readonly ThemeOption[]
    className?: string
    words?: Partial<ThemeCardsWords>
}

/**
 * The themes as cards, from which the user selects one. Each card is a small page in its own theme,
 * with the name of the theme under it. It shows the background and a card with its border. It also
 * shows a line of text in the foreground color, one in the muted color, and the brand color. Each
 * card uses the real tokens of its theme with `data-theme-scope`, in the scheme of the page. Thus a
 * theme that changes surfaces and lines shows them as clearly as one that changes the accent.
 *
 * It is a radio group. The arrow keys move between the cards and select one, and Tab goes to the
 * selected one. The selected card has a ring and a check. The group keeps no state, and
 * `onValueChange` gets the selected theme. With `SchemeChoice`, it makes the two settings rows for
 * the look of an app.
 */
export function ThemeCards({ value, onValueChange, themes = THEMES, className, words: given }: ThemeCardsProps) {
    const words = useWords(THEME_CARDS_PART, given)
    return (
        <RadioGroupPrimitive
            data-slot="theme-cards"
            aria-label={words.theme}
            value={value}
            onValueChange={(next) => onValueChange(next as string)}
            className={cn('grid w-full grid-cols-[repeat(auto-fill,minmax(7rem,1fr))] gap-2', className)}
        >
            {themes.map((theme) => (
                <ThemeCard key={theme.value} theme={theme} chosen={theme.value === value} />
            ))}
        </RadioGroupPrimitive>
    )
}

function ThemeCard({ theme, chosen }: { theme: ThemeOption; chosen: boolean }) {
    return (
        <RadioPrimitive.Root
            value={theme.value}
            data-slot="theme-card"
            className={cn(
                'flex min-w-0 cursor-pointer flex-col overflow-hidden rounded-surface border text-left transition-colors outline-none focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid',
                chosen ? 'border-primary ring-1 ring-primary' : 'border-border hover:border-border-strong',
            )}
        >
            <Sample theme={theme.value} />
            <span
                className={cn(
                    'flex min-w-0 items-center gap-1.5 px-2 py-1.5 text-xs',
                    chosen ? 'font-medium text-foreground' : 'text-muted-foreground',
                )}
            >
                <span className="min-w-0 flex-1 truncate">{theme.label}</span>
                {chosen && <Check aria-hidden className="size-3.5 shrink-0 text-primary" />}
            </span>
        </RadioPrimitive.Root>
    )
}

/** A small page in `theme`: its background, a bordered card on it with two lines of text, and its brand. */
function Sample({ theme }: { theme: string }) {
    return (
        <span
            aria-hidden
            data-slot="theme-card-sample"
            data-theme-scope={theme}
            className="flex h-16 flex-col border-b border-border bg-background p-2 text-foreground"
        >
            <span className="flex min-h-0 flex-1 flex-col gap-1 rounded-[calc(var(--radius)*0.75)] border border-border bg-card p-1.5">
                <span className="h-1.5 w-3/4 shrink-0 rounded-full bg-foreground" />
                <span className="h-1 w-1/2 shrink-0 rounded-full bg-muted-foreground" />
                <span className="mt-auto flex items-center gap-1">
                    <span className="h-2 w-5 shrink-0 rounded-[calc(var(--radius)*0.5)] bg-primary" />
                    <span className="h-px min-w-0 flex-1 bg-border-strong" />
                </span>
            </span>
        </span>
    )
}
