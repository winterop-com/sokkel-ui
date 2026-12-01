import { Tabs as TabsPrimitive } from '@base-ui/react/tabs'
import { cva, type VariantProps } from 'class-variance-authority'
import { useEffect, useRef, useState } from 'react'

import { cn } from '../../lib/utils'

export type TabsProps = TabsPrimitive.Root.Props

function Tabs({ className, orientation = 'horizontal', ...props }: TabsProps) {
    return (
        <TabsPrimitive.Root
            data-slot="tabs"
            data-orientation={orientation}
            className={cn('group/tabs flex gap-2 data-horizontal:flex-col', className)}
            {...props}
        />
    )
}

const tabsListVariants = cva(
    'group/tabs-list inline-flex w-fit max-w-full items-center justify-center rounded-control p-0.75 text-muted-foreground group-data-horizontal/tabs:h-(--density-control) group-data-vertical/tabs:h-fit group-data-vertical/tabs:flex-col data-[variant=line]:rounded-none max-md:group-data-horizontal/tabs:h-auto',
    {
        variants: {
            variant: {
                default: 'bg-muted',
                line: 'gap-1 bg-transparent',
            },
        },
        defaultVariants: {
            variant: 'default',
        },
    },
)

export type TabsListProps = TabsPrimitive.List.Props & VariantProps<typeof tabsListVariants>

/**
 * The row of tabs. Laid across and wider than its box, as on a phone, it scrolls sideways under
 * faded edges, the page staying put, and keeps the shown tab in view as it changes.
 */
function TabsList({ className, variant = 'default', ...props }: TabsListProps) {
    const list = useRef<HTMLDivElement>(null)
    const [scrolls, setScrolls] = useState(false)
    useEffect(() => {
        const element = list.current
        if (element === null || element.getAttribute('aria-orientation') === 'vertical') return
        /** Scrolls the row alone, never the page, so the shown tab stands whole inside it. */
        const reveal = () => {
            const shown = element.querySelector<HTMLElement>('[role="tab"][data-active]')
            if (shown === null) return
            const box = element.getBoundingClientRect()
            const tab = shown.getBoundingClientRect()
            // Clear of the faded edges, as wide as `scroll-fade-x` draws them.
            const room = Math.min(box.width * 0.12, 40)
            if (tab.left < box.left + room) element.scrollLeft -= box.left + room - tab.left
            else if (tab.right > box.right - room) element.scrollLeft += tab.right - (box.right - room)
        }
        const measure = () => {
            setScrolls(element.scrollWidth > element.clientWidth + 1)
            reveal()
        }
        measure()
        const resized = new ResizeObserver(measure)
        resized.observe(element)
        const changed = new MutationObserver(reveal)
        changed.observe(element, { subtree: true, attributeFilter: ['data-active'] })
        return () => {
            resized.disconnect()
            changed.disconnect()
        }
    }, [])
    return (
        <TabsPrimitive.List
            ref={list}
            data-slot="tabs-list"
            data-variant={variant}
            data-scrolls={scrolls || undefined}
            className={cn(
                tabsListVariants({ variant }),
                'data-scrolls:scroll-fade-x data-scrolls:scrollbar-none data-scrolls:justify-start data-scrolls:overflow-x-auto data-scrolls:overscroll-x-contain',
                className,
            )}
            {...props}
        />
    )
}

export type TabsTriggerProps = TabsPrimitive.Tab.Props

function TabsTrigger({ className, ...props }: TabsTriggerProps) {
    return (
        <TabsPrimitive.Tab
            data-slot="tabs-trigger"
            className={cn(
                "relative inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center gap-1.5 rounded-md border border-transparent px-1.5 py-0.5 text-xs font-medium whitespace-nowrap text-foreground/60 transition-all group-data-vertical/tabs:w-full group-data-vertical/tabs:justify-start hover:text-foreground focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid disabled:pointer-events-none disabled:opacity-disabled has-data-[icon=inline-end]:pr-1 has-data-[icon=inline-start]:pl-1 aria-disabled:pointer-events-none aria-disabled:opacity-disabled max-md:min-h-finger dark:text-muted-foreground dark:hover:text-foreground group-data-[variant=default]/tabs-list:data-active:shadow-surface group-data-[variant=line]/tabs-list:data-active:shadow-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
                'group-data-[variant=line]/tabs-list:bg-transparent group-data-[variant=line]/tabs-list:data-active:bg-transparent dark:group-data-[variant=line]/tabs-list:data-active:border-transparent dark:group-data-[variant=line]/tabs-list:data-active:bg-transparent',
                'data-active:bg-background data-active:text-foreground dark:data-active:border-input dark:data-active:bg-input/30 dark:data-active:text-foreground',
                'after:absolute after:bg-foreground after:opacity-0 after:transition-opacity group-data-horizontal/tabs:after:inset-x-0 group-data-horizontal/tabs:after:-bottom-1.25 group-data-horizontal/tabs:after:h-0.5 group-data-vertical/tabs:after:inset-y-0 group-data-vertical/tabs:after:-right-1 group-data-vertical/tabs:after:w-0.5 group-data-[variant=line]/tabs-list:data-active:after:opacity-100',
                // In a row that scrolls, the line under the shown tab stays inside it, where it is not cut off.
                'group-data-scrolls/tabs-list:shrink-0 group-data-scrolls/tabs-list:group-data-horizontal/tabs:after:bottom-0',
                className,
            )}
            {...props}
        />
    )
}

export type TabsContentProps = TabsPrimitive.Panel.Props

function TabsContent({ className, ...props }: TabsContentProps) {
    return <TabsPrimitive.Panel data-slot="tabs-content" className={cn('flex-1 text-sm outline-none', className)} {...props} />
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants }
