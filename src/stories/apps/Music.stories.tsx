import { TransportButton } from '@winterop-com/sokkel-ui/media/MediaControls'
import { LinkProvider } from '@winterop-com/sokkel-ui/Link'
import { IconButton } from '@winterop-com/sokkel-ui/IconButton'
import type { Meta, StoryObj } from '@storybook/react-vite'
import {
    Clapperboard,
    Disc3,
    Download,
    ListEnd,
    ListMusic,
    ListPlus,
    MicVocal,
    MoreHorizontal,
    Music2,
    Play,
    Shuffle,
    Star,
    Tv,
    type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { AccountMenu } from '@winterop-com/sokkel-ui/AccountMenu'
import type { DragData } from '@winterop-com/sokkel-ui/DragDrop'
import { moveItem } from '@winterop-com/sokkel-ui/lib/reorder'
import { RailDrops } from '@winterop-com/sokkel-ui/RailDrops'
import { DraggableTrackList } from '@winterop-com/sokkel-ui-media/DraggableTrackList'
import { ReorderableTrackList } from '@winterop-com/sokkel-ui-media/ReorderableTrackList'
import { MediaBar, type RepeatMode } from '@winterop-com/sokkel-ui-media/MediaBar'
import { MediaCard, MediaGrid } from '@winterop-com/sokkel-ui-media/MediaCard'
import { SoundVisualizer } from '@winterop-com/sokkel-ui/media/SoundVisualizer'
import { formatTime } from '@winterop-com/sokkel-ui/media/time'
import { MetaLine } from '@winterop-com/sokkel-ui/MetaLine'
import { TrackList, type Track } from '@winterop-com/sokkel-ui-media/TrackList'
import { VideoPlayer } from '@winterop-com/sokkel-ui/media/VideoPlayer'
import { PageHeader } from '@winterop-com/sokkel-ui/PageHeader'
import { placeCommands } from '@winterop-com/sokkel-ui/lib/commands'
import { Rail, type RailGroup } from '@winterop-com/sokkel-ui/Rail'
import { SearchField } from '@winterop-com/sokkel-ui/SearchField'
import { Segmented } from '@winterop-com/sokkel-ui/Segmented'
import { Page, Shell } from '@winterop-com/sokkel-ui/Shell'
import { PanelSection, SidePanel } from '@winterop-com/sokkel-ui/SidePanel'
import { StarButton } from '@winterop-com/sokkel-ui/StarButton'
import { StatusItem, StatusLine } from '@winterop-com/sokkel-ui/StatusLine'
import { Toolbar } from '@winterop-com/sokkel-ui/Toolbar'
import { TopBar, type Crumb } from '@winterop-com/sokkel-ui/TopBar'
import { Tree, type TreeNode } from '@winterop-com/sokkel-ui/Tree'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { DropdownMenuItem } from '@winterop-com/sokkel-ui/primitives/dropdown-menu'
import { Toaster, toast } from '@winterop-com/sokkel-ui/primitives/toast'
import { TooltipProvider } from '@winterop-com/sokkel-ui/primitives/tooltip'
import { Artwork, type ArtworkCover } from '@winterop-com/sokkel-ui-media/Artwork'
import { routerLink } from '../fixtures/router'
import { pictureOf } from '../fixtures/portraits'
import { TidevannMark } from '../fixtures/TidevannMark'
import captions from '../media/fixtures/captions.vtt?url'
import clip from '../media/fixtures/clip.webm?url'
import { waveformOf } from '../media/fixtures/waveform'
import { FRAME } from '../media/fixtures/sound'
import { Row, Stack } from '@winterop-com/sokkel-ui/Layout'
import { GroupLabel } from '@winterop-com/sokkel-ui/GroupLabel'

/**
 * A music and video library player in the library's frame: the rail of library views and
 * playlists, an album grid with drawn covers, an album's tracks with the one playing marked, the
 * queue in the side panel, a film in the video player, and the player bar across the whole
 * window under all of it. Songs drag: an album's rows onto a playlist in the rail, the queue and a
 * playlist into their own order.
 */
type View = 'library' | 'album' | 'playlist' | 'queue' | 'series' | 'video'

interface Release {
    id: string
    title: string
    artist: string
    year: number
    cover: ArtworkCover
}

const ALBUMS: Release[] = [
    {
        id: 'open-water',
        title: 'Open Water',
        artist: 'Grace',
        year: 2025,
        cover: { motif: 'wave', from: 'blue', to: 'teal' },
    },
    {
        id: 'northern-coast',
        title: 'Northern Coast',
        artist: 'Ada',
        year: 2024,
        cover: { motif: 'sun', from: 'violet', to: 'pink' },
    },
    {
        id: 'high-desert',
        title: 'High Desert',
        artist: 'Linus',
        year: 2024,
        cover: { motif: 'peaks', from: 'amber', to: 'coral' },
    },
    {
        id: 'glass-harbor',
        title: 'Glass Harbor',
        artist: 'Harbor Quartet',
        year: 2023,
        cover: { motif: 'rings', from: 'teal', to: 'green' },
    },
    {
        id: 'slow-current',
        title: 'Slow Current',
        artist: 'Margaret',
        year: 2023,
        cover: { motif: 'bands', from: 'jade', to: 'blue' },
    },
    {
        id: 'archipelago',
        title: 'Archipelago',
        artist: 'Juniper Trio',
        year: 2022,
        cover: { motif: 'dots', from: 'pink', to: 'amber' },
    },
    {
        id: 'lowlands',
        title: 'Lowlands',
        artist: 'Ada',
        year: 2022,
        cover: { motif: 'bands', from: 'green', to: 'jade' },
    },
    {
        id: 'river-delta',
        title: 'River Delta',
        artist: 'Grace',
        year: 2021,
        cover: { motif: 'sun', from: 'teal', to: 'blue' },
    },
    {
        id: 'meridian',
        title: 'Meridian',
        artist: 'Larkspur',
        year: 2021,
        cover: { motif: 'rings', from: 'coral', to: 'violet' },
    },
    {
        id: 'salt-and-cedar',
        title: 'Salt and Cedar',
        artist: 'Linus',
        year: 2020,
        cover: { motif: 'peaks', from: 'jade', to: 'teal' },
    },
    {
        id: 'equinox',
        title: 'Equinox',
        artist: 'Margaret',
        year: 2020,
        cover: { motif: 'dots', from: 'violet', to: 'blue' },
    },
    {
        id: 'morning-fjord',
        title: 'Morning Fjord',
        artist: 'Harbor Quartet',
        year: 2019,
        cover: { motif: 'wave', from: 'pink', to: 'violet' },
    },
    {
        id: 'highland',
        title: 'Highland',
        artist: 'Juniper Trio',
        year: 2019,
        cover: { motif: 'peaks', from: 'blue', to: 'violet' },
    },
    {
        id: 'atoll',
        title: 'Atoll',
        artist: 'Grace',
        year: 2018,
        cover: { motif: 'rings', from: 'jade', to: 'amber' },
    },
    {
        id: 'coastal-plain',
        title: 'Coastal Plain',
        artist: 'Ada',
        year: 2017,
        cover: { motif: 'wave', from: 'green', to: 'teal' },
    },
    {
        id: 'tidewater',
        title: 'Tidewater',
        artist: 'Larkspur',
        year: 2016,
        cover: { motif: 'sun', from: 'coral', to: 'pink' },
    },
]

const PLAYING = ALBUMS[0]

const TRACKS: { title: string; duration: number; with?: string }[] = [
    { title: 'Leaving the Sound', duration: 214 },
    { title: 'Low Tide', duration: 247 },
    { title: 'Breakwater', duration: 198, with: 'Grace and Linus' },
    { title: 'Harbor at Dusk', duration: 312 },
    { title: 'Salt Air', duration: 189 },
    { title: 'Lighthouse Keeper', duration: 276 },
    { title: 'Undertow', duration: 233, with: 'Grace and Margaret' },
    { title: 'Open Water', duration: 341 },
    { title: 'Passage', duration: 205 },
    { title: 'Home Before Dark', duration: 268 },
]

const CURRENT = 3
const POSITION = 83

const ALBUM_TRACKS: Track[] = TRACKS.map((track, index) => ({
    id: `t${String(index + 1)}`,
    number: index + 1,
    title: track.title,
    subtitle: track.with,
    duration: track.duration,
}))

const NEXT_UP: Track[] = TRACKS.slice(CURRENT + 1).map((track, index) => ({
    id: `q${String(index)}`,
    title: track.title,
    subtitle: <MetaLine inline items={[PLAYING.artist, PLAYING.title]} />,
    artwork: <Artwork cover={PLAYING.cover} />,
    duration: track.duration,
}))

const THEN: Track[] = [
    { album: ALBUMS[2], title: 'Dry Heat', duration: 224 },
    { album: ALBUMS[4], title: 'Still Pond', duration: 301 },
    { album: ALBUMS[9], title: 'Cedar Line', duration: 187 },
    { album: ALBUMS[6], title: 'Flat Country', duration: 256 },
].map((entry, index) => ({
    id: `p${String(index)}`,
    title: entry.title,
    subtitle: <MetaLine inline items={[entry.album.artist, entry.album.title]} />,
    artwork: <Artwork cover={entry.album.cover} />,
    duration: entry.duration,
}))

/** The album's tracks that are starred. */
const STARRED = ['t2', 't4', 't8']

const HISTORY: Track[] = TRACKS.slice(0, CURRENT).map((track, index) => ({
    id: `h${String(index)}`,
    title: track.title,
    subtitle: <MetaLine inline items={[PLAYING.artist, PLAYING.title]} />,
    artwork: <Artwork cover={PLAYING.cover} />,
    duration: track.duration,
}))

/** What a song's drag is, taken by the rail's playlists. */
const SONG = 'song'

const PLAYLISTS = [
    { id: 'morning-run', label: 'Morning run' },
    { id: 'deep-focus', label: 'Deep focus' },
    { id: 'long-drive', label: 'Long drive' },
    { id: 'sunday-slow', label: 'Sunday slow' },
]

/** The playlist a story opens on its page. */
const OPEN_PLAYLIST = PLAYLISTS[0]

/** A song of an album as a row of a playlist or the queue, with its cover and where it is from. */
function songOf(album: Release, id: string, title: string, duration: number): Track {
    return {
        id,
        title,
        subtitle: <MetaLine inline items={[album.artist, album.title]} />,
        artwork: <Artwork cover={album.cover} />,
        duration,
    }
}

/** The songs each playlist holds as the story opens. */
const PLAYLIST_SONGS: Record<string, Track[]> = {
    'morning-run': [
        ...THEN,
        songOf(ALBUMS[1], 'm1', 'First Ferry', 233),
        songOf(ALBUMS[5], 'm2', 'Island Hopping', 198),
        songOf(ALBUMS[8], 'm3', 'Noon Line', 262),
    ],
    'deep-focus': [songOf(ALBUMS[3], 'd1', 'Glass Floor', 402), songOf(ALBUMS[10], 'd2', 'Long Night', 377)],
    'long-drive': [
        songOf(ALBUMS[2], 'l1', 'Dry Heat', 224),
        songOf(ALBUMS[13], 'l2', 'Reef Road', 291),
        songOf(ALBUMS[15], 'l3', 'Coast Road', 244),
    ],
    'sunday-slow': [],
}

/** The playlists and what is dropped on them: a song let go on a playlist in the rail joins its end, once. */
function usePlaylists() {
    const [lists, setLists] = useState(PLAYLIST_SONGS)
    const add = (list: string, drag: DragData) => {
        const track = drag.value as Track
        const name = PLAYLISTS.find((each) => each.id === list)?.label ?? list
        if (lists[list].some((each) => each.title === track.title)) {
            toast.add({ title: `${String(track.title)} is already in ${name}` })
            return
        }
        // An album's rows carry no cover; their id says which album they are from.
        const album = SHELF.find((each) => track.id.startsWith(`${each.id}/`))
        const entry =
            album === undefined || track.artwork !== undefined
                ? { ...track, id: `${list}:${track.id}` }
                : songOf(album, `${list}:${track.id}`, String(track.title), track.duration ?? 0)
        setLists({ ...lists, [list]: [...lists[list], entry] })
        toast.add({ title: `Added ${String(track.title)} to ${name}` })
    }
    const move = (list: string, from: number, to: number) => setLists({ ...lists, [list]: moveItem(lists[list], from, to) })
    return { lists, add, move }
}

type Playlists = ReturnType<typeof usePlaylists>

const FILM = {
    title: 'The First Light',
    series: 'Coastline',
    by: 'Margaret',
    year: 2025,
    length: 96,
}

const EPISODES: Track[] = [
    {
        title: 'The First Light',
        cover: { motif: 'sun', from: 'amber', to: 'pink' },
        duration: 96,
    },
    {
        title: 'Fishing Villages',
        cover: { motif: 'wave', from: 'blue', to: 'jade' },
        duration: 1712,
    },
    {
        title: 'The Island Ferry',
        cover: { motif: 'rings', from: 'teal', to: 'blue' },
        duration: 1498,
    },
    {
        title: 'Cliffs and Caves',
        cover: { motif: 'peaks', from: 'violet', to: 'blue' },
        duration: 1835,
    },
    {
        title: 'Evening Tide',
        cover: { motif: 'bands', from: 'coral', to: 'violet' },
        duration: 1650,
    },
].map((episode, index) => ({
    id: `e${String(index + 1)}`,
    title: episode.title,
    subtitle: `Episode ${String(index + 1)}`,
    artwork: <Artwork cover={episode.cover as ArtworkCover} wide />,
    duration: episode.duration,
}))

/** The rail's places, the one shown (`place`, or the view's) marked active, and with `playlists` each playlist taking songs dropped on it. */
function groups(view: View, place?: string, playlists?: Playlists): RailGroup[] {
    const shown = place ?? (view === 'video' || view === 'series' ? 'series' : view === 'playlist' ? OPEN_PLAYLIST.id : 'albums')
    const entry = (id: string, label: string, icon: LucideIcon) => ({
        id,
        label,
        icon,
        href: `#${id}`,
        active: id === shown,
    })
    const playlist = (id: string, label: string) =>
        playlists === undefined
            ? entry(id, label, ListMusic)
            : {
                  ...entry(id, label, ListMusic),
                  count: playlists.lists[id].length,
                  drop: {
                      accepts: (drag: DragData) => drag.kind === SONG,
                      onDrop: (drag: DragData) => playlists.add(id, drag),
                  },
              }
    return [
        {
            id: 'library',
            entries: [
                entry('albums', 'Albums', Disc3),
                entry('artists', 'Artists', MicVocal),
                entry('tracks', 'Tracks', Music2),
                entry('favorites', 'Favorites', Star),
            ],
        },
        {
            id: 'playlists',
            title: 'Playlists',
            entries: PLAYLISTS.map((each) => playlist(each.id, each.label)),
        },
        {
            id: 'watch',
            title: 'Watch',
            entries: [entry('films', 'Films', Clapperboard), entry('series', 'Series', Tv)],
        },
    ]
}

const TRAILS: Record<View, Crumb[]> = {
    library: [{ label: 'Albums' }],
    album: [],
    playlist: [{ label: 'Playlists', href: '#' }, { label: OPEN_PLAYLIST.label }],
    queue: [],
    series: [{ label: 'Series', href: '#' }, { label: FILM.series }],
    video: [{ label: 'Series', href: '#' }, { label: FILM.series, href: '#' }, { label: FILM.title }],
}

function AlbumGrid({ albums }: { albums: Release[] }) {
    return (
        <MediaGrid label="Albums">
            {albums.map((album) => (
                <MediaCard
                    key={album.id}
                    title={album.title}
                    subtitle={<MetaLine inline items={[album.artist, album.year]} />}
                    cover={<Artwork cover={album.cover} />}
                    href="#"
                    playing={album.id === PLAYING.id}
                    onPlay={() => undefined}
                    menu={
                        <>
                            <DropdownMenuItem>Play next</DropdownMenuItem>
                            <DropdownMenuItem>Add to queue</DropdownMenuItem>
                            <DropdownMenuItem>Go to artist</DropdownMenuItem>
                        </>
                    }
                />
            ))}
        </MediaGrid>
    )
}

/** How far each episode of the series was watched. */
const WATCHED: Record<string, number> = { e1: 1, e2: 0.42 }

function SeriesPage() {
    return (
        <Page>
            <PageHeader
                title={FILM.series}
                count={`${String(EPISODES.length)} episodes`}
                description={`A year along a northern coast, from the first light over the water to the last ferry of the evening. By ${FILM.by}, ${String(FILM.year)}.`}
            />
            <MediaGrid shape="wide" label={`${FILM.series}, episodes`}>
                {EPISODES.map((episode) => (
                    <MediaCard
                        key={episode.id}
                        shape="wide"
                        title={String(episode.title)}
                        subtitle={episode.subtitle}
                        cover={episode.artwork}
                        badge={formatTime(episode.duration ?? 0)}
                        progress={WATCHED[episode.id]}
                        href="#"
                        onPlay={() => undefined}
                    />
                ))}
            </MediaGrid>
        </Page>
    )
}

function LibraryPage() {
    const [query, setQuery] = useState('')
    const [order, setOrder] = useState<'recent' | 'name' | 'artist' | 'year'>('recent')
    return (
        <Page>
            <PageHeader title="Albums" count={`${String(ALBUMS.length)} albums`} />
            <Toolbar
                search={<SearchField value={query} onValueChange={setQuery} placeholder="Search" />}
                end={
                    <>
                        <Segmented
                            label="Order"
                            value={order}
                            onValueChange={setOrder}
                            options={[
                                { value: 'recent', label: 'Recent' },
                                { value: 'name', label: 'Name' },
                                { value: 'artist', label: 'Artist' },
                                { value: 'year', label: 'Year' },
                            ]}
                        />
                        <Button size="sm" variant="outline">
                            <Shuffle aria-hidden />
                            Shuffle all
                        </Button>
                    </>
                }
            />
            <AlbumGrid albums={ALBUMS} />
        </Page>
    )
}

/**
 * One album's page, its tracks the one playing marked when it is the album playing, more by its
 * artist from `shelf`, and the trail up through `from` and the artist.
 */
function AlbumPage({ album = PLAYING, shelf = ALBUMS, from = 'Music' }: { album?: Release; shelf?: Release[]; from?: string }) {
    const total = TRACKS.reduce((sum, track) => sum + track.duration, 0)
    const [starred, setStarred] = useState(true)
    const [stars, setStars] = useState<ReadonlySet<string>>(() => new Set(STARRED.map((id) => `${album.id}/${id}`)))
    const star = (id: string, on: boolean) =>
        setStars((now) => {
            const next = new Set(now)
            if (on) next.add(id)
            else next.delete(id)
            return next
        })
    return (
        <Page className="@container">
            <PageHeader
                onBack={() => undefined}
                trail={[
                    { label: from, href: '#' },
                    { label: album.artist, href: '#' },
                ]}
                title={album.title}
                meta={
                    <MetaLine
                        size="sm"
                        items={[
                            <span className="font-medium text-foreground">{album.artist}</span>,
                            album.year,
                            `${String(TRACKS.length)} tracks, ${String(Math.round(total / 60))} min`,
                        ]}
                    />
                }
                actions={
                    <>
                        <Button size="sm" variant="outline">
                            <Download aria-hidden />
                            Download
                        </Button>
                        <StarButton variant="outline" starred={starred} onStarredChange={setStarred} />
                        <Button size="sm" variant="outline">
                            <ListPlus aria-hidden />
                            Add to playlist
                        </Button>
                    </>
                }
            />
            <Row gap="2xl" align="start" stackBelowRoom="2xl">
                <Row gap="lg" align="end" wrap className="shrink-0 @2xl:sticky @2xl:top-0 @2xl:w-44 @4xl:w-60">
                    <span className="block size-32 shrink-0 overflow-hidden rounded-surface shadow-surface ring-1 ring-border @2xl:aspect-square @2xl:size-auto @2xl:w-full">
                        <Artwork cover={album.cover} />
                    </span>
                    <Row>
                        <Button size="sm">
                            <Play className="fill-current" aria-hidden />
                            Play
                        </Button>
                        <Button size="sm" variant="outline">
                            <Shuffle aria-hidden />
                            Shuffle
                        </Button>
                    </Row>
                </Row>
                <Stack gap="2xl" className="flex-1">
                    <DraggableTrackList
                        kind={SONG}
                        tracks={ALBUM_TRACKS.map((track) => ({
                            ...track,
                            id: `${album.id}/${track.id}`,
                        }))}
                        current={album.id === PLAYING.id ? `${album.id}/t${String(CURRENT + 1)}` : undefined}
                        playing={album.id === PLAYING.id}
                        onPlay={() => undefined}
                        actions={(track) => (
                            <>
                                <IconButton label="Add to queue">
                                    <ListEnd aria-hidden />
                                </IconButton>
                                <StarButton starred={stars.has(track.id)} onStarredChange={(on) => star(track.id, on)} />
                            </>
                        )}
                    />
                    <Stack as="section">
                        <h2 className="text-sm font-medium">More by {album.artist}</h2>
                        <AlbumGrid albums={shelf.filter((other) => other.artist === album.artist && other.id !== album.id)} />
                    </Stack>
                </Stack>
            </Row>
        </Page>
    )
}

/** The queue: what is playing, what comes after it in the order dragged, and the playlist it moves on to. */
function QueueBody({
    history = false,
    upNext = NEXT_UP,
    onMove,
}: {
    history?: boolean
    upNext?: Track[]
    onMove?: (from: number, to: number) => void
}) {
    if (history) {
        return (
            <PanelSection title="Played this session">
                <TrackList tracks={HISTORY} variant="plain" onPlay={() => undefined} className="-mx-2" />
            </PanelSection>
        )
    }
    const next = upNext.reduce((sum, track) => sum + (track.duration ?? 0), 0)
    return (
        <>
            <PanelSection title="Now playing">
                <Row gap="md" className="min-w-0">
                    <span className="block size-14 shrink-0 overflow-hidden rounded-mini ring-1 ring-border">
                        <Artwork cover={PLAYING.cover} />
                    </span>
                    <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{TRACKS[CURRENT].title}</p>
                        <MetaLine truncate items={[PLAYING.artist, PLAYING.title]} />
                        <p className="font-mono text-xs text-faint tabular-nums">
                            {formatTime(POSITION)} of {formatTime(TRACKS[CURRENT].duration)}
                        </p>
                    </div>
                </Row>
            </PanelSection>
            <PanelSection
                title={`Up next, ${String(upNext.length)} tracks, ${String(Math.round(next / 60))} min`}
                actions={
                    <Button size="xs" variant="ghost">
                        Clear
                    </Button>
                }
            >
                <ReorderableTrackList
                    kind={SONG}
                    tracks={upNext}
                    onMove={(from, to) => onMove?.(from, to)}
                    variant="plain"
                    onPlay={() => undefined}
                    className="-mx-2"
                />
            </PanelSection>
            <PanelSection title="Then, from Morning run">
                <TrackList tracks={THEN} variant="plain" onPlay={() => undefined} className="-mx-2" />
            </PanelSection>
        </>
    )
}

/** A playlist's page: its songs in the listener's own order, each row dragged by its grip or moved by the arrows. */
function PlaylistPage({ playlists }: { playlists: Playlists }) {
    const songs = playlists.lists[OPEN_PLAYLIST.id]
    const total = songs.reduce((sum, track) => sum + (track.duration ?? 0), 0)
    return (
        <Page>
            <PageHeader
                title={OPEN_PLAYLIST.label}
                count={`${String(songs.length)} songs, ${String(Math.round(total / 60))} min`}
                actions={
                    <>
                        <Button size="sm" variant="outline">
                            <Shuffle aria-hidden />
                            Shuffle
                        </Button>
                        <Button size="sm">
                            <Play className="fill-current" aria-hidden />
                            Play
                        </Button>
                    </>
                }
            />
            <ReorderableTrackList
                kind={SONG}
                tracks={songs}
                onMove={(from, to) => playlists.move(OPEN_PLAYLIST.id, from, to)}
                onPlay={() => undefined}
            />
        </Page>
    )
}

function Watch() {
    return (
        <Page>
            <Row gap="xl" align="stretch" stackBelow="xl">
                <Stack gap="lg" className="flex-1">
                    <VideoPlayer
                        src={`${clip}#t=24`}
                        preload="auto"
                        defaultControlsVisible
                        tracks={[{ src: captions, label: 'English', lang: 'en', default: true }]}
                    />
                    <Row gap="md" align="start" justify="between" stackBelow="sm">
                        <div className="min-w-0">
                            <h1 className="text-title font-semibold">{FILM.title}</h1>
                            <MetaLine size="sm" items={[`${FILM.series}, episode 1`, FILM.by, FILM.year, formatTime(FILM.length)]} />
                        </div>
                        <Row>
                            <StarButton variant="outline" />
                            <IconButton label="More">
                                <MoreHorizontal aria-hidden />
                            </IconButton>
                        </Row>
                    </Row>
                    <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
                        The first hour of a day on a northern coast, filmed from one headland as the light comes up over the water and the
                        boats leave the harbor.
                    </p>
                </Stack>
                <Stack as="aside" gap="sm" className="-mx-2 shrink-0 xl:w-80">
                    <GroupLabel as="h2" className="px-2">
                        {FILM.series}, 5 episodes
                    </GroupLabel>
                    <TrackList tracks={EPISODES} current="e1" variant="plain" artwork="wide" onPlay={() => undefined} />
                </Stack>
            </Row>
        </Page>
    )
}

/** The playing track's loudness, drawn as the large player's scrubber. */
const WAVEFORM = waveformOf(4)

/** Whether a key press is the plain letter `key`, typed outside any field. */
function pressed(event: KeyboardEvent, key: string): boolean {
    const target = event.target as HTMLElement | null
    if (event.key.toLowerCase() !== key || event.metaKey || event.ctrlKey || event.altKey) return false
    return target === null || target.closest('input, textarea, select, [contenteditable="true"]') === null
}

/**
 * The player bar, resizable from its top edge, starting at `size` pixels tall. Made taller than
 * its one line, it grows into two rows and a sound visualizer rises behind the title; here it
 * draws a still frame, as the story plays no audio. V shows and hides it, and a toast says which.
 * F opens the fullscreen view and closes it, as the bar's corner button does.
 */
function Player({ queueOpen, size, fullscreen = false }: { queueOpen: boolean; size?: number; fullscreen?: boolean }) {
    const [visualizer, setVisualizer] = useState(true)
    const [full, setFull] = useState(fullscreen)
    // The key handler's own copy of whether it shows, so a press toggles and toasts exactly once.
    const shown = useRef(true)
    useEffect(() => {
        const toggle = (event: KeyboardEvent) => {
            if (pressed(event, 'f')) {
                setFull((open) => !open)
                return
            }
            if (!pressed(event, 'v')) return
            shown.current = !shown.current
            setVisualizer(shown.current)
            toast.add({ title: shown.current ? 'Visualizer shown' : 'Visualizer hidden' })
        }
        window.addEventListener('keydown', toggle)
        return () => window.removeEventListener('keydown', toggle)
    }, [])
    const [playing, setPlaying] = useState(true)
    const [position, setPosition] = useState(POSITION)
    const [volume, setVolume] = useState(0.7)
    const [muted, setMuted] = useState(false)
    const [shuffle, setShuffle] = useState(false)
    const [repeat, setRepeat] = useState<RepeatMode>('all')
    const track = TRACKS[CURRENT]
    return (
        <MediaBar
            title={track.title}
            artist={PLAYING.artist}
            album={PLAYING.title}
            year={PLAYING.year}
            trackNumber={CURRENT + 1}
            trackCount={TRACKS.length}
            artwork={<Artwork cover={PLAYING.cover} />}
            playing={playing}
            onPlayingChange={setPlaying}
            position={position}
            duration={track.duration}
            onSeek={setPosition}
            buffered={[{ start: 0, end: 180 }]}
            waveform={WAVEFORM}
            visualizer={visualizer ? <SoundVisualizer frame={FRAME} label="What is playing" /> : undefined}
            defaultSize={size}
            fullscreen={full}
            onFullscreenChange={setFull}
            volume={volume}
            onVolumeChange={setVolume}
            muted={muted}
            onMutedChange={setMuted}
            onPrevious={() => undefined}
            onNext={() => undefined}
            shuffle={shuffle}
            onShuffleChange={setShuffle}
            repeat={repeat}
            onRepeatChange={setRepeat}
            extra={
                <TransportButton label="Queue" pressed={queueOpen}>
                    <ListMusic aria-hidden />
                </TransportButton>
            }
        />
    )
}

function MusicApp({ view, player, fullscreen = false }: { view: View; player?: number; fullscreen?: boolean }) {
    const [collapsed, setCollapsed] = useState(false)
    const [tab, setTab] = useState('queue')
    const [upNext, setUpNext] = useState(NEXT_UP)
    const playlists = usePlaylists()
    const queue = view === 'queue'
    const moveNext = (from: number, to: number) => setUpNext(moveItem(upNext, from, to))
    return (
        <TooltipProvider>
            <RailDrops>
                <Shell
                    rail={
                        <Rail
                            mark={<TidevannMark />}
                            name="Tidevann"
                            groups={groups(view, undefined, playlists)}
                            collapsed={collapsed}
                            onCollapsedChange={setCollapsed}
                            foot={
                                <AccountMenu
                                    name="ada"
                                    image={pictureOf('ada')}
                                    where="tidevann.example.org"
                                    collapsed={collapsed}
                                    onSettings={() => undefined}
                                />
                            }
                        />
                    }
                    top={<TopBar trail={TRAILS[view]} onSearch={() => undefined} />}
                    panel={
                        queue ? (
                            <SidePanel
                                tabs={[
                                    {
                                        id: 'queue',
                                        label: 'Queue',
                                        content: <QueueBody upNext={upNext} onMove={moveNext} />,
                                    },
                                    {
                                        id: 'history',
                                        label: 'History',
                                        content: <QueueBody history />,
                                    },
                                ]}
                                active={tab}
                                onActiveChange={setTab}
                            />
                        ) : undefined
                    }
                    foot={
                        <StatusLine note="Playing on this computer">
                            <StatusItem label="library">{`${String(ALBUMS.length)} albums`}</StatusItem>
                        </StatusLine>
                    }
                    bottom={
                        view === 'video' || view === 'series' ? undefined : (
                            <Player queueOpen={queue} size={player} fullscreen={fullscreen} />
                        )
                    }
                >
                    {view === 'library' && <LibraryPage />}
                    {view === 'album' && <AlbumPage />}
                    {view === 'playlist' && <PlaylistPage playlists={playlists} />}
                    {view === 'series' && <SeriesPage />}
                    {view === 'video' && <Watch />}
                    {queue && (
                        <>
                            <div className="hidden lg:block">
                                <AlbumPage />
                            </div>
                            <div className="lg:hidden">
                                <Page>
                                    <PageHeader title="Queue" count={`${String(upNext.length + THEN.length)} tracks`} />
                                    <div className="-mx-(--density-page-inset) border-y border-border">
                                        <QueueBody upNext={upNext} onMove={moveNext} />
                                    </div>
                                </Page>
                            </div>
                        </>
                    )}
                </Shell>
            </RailDrops>
            <Toaster />
        </TooltipProvider>
    )
}

/** More records on the shelf, by artists the album grid leaves out, so the library's tree is taller than the rail. */
const MORE: Release[] = [
    {
        id: 'shoals',
        title: 'Shoals',
        artist: 'Brackwater Duo',
        year: 2024,
        cover: { motif: 'wave', from: 'teal', to: 'blue' },
    },
    {
        id: 'neap-tide',
        title: 'Neap Tide',
        artist: 'Brackwater Duo',
        year: 2021,
        cover: { motif: 'bands', from: 'blue', to: 'violet' },
    },
    {
        id: 'sea-glass',
        title: 'Sea Glass',
        artist: 'Eelgrass',
        year: 2023,
        cover: { motif: 'dots', from: 'jade', to: 'teal' },
    },
    {
        id: 'quayside',
        title: 'Quayside',
        artist: 'Eelgrass',
        year: 2020,
        cover: { motif: 'rings', from: 'amber', to: 'pink' },
    },
    {
        id: 'long-swell',
        title: 'Long Swell',
        artist: 'Eelgrass',
        year: 2018,
        cover: { motif: 'wave', from: 'violet', to: 'blue' },
    },
    {
        id: 'ebb-and-flow',
        title: 'Ebb and Flow',
        artist: 'Kelpwood',
        year: 2023,
        cover: { motif: 'sun', from: 'green', to: 'amber' },
    },
    {
        id: 'lantern-rock',
        title: 'Lantern Rock',
        artist: 'Northwater Choir',
        year: 2022,
        cover: { motif: 'peaks', from: 'coral', to: 'amber' },
    },
    {
        id: 'estuary',
        title: 'Estuary',
        artist: 'Saltmarsh Ensemble',
        year: 2025,
        cover: { motif: 'bands', from: 'teal', to: 'jade' },
    },
    {
        id: 'skerries',
        title: 'Skerries',
        artist: 'Saltmarsh Ensemble',
        year: 2019,
        cover: { motif: 'rings', from: 'blue', to: 'teal' },
    },
    {
        id: 'pilot-light',
        title: 'Pilot Light',
        artist: 'The Tidelines',
        year: 2024,
        cover: { motif: 'sun', from: 'pink', to: 'coral' },
    },
    {
        id: 'driftwood',
        title: 'Driftwood',
        artist: 'The Tidelines',
        year: 2022,
        cover: { motif: 'peaks', from: 'jade', to: 'green' },
    },
    {
        id: 'shingle-beach',
        title: 'Shingle Beach',
        artist: 'The Tidelines',
        year: 2017,
        cover: { motif: 'dots', from: 'violet', to: 'pink' },
    },
]

/** Every record in the library, the album grid's and the rest. */
const SHELF: Release[] = [...ALBUMS, ...MORE]

const artistId = (artist: string) => `artist:${artist.toLowerCase().replaceAll(' ', '-')}`

/** The library as the rail's tree: each artist by name, its albums under it, newest first. */
const LIBRARY: TreeNode[] = [...new Set(SHELF.map((album) => album.artist))]
    .sort((one, other) => one.localeCompare(other))
    .map((artist) => {
        const albums = SHELF.filter((album) => album.artist === artist).sort((one, other) => other.year - one.year)
        return {
            id: artistId(artist),
            label: artist,
            meta: albums.length,
            children: albums.map((album) => ({
                id: album.id,
                label: album.title,
                meta: album.year,
            })),
        }
    })

/** An artist's page: their albums as covers. */
function ArtistPage({ artist }: { artist: string }) {
    const albums = SHELF.filter((album) => album.artist === artist).sort((one, other) => other.year - one.year)
    return (
        <Page>
            <PageHeader trail={[{ label: 'Artists', href: '#' }]} title={artist} count={`${String(albums.length)} albums`} />
            <AlbumGrid albums={albums} />
        </Page>
    )
}

/** What a place other than Artists shows here: its name over the album grid. */
function PlacePage({ label }: { label: string }) {
    return (
        <Page>
            <PageHeader title={label} count={`${String(ALBUMS.length)} albums`} />
            <AlbumGrid albums={ALBUMS} />
        </Page>
    )
}

const PLACES = groups('library')
const labelOf = (place: string) => PLACES.flatMap((group) => group.entries).find((entry) => entry.id === place)?.label ?? place

/**
 * The library in the rail itself: on Artists the rail holds a tree of the artists and their albums
 * with its search, under the row back to every place, and the album chosen in the tree opens in the
 * page. `collapsed` holds the rail narrowed to the places' icons, and `drawer` opens it as the
 * drawer on a phone.
 */
function LibraryApp({ collapsed: start = false, drawer = false }: { collapsed?: boolean; drawer?: boolean }) {
    const [collapsed, setCollapsed] = useState(start)
    const [drawerOpen, setDrawerOpen] = useState(drawer)
    const [place, setPlace] = useState('artists')
    const [chosen, setChosen] = useState(PLAYING.id)
    const [query, setQuery] = useState('')
    const playlists = usePlaylists()
    const album = SHELF.find((each) => each.id === chosen)
    const artist = LIBRARY.find((node) => node.id === chosen)?.label ?? album?.artist ?? PLAYING.artist
    const go = (id: string) => setPlace(id)
    const library = place === 'artists'
    // The album's and the artist's pages carry their own trail, as the album page does in the app.
    const trail: Crumb[] = library ? [] : [{ label: labelOf(place) }]
    return (
        <TooltipProvider>
            <RailDrops>
                <Shell
                    route={`${place}:${chosen}`}
                    drawerOpen={drawerOpen}
                    onDrawerOpenChange={setDrawerOpen}
                    palette={placeCommands(PLACES, (href) => go(href.slice(1)))}
                    rail={
                        <LinkProvider render={routerLink((href) => go(href.slice(1)))}>
                            <Rail
                                mark={<TidevannMark />}
                                name="Tidevann"
                                groups={groups('library', place, playlists)}
                                collapsed={collapsed}
                                onCollapsedChange={setCollapsed}
                                body={
                                    library
                                        ? {
                                              title: 'Artists',
                                              search: <SearchField value={query} onValueChange={setQuery} />,
                                              content: (
                                                  <Tree
                                                      label="Artists"
                                                      nodes={LIBRARY}
                                                      query={query}
                                                      selected={[chosen]}
                                                      onSelectedChange={([id]) => {
                                                          if (id !== undefined) setChosen(id)
                                                      }}
                                                      defaultExpanded={[artistId(artist)]}
                                                  />
                                              ),
                                          }
                                        : undefined
                                }
                                foot={
                                    <AccountMenu
                                        name="ada"
                                        image={pictureOf('ada')}
                                        where="tidevann.example.org"
                                        collapsed={collapsed}
                                        onSettings={() => undefined}
                                    />
                                }
                            />
                        </LinkProvider>
                    }
                    top={<TopBar trail={trail} />}
                    foot={
                        <StatusLine note="Playing on this computer">
                            <StatusItem label="library">{`${String(SHELF.length)} albums`}</StatusItem>
                        </StatusLine>
                    }
                    bottom={<Player queueOpen={false} />}
                >
                    {library ? (
                        album === undefined ? (
                            <ArtistPage artist={artist} />
                        ) : (
                            <AlbumPage album={album} shelf={SHELF} from="Artists" />
                        )
                    ) : place === 'series' || place === 'films' ? (
                        <SeriesPage />
                    ) : (
                        <PlacePage label={labelOf(place)} />
                    )}
                </Shell>
            </RailDrops>
            <Toaster />
        </TooltipProvider>
    )
}

const meta: Meta = { title: 'Apps/Music' }
export default meta

/** The album grid, its covers drawn, with the playing album marked and the player bar along the foot. */
export const Library: StoryObj = {
    name: 'Library',
    render: () => <MusicApp view="library" />,
}

/**
 * One album's page: back and the trail through the music and its artist over the title, the
 * artist and year under it, and Download, the favorite star and Add to playlist at its end. The
 * cover stays beside the tracks as they scroll; the one playing is drawn in the accent with a
 * speaker for its number, and each row carries its own add to the queue and star. A row dragged
 * onto a playlist in the rail (from the keyboard, its grip picks it up) adds it there, the
 * playlist's count going up.
 */
export const Album: StoryObj = {
    name: 'Album',
    render: () => <MusicApp view="album" />,
}

/**
 * A playlist in the listener's own order: a row dragged by the grip at its end (a finger holds it
 * a moment first) moves the rest aside to show where it lands, and with the grip focused the
 * arrows move it a place. A row let go on another playlist in the rail is added there.
 */
export const Playlist: StoryObj = {
    name: 'Playlist',
    render: () => <MusicApp view="playlist" />,
}

/**
 * The library in the rail itself, in one column: on Artists the rail holds a tree of the artists
 * and their albums in place of its places, with a search that stays as the tree scrolls, under All
 * places, the row that shows every place again. The album chosen in the tree opens in the page, and
 * an artist chosen opens their albums. A place chosen from All places leaves the library, and
 * Artists brings it back; the palette still goes to every place. The head, the width, the edge
 * and the account stay as they are on every other page.
 */
export const LibraryRail: StoryObj = {
    name: 'Library rail',
    render: () => <LibraryApp />,
}

/**
 * The app holds the rail collapsed: a tree has no icon form, so the rail draws the places' icons,
 * Artists marked, and the mark or the edge expands it back to the library. On a phone the rail
 * opens as the drawer, here open, drawn expanded with the library in it; an album chosen there
 * opens in the page and closes the drawer.
 */
export const LibraryCollapsed: StoryObj = {
    name: 'Library collapsed',
    render: () => <LibraryApp collapsed drawer />,
}

/**
 * The queue in the side panel beside the album, its button pressed in the bar, with Clear at the
 * end of Up next's heading; on a phone the queue is the page. Up next is put in order by each row's
 * grip, and a row let go on a playlist in the rail is added there.
 */
export const Queue: StoryObj = {
    name: 'Queue',
    render: () => <MusicApp view="queue" />,
}

/**
 * The player dragged up from its top edge, docked between the album and the foot: the cover
 * across two rows under the rail, the title large beside the transport over the track's
 * waveform, the visualizer rising behind them, and the account still at the window's bottom edge
 * beside the foot strip.
 */
export const NowPlaying: StoryObj = {
    name: 'Now playing',
    render: () => <MusicApp view="album" player={300} />,
}

/**
 * The fullscreen view, opened from the player's corner button or with F: what plays across the
 * head, the visualizer between, and the waveform along the foot, dark whatever the scheme. F or
 * Escape leaves it.
 */
export const Fullscreen: StoryObj = {
    name: 'Fullscreen',
    render: () => <MusicApp view="album" player={300} fullscreen />,
}

/** A series' episodes as wide covers, with their lengths and how far each was watched. */
export const Series: StoryObj = {
    name: 'Series',
    render: () => <MusicApp view="series" />,
}

/** A film in the video player with its controls shown and the rest of its series beside it. */
export const Video: StoryObj = {
    name: 'Video',
    render: () => <MusicApp view="video" />,
}
