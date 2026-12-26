'use client'

import { CircleAlert, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'

import { useWords } from '../lib/words'
import { cn } from '../lib/cn'
import { ProseText } from './ProseText'
import { Unfoldable } from './Unfoldable'
import { PROBLEM_PART } from './Problem.shared'

export { PROBLEM_PART, PROBLEM_WORDS } from './Problem.shared'

export { ProblemLine, type ProblemLineProps } from './ProseText'

/** The words of a problem. */
export interface ProblemWords {
    technical: string
}

export interface ProblemProps {
    title: ReactNode
    /** Where and how to correct it. In a string, the parts in backticks show as code. */
    detail?: ReactNode
    /** The original message, shown unchanged. */
    technical?: string
    actions?: ReactNode
    tone?: 'error' | 'warning'
    className?: string
    words?: Partial<ProblemWords>
}

/**
 * A failure, explained for a person. It tells what happened in one sentence, and then where, and
 * what a correct value looks like. Code words in backticks show in the code face. The original
 * message of a program, such as a validator's message or a stack trace, is folded under the
 * technical details.
 *
 * Put it beside its subject, such as a refused save or a failed import. For a failed read of the
 * page's own data, use a `PageState`. For a state of the full screen that continues, use a
 * `Banner`. For a note that is not a failure, use a `Callout`.
 */
export function Problem({ title, detail, technical, actions, tone = 'error', className, words: given }: ProblemProps) {
    const words = useWords(PROBLEM_PART, given)
    const Icon = tone === 'error' ? CircleAlert : TriangleAlert
    return (
        <div
            role={tone === 'error' ? 'alert' : 'status'}
            className={cn(
                'flex flex-col gap-1.5 rounded-e-control border-s-2 py-2.5 ps-3 pe-3 text-sm',
                tone === 'error' ? 'border-critical bg-critical/6' : 'border-warning bg-warning/6',
                className,
            )}
        >
            <div className="flex items-start gap-2">
                <Icon className={cn('mt-0.5 size-4 shrink-0', tone === 'error' ? 'text-critical-ink' : 'text-warning-ink')} aria-hidden />
                <p className="font-medium">{title}</p>
            </div>
            {detail !== undefined && (
                <p className="ps-6 text-muted-foreground">{typeof detail === 'string' ? <ProseText text={detail} /> : detail}</p>
            )}
            {technical !== undefined && (
                <Unfoldable heading={<span className="text-xs font-normal text-muted-foreground">{words.technical}</span>} className="ps-5">
                    <pre className="overflow-x-auto rounded-sm bg-muted px-2 py-1.5 font-mono text-xs [overflow-wrap:anywhere] whitespace-pre-wrap text-muted-foreground">
                        {technical}
                    </pre>
                </Unfoldable>
            )}
            {actions !== undefined && <div className="flex flex-wrap gap-2 ps-6 pt-1">{actions}</div>}
        </div>
    )
}
