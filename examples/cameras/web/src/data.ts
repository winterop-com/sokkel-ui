/**
 * What the watch keeps on the simulated backend: each camera's state and view, the zones drawn on
 * them, the alerts they raised and the tags people on watch put on what the finder saw. The
 * pictures themselves, and everything in them, come from the scenes in `sim/world`.
 */
import type { CameraState } from '@winterop-com/sokkel-ui/CameraWall'
import type { PicturePoint, ZoneTone } from '@winterop-com/sokkel-ui/PictureZones'
import { collection } from 'tidevann-shared/backend'

import { CAMERAS, HOME, type Label, type View } from './sim/world'

export type Person = 'ada' | 'grace' | 'linus' | 'margaret'

/** Who is on watch in this browser. */
export const ME: Person = 'ada'

/** A camera as the watch keeps it: its state, where it looks, and since when it records. */
export interface CameraRow {
    id: string
    state: CameraState
    view: View
    /** The preset it stands at, until it is turned by hand. */
    preset: string | null
    /** Since when it has recorded, in scene seconds; null while it does not. */
    recordingSince: number | null
    /** Since when a battery camera has rested, in scene seconds: its last picture is from then. */
    asleepSince?: number
}

/** A zone on a camera's picture, its corners in the camera's panorama so it stays put as the camera turns. */
export interface ZoneRow {
    id: string
    camera: string
    name: string
    kind: 'region' | 'line'
    points: PicturePoint[]
    /** Primary only counts what enters; warning and critical raise an alert. */
    tone: ZoneTone
    /** What it watches for. */
    labels: Label[]
}

/** An alert a zone raised: what entered or crossed it, and when. */
export interface AlertRow {
    id: string
    camera: string
    zone: string
    zoneName: string
    tone: 'warning' | 'critical'
    /** The finder's detection, which the review and the sightings know it by. */
    detection: string
    label: Label
    /** Scene seconds. */
    at: number
    read: boolean
    /** Who took it, once someone has. */
    acknowledgedBy: Person | null
}

/** What people on watch said of something the finder saw. */
export interface MarkRow {
    /** The camera and the detection: `harbor-gate/p2-418`. */
    id: string
    tags: string[]
}

/** Scene time: seconds since midnight UTC of the day the demo counts from, so a day passes as it does. */
export const now = (): number => Date.now() / 1000

const START = now()

export const cameras = collection<CameraRow>('cameras', () =>
    CAMERAS.map((camera) => ({
        id: camera.id,
        state: camera.id === 'larkspur-pier' ? 'offline' : camera.battery === true ? 'asleep' : 'recording',
        asleepSince: camera.battery === true ? START - 600 : undefined,
        view: HOME,
        preset: null,
        recordingSince: camera.id === 'larkspur-pier' || camera.id === 'juniper-yard' ? null : START - 3 * 3600,
    })),
)

/** Where the watch's own zones start, in each camera's panorama (x across 0 to 2, y down 0 to 1). */
const SEED_ZONES: ZoneRow[] = [
    {
        id: 'quay-edge',
        camera: 'harbor-quay',
        name: 'Quay edge',
        kind: 'region',
        points: [
            [0.9, 0.8],
            [1.2, 0.8],
            [1.2, 0.98],
            [0.9, 0.98],
        ],
        tone: 'warning',
        labels: ['person'],
    },
    {
        id: 'harbor-mouth',
        camera: 'harbor-quay',
        name: 'Harbor mouth',
        kind: 'line',
        points: [
            [1.3, 0.45],
            [1.3, 0.75],
        ],
        tone: 'warning',
        labels: ['vessel'],
    },
    {
        id: 'gate',
        camera: 'harbor-gate',
        name: 'Gate',
        kind: 'region',
        points: [
            [0.9, 0.84],
            [1.25, 0.84],
            [1.3, 0.99],
            [0.85, 0.99],
        ],
        tone: 'critical',
        labels: ['person'],
    },
    {
        id: 'gate-line',
        camera: 'harbor-gate',
        name: 'Gate line',
        kind: 'line',
        points: [
            [1.05, 0.6],
            [1.05, 0.82],
        ],
        tone: 'primary',
        labels: ['vehicle'],
    },
    {
        id: 'dock',
        camera: 'juniper-dock',
        name: 'Dock',
        kind: 'region',
        points: [
            [0.3, 0.82],
            [0.7, 0.82],
            [0.7, 0.98],
            [0.3, 0.98],
        ],
        tone: 'primary',
        labels: ['person'],
    },
    {
        id: 'yard',
        camera: 'juniper-yard',
        name: 'Yard',
        kind: 'region',
        points: [
            [0.7, 0.86],
            [1.3, 0.86],
            [1.3, 0.99],
            [0.7, 0.99],
        ],
        tone: 'warning',
        labels: ['person'],
    },
    {
        id: 'turnoff',
        camera: 'larkspur-road',
        name: 'Turnoff',
        kind: 'line',
        points: [
            [0.9, 0.6],
            [0.9, 0.82],
        ],
        tone: 'primary',
        labels: ['vehicle'],
    },
    {
        id: 'pier-end',
        camera: 'larkspur-pier',
        name: 'Pier end',
        kind: 'region',
        points: [
            [1.2, 0.8],
            [1.6, 0.8],
            [1.6, 0.98],
            [1.2, 0.98],
        ],
        tone: 'critical',
        labels: ['person'],
    },
]

export const zones = collection<ZoneRow>('zones', () => SEED_ZONES)

export const alerts = collection<AlertRow>('alerts', () => [])

export const marks = collection<MarkRow>('marks', () => [])

/** How many alerts the watch keeps; the oldest go first. */
export const KEEP_ALERTS = 300

/** How far back a camera's recording reaches, in seconds. */
export const KEPT = 30 * 60

export const LABEL_WORDS: Record<Label, string> = { vessel: 'Vessel', person: 'Person', vehicle: 'Vehicle' }

export const PLACE_WORDS: Record<'harbor' | 'juniper' | 'larkspur', string> = { harbor: 'Harbor', juniper: 'Juniper', larkspur: 'Larkspur' }

/** The tags offered on a sighting. */
export const TAG_SUGGESTIONS = [
    'staff',
    'visitor',
    'delivery',
    'pilot boat',
    'ferry',
    'fishing',
    'after hours',
    'checked',
    'false alarm',
    'follow up',
]
