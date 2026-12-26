'use client'

import { useEffect, useLayoutEffect, useRef } from 'react'

import {
    artworkKey,
    bindActions,
    describeMedia,
    MEDIA_SESSION_ACTIONS,
    mediaSession,
    needsPosition,
    positionOf,
    runAction,
    tellPlaying,
    tellPosition,
    type MediaSessionInfo,
    type ToldPosition,
} from './media-session'

export type { MediaSessionDrawing, MediaSessionHandlers, MediaSessionImage, MediaSessionInfo, MediaSkip } from './media-session'

/**
 * Tells the operating system what plays, so that its media keys, its media widget and the lock screen can
 * show and control it. Pass `null` while nothing plays. The system gets:
 *
 * - the title, artist, album and artwork, as the metadata of the session. The artwork is the address of a
 *   picture, a picture at more than one size, or a drawing. A drawing is made on a canvas at each size that
 *   the system asks for, such as with `coverArtwork` from `Artwork`.
 * - whether it plays
 * - the position in its `duration`, at its `rate`
 * - a handler for each control of the system that the app supplies: play, pause, stop, previoustrack,
 *   nexttrack, seekbackward, seekforward, seekto
 *
 * Call it one time, in the component with the state of the app's player. It sends the position again only
 * when that is different from the system's own calculation, so the app can pass the time on every tick. A
 * live stream has no duration and sends no position.
 *
 * Handlers can change on every render, because each control is bound one time and calls the latest handler.
 * When the component unmounts, the hook removes everything. In a browser without a media session, it does
 * nothing.
 */
export function useMediaSession(info: MediaSessionInfo | null | undefined): void {
    const latest = useRef(info)
    useLayoutEffect(() => {
        latest.current = info
    })

    const active = info !== null && info !== undefined
    const title = info?.title
    const artist = info?.artist
    const album = info?.album
    const artwork = artworkKey(info?.artwork)
    const playing = info?.playing ?? false
    useEffect(() => {
        const session = mediaSession()
        if (session === undefined) return
        const now = latest.current
        describeMedia(session, now === null || now === undefined ? null : now)
    }, [active, title, artist, album, artwork])

    useEffect(() => {
        const session = mediaSession()
        if (session !== undefined) tellPlaying(session, active ? playing : null)
    }, [active, playing])

    const told = useRef<ToldPosition | null>(null)
    const state = active ? positionOf(info) : undefined
    const duration = state?.duration
    const position = state?.position
    const rate = state?.playbackRate
    useEffect(() => {
        const session = mediaSession()
        if (session === undefined) return
        if (duration === undefined || position === undefined) {
            if (told.current !== null) tellPosition(session, undefined)
            told.current = null
            return
        }
        const next: ToldPosition = { state: { duration, position, playbackRate: rate }, playing, at: performance.now() }
        if (!needsPosition(told.current, next)) return
        told.current = tellPosition(session, next.state) ? next : null
    }, [duration, position, rate, playing])

    const actions = MEDIA_SESSION_ACTIONS.filter((action) => info?.handlers?.[action] !== undefined).join(' ')
    useEffect(() => {
        const session = mediaSession()
        if (session === undefined || actions === '') return
        return bindActions(session, actions.split(' ') as typeof MEDIA_SESSION_ACTIONS, (action, details) =>
            runAction(latest.current?.handlers, action, details, latest.current?.skip),
        )
    }, [actions])

    useEffect(
        () => () => {
            const session = mediaSession()
            if (session === undefined) return
            describeMedia(session, null)
            tellPlaying(session, null)
            tellPosition(session, undefined)
            told.current = null
        },
        [],
    )
}
