'use client'

import { useCallback, useState } from 'react'
import { createPortal } from 'react-dom'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'
import { Search, type SearchResult, type SearchWords } from '@winterop-com/sokkel-ui/Search'
import { useMapContext, type MapCorner } from './context'
import type { Bounds, LngLat } from './geometry'
import { MAP_SEARCH_PART, placeGroups } from './MapSearch.shared'

export { MAP_SEARCH_PART, MAP_SEARCH_WORDS, placeGroups } from './MapSearch.shared'

/** The words a place search says; the search's own (searching, nothing matches, retry) as `Search` takes them. */
export interface MapSearchWords {
    /** What the field says while empty, and its name. */
    placeholder: string
    /** The heading over the places found. */
    places: string
}

/** A place the app's search found: a result as a search lists it, and where it is. */
export interface MapPlace extends SearchResult {
    /** Where it stands, flown to unless it has bounds. */
    position?: LngLat
    /** What it covers, such as a city or a region: the map frames it. */
    bounds?: Bounds
}

/**
 * Answers what is typed with the places it names, at once or as a promise; the signal aborts when a
 * newer query replaces this one. The app brings the geocoder.
 */
export type MapPlaceSearch = (query: string, signal: AbortSignal) => readonly MapPlace[] | Promise<readonly MapPlace[]>

export interface MapSearchProps {
    search: MapPlaceSearch
    /** Called with each place chosen, after the map starts toward it. */
    onSelect?: (place: MapPlace) => void
    /** The corner it stands in; the top left by default, with `MapGoTo`. */
    corner?: MapCorner
    /** The zoom it flies to for a place with a position alone, unless the map is in closer already; and the deepest it frames bounds at. */
    zoom?: number
    /** Milliseconds of quiet typing before the search is asked again. */
    debounce?: number
    /** Characters needed before the search is asked. */
    minQuery?: number
    className?: string
    words?: Partial<MapSearchWords>
    /** The search's own words, as `Search` takes them. */
    searchWords?: Partial<SearchWords>
}

/**
 * A place search over the map: what is typed goes to the app's own `search`, as `Search` asks it
 * (after a pause in typing, an older query aborted), and the places it answers are listed under the
 * field with their line and fact. Choosing one flies the map there, framing a place's `bounds` or
 * going to its `position`, and holds the camera from then on; the field keeps the place's name.
 * The results are drawn inside the map, so they show in its full screen too.
 */
export function MapSearch({
    search,
    onSelect,
    corner = 'top-left',
    zoom = 12,
    debounce,
    minQuery = 2,
    className,
    words,
    searchWords,
}: MapSearchProps) {
    const { map, scope, corners, holdCamera } = useMapContext()
    const said = useWords(MAP_SEARCH_PART, words)
    const [query, setQuery] = useState('')
    const title = said.places
    const asked = useCallback(
        (text: string, signal: AbortSignal) => {
            const answer = search(text, signal)
            return 'then' in answer ? answer.then((places) => placeGroups(places, title)) : placeGroups(answer, title)
        },
        [search, title],
    )
    const go = (place: MapPlace) => {
        setQuery(place.title)
        if (place.bounds !== undefined || place.position !== undefined) {
            holdCamera()
            if (place.bounds !== undefined) {
                const [west, south, east, north] = place.bounds
                map.fitBounds(
                    [
                        [west, south],
                        [east, north],
                    ],
                    { padding: 48, maxZoom: zoom, duration: 900 },
                )
            } else if (place.position !== undefined) {
                map.flyTo({ center: place.position, zoom: Math.max(map.getZoom(), zoom), duration: 900 })
            }
        }
        onSelect?.(place)
    }
    return createPortal(
        <div className={cn('w-56 max-w-full rounded-surface bg-card/95 p-1 shadow-surface ring-1 ring-foreground/10', className)}>
            <Search
                search={asked}
                onOpen={(result) => go(result as MapPlace)}
                query={query}
                onQueryChange={setQuery}
                debounce={debounce}
                minQuery={minQuery}
                shortcut={false}
                container={scope}
                words={{ placeholder: said.placeholder, ...searchWords }}
            />
        </div>,
        corners[corner],
    )
}
