'use client'

import { ChevronRight } from 'lucide-react'
import { useState } from 'react'

import { cn } from '../lib/cn'
import { checkTree, worstStatus } from './CheckList.shared'

export { checkTree, worstStatus } from './CheckList.shared'

export type CheckStatus = 'ok' | 'warn' | 'fail'

/** One health check: its subject, its result, and what to do when it is not ok. */
export interface Check {
    name: string
    status: CheckStatus
    detail?: string
    hint?: string
    /** The name of the check that this one goes below. */
    group?: string
}

/** A check, with the checks below it. */
export interface CheckNode {
    check: Check
    children: Check[]
}

const DOT: Record<CheckStatus, string> = { ok: 'bg-good', warn: 'bg-warning', fail: 'bg-critical' }

function Line({ check, status }: { check: Check; status: CheckStatus }) {
    return (
        <>
            <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', DOT[status])} aria-hidden />
            <span className="flex min-w-0 flex-1 flex-col text-left">
                <span className="text-sm">{check.name}</span>
                {check.detail !== undefined && <span className="text-xs break-words text-muted-foreground">{check.detail}</span>}
                {check.hint !== undefined && <span className="text-xs break-words text-warning-ink">{check.hint}</span>}
            </span>
        </>
    )
}

function Group({ node }: { node: CheckNode }) {
    const status = worstStatus([node.check, ...node.children])
    const [open, setOpen] = useState(status !== 'ok')
    return (
        <li>
            <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpen(!open)}
                className="flex w-full items-start gap-2.5 px-3 py-2 outline-none hover:bg-hover focus-visible:ring-focus focus-visible:ring-ring focus-visible:ring-inset"
            >
                <Line check={node.check} status={status} />
                <ChevronRight
                    className={cn('mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-90')}
                    aria-hidden
                />
            </button>
            {open && (
                <ul className="ml-4.25 border-l border-border">
                    {node.children.map((child) => (
                        <li key={child.name} className="flex items-start gap-2.5 px-3 py-1.5">
                            <Line check={child} status={child.status} />
                        </li>
                    ))}
                </ul>
            )}
        </li>
    )
}

export interface CheckListProps {
    checks: readonly Check[]
    className?: string
}

/**
 * A health report with one row for each check. Each check shows its status as a dot, its result,
 * and a hint when it needs attention. A check with checks below it shows the worst status of them,
 * and opens to show them. If the status is not ok, it is open at the start.
 */
export function CheckList({ checks, className }: CheckListProps) {
    return (
        <ul className={cn('flex flex-col', className)}>
            {checkTree(checks).map((node) =>
                node.children.length > 0 ? (
                    <Group key={node.check.name} node={node} />
                ) : (
                    <li key={node.check.name} className="flex items-start gap-2.5 px-3 py-2">
                        <Line check={node.check} status={node.check.status} />
                    </li>
                ),
            )}
        </ul>
    )
}
