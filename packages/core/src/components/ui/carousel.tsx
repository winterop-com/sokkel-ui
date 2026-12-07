import * as React from 'react'
import { cn } from '../../lib/cn'
import useEmblaCarousel, { type UseEmblaCarouselType } from 'embla-carousel-react'

import { useWords, type WordsPart } from '../../lib/words'
import { Button } from './button'
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'

type CarouselApi = UseEmblaCarouselType[1]
type UseCarouselParameters = Parameters<typeof useEmblaCarousel>
type CarouselOptions = UseCarouselParameters[0]
type CarouselPlugin = UseCarouselParameters[1]

type CarouselSettings = {
    opts?: CarouselOptions
    plugins?: CarouselPlugin
    orientation?: 'horizontal' | 'vertical'
    setApi?: (api: CarouselApi) => void
}

type CarouselContextProps = {
    carouselRef: ReturnType<typeof useEmblaCarousel>[0]
    api: ReturnType<typeof useEmblaCarousel>[1]
    scrollPrev: () => void
    scrollNext: () => void
    canScrollPrev: boolean
    canScrollNext: boolean
} & CarouselSettings

const CarouselContext = React.createContext<CarouselContextProps | null>(null)

function useCarousel() {
    const context = React.useContext(CarouselContext)

    if (!context) {
        throw new Error('useCarousel must be used within a <Carousel />')
    }

    return context
}

export type CarouselProps = React.ComponentProps<'div'> & CarouselSettings

/** The words a carousel says to a screen reader: what it and each slide are, and its two steps. */
export interface CarouselWords {
    carousel: string
    slide: string
    previous: string
    next: string
}

export const CAROUSEL_WORDS: CarouselWords = { carousel: 'carousel', slide: 'slide', previous: 'Previous slide', next: 'Next slide' }

/** Where a catalog holds a carousel's words. */
export const CAROUSEL_PART: WordsPart<CarouselWords> = { id: 'carousel', words: CAROUSEL_WORDS }

function Carousel({ orientation = 'horizontal', opts, setApi, plugins, className, children, ...props }: CarouselProps) {
    const words = useWords(CAROUSEL_PART)
    const [carouselRef, api] = useEmblaCarousel(
        {
            ...opts,
            axis: orientation === 'horizontal' ? 'x' : 'y',
        },
        plugins,
    )
    const [canScrollPrev, setCanScrollPrev] = React.useState(false)
    const [canScrollNext, setCanScrollNext] = React.useState(false)

    const onSelect = React.useCallback((api: CarouselApi) => {
        if (!api) return
        setCanScrollPrev(api.canScrollPrev())
        setCanScrollNext(api.canScrollNext())
    }, [])

    const scrollPrev = React.useCallback(() => {
        api?.scrollPrev()
    }, [api])

    const scrollNext = React.useCallback(() => {
        api?.scrollNext()
    }, [api])

    const handleKeyDown = React.useCallback(
        (event: React.KeyboardEvent<HTMLDivElement>) => {
            if (event.key === 'ArrowLeft') {
                event.preventDefault()
                scrollPrev()
            } else if (event.key === 'ArrowRight') {
                event.preventDefault()
                scrollNext()
            }
        },
        [scrollPrev, scrollNext],
    )

    React.useEffect(() => {
        if (!api || !setApi) return
        setApi(api)
    }, [api, setApi])

    React.useEffect(() => {
        if (!api) return
        onSelect(api)
        api.on('reInit', onSelect)
        api.on('select', onSelect)

        return () => {
            api?.off('select', onSelect)
        }
    }, [api, onSelect])

    return (
        <CarouselContext.Provider
            value={{
                carouselRef,
                api: api,
                opts,
                orientation: orientation || (opts?.axis === 'y' ? 'vertical' : 'horizontal'),
                scrollPrev,
                scrollNext,
                canScrollPrev,
                canScrollNext,
            }}
        >
            <div
                onKeyDownCapture={handleKeyDown}
                className={cn('relative', className)}
                role="region"
                aria-roledescription={words.carousel}
                data-slot="carousel"
                {...props}
            >
                {children}
            </div>
        </CarouselContext.Provider>
    )
}

export type CarouselContentProps = React.ComponentProps<'div'>

function CarouselContent({ className, ...props }: CarouselContentProps) {
    const { carouselRef, orientation } = useCarousel()

    return (
        <div ref={carouselRef} className="overflow-hidden" data-slot="carousel-content">
            <div className={cn('flex', orientation === 'horizontal' ? '-ml-4' : '-mt-4 flex-col', className)} {...props} />
        </div>
    )
}

export type CarouselItemProps = React.ComponentProps<'div'>

function CarouselItem({ className, ...props }: CarouselItemProps) {
    const { orientation } = useCarousel()
    const words = useWords(CAROUSEL_PART)

    return (
        <div
            role="group"
            aria-roledescription={words.slide}
            data-slot="carousel-item"
            className={cn('min-w-0 shrink-0 grow-0 basis-full', orientation === 'horizontal' ? 'pl-4' : 'pt-4', className)}
            {...props}
        />
    )
}

export type CarouselPreviousProps = React.ComponentProps<typeof Button>

function CarouselPrevious({ className, variant = 'outline', size = 'sm', square = true, ...props }: CarouselPreviousProps) {
    const { orientation, scrollPrev, canScrollPrev } = useCarousel()
    const words = useWords(CAROUSEL_PART)

    return (
        <Button
            data-slot="carousel-previous"
            variant={variant}
            size={size}
            square={square}
            className={cn(
                'absolute touch-manipulation rounded-full',
                orientation === 'horizontal' ? 'inset-y-0 -left-12 my-auto' : '-top-12 left-1/2 -translate-x-1/2 rotate-90',
                className,
            )}
            disabled={!canScrollPrev}
            onClick={scrollPrev}
            {...props}
        >
            <ChevronLeftIcon />
            <span className="sr-only">{words.previous}</span>
        </Button>
    )
}

export type CarouselNextProps = React.ComponentProps<typeof Button>

function CarouselNext({ className, variant = 'outline', size = 'sm', square = true, ...props }: CarouselNextProps) {
    const { orientation, scrollNext, canScrollNext } = useCarousel()
    const words = useWords(CAROUSEL_PART)

    return (
        <Button
            data-slot="carousel-next"
            variant={variant}
            size={size}
            square={square}
            className={cn(
                'absolute touch-manipulation rounded-full',
                orientation === 'horizontal' ? 'inset-y-0 -right-12 my-auto' : '-bottom-12 left-1/2 -translate-x-1/2 rotate-90',
                className,
            )}
            disabled={!canScrollNext}
            onClick={scrollNext}
            {...props}
        >
            <ChevronRightIcon />
            <span className="sr-only">{words.next}</span>
        </Button>
    )
}

export { type CarouselApi, Carousel, CarouselContent, CarouselItem, CarouselPrevious, CarouselNext, useCarousel }
