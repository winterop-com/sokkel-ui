import { cva } from 'class-variance-authority'

export const tabsListVariants = cva(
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
