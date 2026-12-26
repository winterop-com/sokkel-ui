'use client'

import { ChevronsUpDown, Search, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { cn } from '../lib/cn'
import { INVALID_EDGE } from '../lib/issue-edge'
import { Tree, type TreeLoad, type TreeNode, type TreeTrail, type TreeWords } from './Tree'
import { treeHolding } from './Tree.shared'
import { Input } from './ui/input'
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover'
import { useWords } from '../lib/words'
import { TREE_SELECT_PART } from './TreeSelect.shared'

export { TREE_SELECT_MESSAGES, TREE_SELECT_PART, TREE_SELECT_WORDS } from './TreeSelect.shared'

/**
 * Every node by id, with the labels of its ancestors, for the trigger to name a choice by its path:
 * the given nodes, the children loaded so far, and the trails of choices found by a search.
 */
function index(
    nodes: readonly TreeNode[],
    loaded: ReadonlyMap<string, readonly TreeNode[]>,
    trails: readonly TreeTrail[],
): Map<string, { node: TreeNode; path: string[] }> {
    const out = new Map<string, { node: TreeNode; path: string[] }>()
    for (const trail of trails) out.set(trail.node.id, { node: trail.node, path: trail.ancestors.map((each) => each.label) })
    const walk = (list: readonly TreeNode[], path: string[]) => {
        for (const node of list) {
            out.set(node.id, { node, path })
            walk(node.children ?? loaded.get(node.id) ?? [], [...path, node.label])
        }
    }
    walk(nodes, [])
    return out
}

export interface TreeSelectWords extends Omit<TreeWords, 'moved' | 'topLevel' | 'actions' | 'rename'> {
    placeholder: string
    search: string
    clear: string
    selected: (count: number) => string
}

export interface TreeSelectProps {
    id?: string
    nodes: readonly TreeNode[]
    value: readonly string[]
    onValueChange: (ids: string[]) => void
    multiple?: boolean
    /** The branches that are unfolded when the popover first opens. */
    defaultExpanded?: readonly string[]
    /** Whether the popover is open, when the app controls it with `onOpenChange`. */
    open?: boolean
    /** Whether the popover is open at the start, when there is no `open`. */
    defaultOpen?: boolean
    onOpenChange?: (open: boolean) => void
    /** The search text when the popover opens, for a static view of it. */
    defaultQuery?: string
    /** Loads the children of a node with `hasChildren` when it first opens. */
    loadChildren?: (node: TreeNode) => Promise<readonly TreeNode[]>
    /** Answers a query over the full hierarchy with each match and its ancestors. */
    search?: (query: string) => Promise<readonly TreeTrail[]>
    /** The places of selected nodes that are not loaded yet, so that the trigger names them by their path and the tree opens to them. */
    trails?: readonly TreeTrail[]
    /**
     * Why the user cannot select a node, or `undefined` when they can. An example is a place outside
     * the assignment of a form. Its row is disabled with the reason at its end, and its branch still
     * opens.
     */
    unavailable?: (node: TreeNode) => string | undefined
    /** Lets the user leave the question without an answer. The list starts with a row that clears the selection (`words.clear`). */
    optional?: boolean
    words?: Partial<TreeSelectWords>
    className?: string
    invalid?: boolean
}

/**
 * A field that selects from a hierarchy. The trigger looks like a select and shows the selected node
 * with its path, and the popover has a search above a tree. `multiple` selects several nodes with
 * checkboxes and keeps the popover open. The trigger then lists the names of the selected nodes with
 * their count at its end. The branches that lead to a selected node are open at the start, and a
 * parent with some selected nodes shows a dash.
 *
 * For a large hierarchy, `loadChildren` loads a level when it first opens, and keeps it for the next
 * time the popover opens. `search` searches the full hierarchy and lists each match with its path.
 * For a selected node that is not loaded yet, the path comes from `trails`, or from the search that
 * found it.
 *
 * `unavailable` limits the selection. A node with a reason is disabled and shows that reason, such as
 * a place outside the assignment of a form. Its branch still opens. `optional` adds a Clear row at
 * the start of the list, which leaves the question without an answer. It is selected while nothing
 * else is. Without `optional`, the Clear button beside the search does this when there is a
 * selection.
 *
 * By default, the popover controls its own open state, and starts at `defaultOpen`. The app can
 * control it with `open` and `onOpenChange`.
 */
export function TreeSelect({
    id,
    nodes,
    value,
    onValueChange,
    multiple = false,
    defaultExpanded = [],
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    defaultQuery = '',
    loadChildren,
    search,
    trails = [],
    unavailable,
    optional = false,
    words: given,
    className,
    invalid = false,
}: TreeSelectProps) {
    const words = useWords(TREE_SELECT_PART, given)
    const [ownOpen, setOwnOpen] = useState(defaultOpen)
    const open = openProp ?? ownOpen
    const setOpen = (next: boolean) => {
        if (openProp === undefined) setOwnOpen(next)
        onOpenChange?.(next)
    }
    const [query, setQuery] = useState(defaultQuery)
    const [loaded, setLoaded] = useState<ReadonlyMap<string, readonly TreeNode[]>>(() => new Map())
    const [picked, setPicked] = useState<ReadonlyMap<string, TreeTrail>>(() => new Map())
    const found = useRef(new Map<string, TreeTrail>())
    const latest = useRef({ loadChildren, search })
    useEffect(() => {
        latest.current = { loadChildren, search }
    })
    // Loaded levels are kept here, so the tree the popover mounts next time has them at once.
    const load = useCallback(
        (node: TreeNode): Promise<readonly TreeNode[]> => {
            const kept = loaded.get(node.id)
            if (kept !== undefined) return Promise.resolve(kept)
            const ask = latest.current.loadChildren
            if (ask === undefined) return Promise.resolve([])
            return ask(node).then((children) => {
                setLoaded((now) => new Map(now).set(node.id, children))
                return children
            })
        },
        [loaded],
    )
    const find = useCallback((text: string): Promise<readonly TreeTrail[]> => {
        const ask = latest.current.search
        if (ask === undefined) return Promise.resolve([])
        return ask(text).then((answer) => {
            for (const trail of answer) found.current.set(trail.node.id, trail)
            return answer
        })
    }, [])
    const known = useMemo(() => [...trails, ...picked.values()], [trails, picked])
    const byId = useMemo(() => index(nodes, loaded, known), [nodes, loaded, known])
    const first = value.length > 0 ? byId.get(value[0]) : undefined
    const summary = value.length === 1 && first !== undefined ? first : null
    const names = value.map((each) => byId.get(each)?.node.label ?? each)
    // The tree reads this when the popover mounts it: the branches that lead to a choice start unfolded.
    const loads = useMemo(() => new Map<string, TreeLoad>([...loaded].map(([id, children]) => [id, { state: 'done', children }])), [loaded])
    const chosen = new Set(value)
    const unfolded = [
        ...new Set([
            ...defaultExpanded,
            ...treeHolding(nodes, chosen, loads),
            ...known.filter((trail) => chosen.has(trail.node.id)).flatMap((trail) => trail.ancestors.map((each) => each.id)),
        ]),
    ]

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger
                id={id}
                aria-invalid={invalid || undefined}
                className={cn(
                    'flex h-(--density-control) w-full min-w-0 items-center gap-2 rounded-control border border-input bg-field px-2.5 text-left text-sm outline-none focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring max-md:min-h-finger',
                    INVALID_EDGE,
                    className,
                )}
            >
                <span className="flex min-w-0 flex-1 items-baseline gap-1.5 truncate">
                    {value.length === 0 ? (
                        <span className="text-muted-foreground">{words.placeholder}</span>
                    ) : summary !== null ? (
                        <>
                            <span className="truncate">{summary.node.label}</span>
                            {summary.path.length > 0 && (
                                <span className="truncate text-xs text-muted-foreground">{summary.path.join(' / ')}</span>
                            )}
                        </>
                    ) : (
                        <span className="truncate" title={names.join(', ')}>
                            {names.join(', ')}
                        </span>
                    )}
                </span>
                {value.length > 1 && (
                    <span className="shrink-0 text-xs text-muted-foreground tabular-nums" aria-label={words.selected(value.length)}>
                        {value.length}
                    </span>
                )}
                <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            </PopoverTrigger>
            <PopoverContent align="start" className="flex w-(--anchor-width) min-w-72 flex-col gap-0 p-0">
                <div className="flex items-center gap-2 border-b border-border px-2.5">
                    <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                    <Input
                        bare
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder={words.search}
                        aria-label={words.search}
                        className="h-9 flex-1 text-base max-md:min-h-finger md:text-sm"
                    />
                    {value.length > 0 && !optional && (
                        <button
                            type="button"
                            onClick={() => onValueChange([])}
                            className="flex items-center gap-1 rounded-sm text-xs text-muted-foreground outline-none hover:text-foreground focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid"
                        >
                            <X className="size-3.5" aria-hidden />
                            {words.clear}
                        </button>
                    )}
                </div>
                <div className="max-h-80 overflow-y-auto p-1">
                    {optional && query.trim() === '' && (
                        <button
                            type="button"
                            aria-pressed={value.length === 0}
                            onClick={() => {
                                onValueChange([])
                                setOpen(false)
                            }}
                            className={cn(
                                'flex h-8 w-full items-center gap-1.5 rounded-md pr-2 pl-1 text-left text-sm text-muted-foreground outline-none select-none hover:bg-hover focus-visible:ring-focus focus-visible:ring-ring focus-visible:ring-inset',
                                value.length === 0 && 'bg-primary/12 font-medium text-primary-ink hover:bg-primary/18',
                            )}
                        >
                            <span className="flex size-5 shrink-0 items-center justify-center" aria-hidden>
                                <X className="size-3.5" />
                            </span>
                            {words.clear}
                        </button>
                    )}
                    <Tree
                        label={words.search}
                        nodes={nodes}
                        query={query}
                        defaultExpanded={unfolded}
                        selectionMode={multiple ? 'multiple' : 'single'}
                        selected={value}
                        loadChildren={loadChildren === undefined ? undefined : load}
                        search={search === undefined ? undefined : find}
                        trails={known}
                        unavailable={unavailable}
                        words={words}
                        onSelectedChange={(ids) => {
                            const trailed = ids.flatMap((each) => {
                                const trail = found.current.get(each)
                                return trail === undefined ? [] : [trail]
                            })
                            if (trailed.length > 0)
                                setPicked((now) => new Map([...now, ...trailed.map((trail) => [trail.node.id, trail] as const)]))
                            onValueChange(ids)
                            if (!multiple) {
                                setOpen(false)
                                setQuery('')
                            }
                        }}
                    />
                </div>
            </PopoverContent>
        </Popover>
    )
}
