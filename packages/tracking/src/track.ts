/**
 * A track is one object that a tracking console follows on a map, as a plain record that an app can
 * serialize. Every reader in this package (flights, AIS, orbits, network connections) gives tracks in this
 * shape. Thus a map layer, a list and a filter can use all of them in the same way.
 */

/** The affiliation of a track. */
export type TrackAffiliation = 'friend' | 'hostile' | 'neutral' | 'unknown' | 'pending'

/** The kind of object that a track follows. */
export type TrackKind = 'vessel' | 'aircraft' | 'satellite' | 'vehicle' | 'sensor' | 'other'

/** A point as longitude and latitude, in degrees. */
export type LonLat = [lon: number, lat: number]

/**
 * The other values of a track, in addition to its position. They are only plain data, so a track can become
 * JSON and back without a loss.
 */
export type TrackProperties = Record<string, string | number | boolean | null>

/** One object on a map. The units are SI: meters, meters per second, degrees, milliseconds. */
export interface Track {
    /** The id of the track. It does not change between updates: the same aircraft, vessel or host keeps its id. */
    id: string
    lon: number
    lat: number
    /** The direction of the object, in degrees from true north, clockwise. */
    heading?: number
    /** Speed over ground, in meters per second. */
    speed?: number
    /** Altitude, in meters. */
    altitude?: number
    affiliation: TrackAffiliation
    kind: TrackKind
    /** The text beside the track on a map or in a list: a callsign, the name of a vessel, a host. */
    label?: string
    /** The past positions, as longitude and latitude, oldest first. */
    trail?: LonLat[]
    /** The time of the last report of the position, in milliseconds since the epoch. */
    updatedAt?: number
    /** The feed that contained the track. */
    source?: string
    properties?: TrackProperties
}

/** All affiliations, in the order of the words. */
export const TRACK_AFFILIATIONS: readonly TrackAffiliation[] = ['friend', 'hostile', 'neutral', 'unknown', 'pending']

/** All kinds, in the order of the words. */
export const TRACK_KINDS: readonly TrackKind[] = ['vessel', 'aircraft', 'satellite', 'vehicle', 'sensor', 'other']

/** Gives the affiliation of a track from the data of its feed. With undefined, the affiliation is `unknown`. */
export type TrackClassifier = (track: Track) => TrackAffiliation | undefined

/** One knot in meters per second. */
export const KNOT = 1852 / 3600

/** One foot in meters. */
export const FOOT = 0.3048
