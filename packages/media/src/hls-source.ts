import type Hls from 'hls.js'
import type { ErrorData, FragLoadedData, HlsConfig, LoaderConfig, LoaderResponse, RetryConfig } from 'hls.js'

import type { VideoErrorKind, VideoSource, VideoSourceStats } from '@winterop-com/sokkel-ui/media/video-source'

/** The hls.js module, as an import gives it. */
export interface HlsModule {
    default: typeof Hls
}

export interface HlsSourceOptions {
    /** The settings of hls.js itself, given to it without a change. */
    config?: Partial<HlsConfig>
    /**
     * Whether Apple's WebKit plays the stream with its own HLS and without hls.js. This is Safari, the
     * WKWebView of a desktop shell on macOS, and every browser on an iPhone or iPad. A browser that plays HLS
     * but has no Media Source Extensions for hls.js does the same.
     *
     * When this is off, hls.js plays the stream in every browser with Media Source Extensions. Chromium also
     * says that it plays HLS, but it always uses hls.js (`playsHlsNatively`).
     */
    native?: boolean
    /**
     * The number of times that hls.js recovers from a fatal network or media error. After that, the source
     * stops, and the player makes the next try. Each kind of error has its own count, which starts again from
     * zero after a fragment is in the buffer.
     */
    recoveries?: number
    /**
     * Whether to skip a segment that is in the list of a live stream but missing on the server (a 4xx). The
     * default is off, but hls.js alone skips such a segment.
     *
     * When it is off, hls.js requests the segment again with longer and longer waits, and the player waits
     * for it. If this takes too long, the player's own tries start. The playback continues from its position
     * when the segment is there. An app's own `shouldRetry` in `config.fragLoadPolicy` has priority over this
     * option.
     */
    skipMissing?: boolean
    /** Loads hls.js. The default is a dynamic import of `hls.js`, which loads only when a stream needs it. */
    load?: () => Promise<HlsModule>
}

/** The media type to ask a browser whether it plays HLS itself. */
export const HLS_TYPE = 'application/vnd.apple.mpegurl'

/** Whether the browser has Media Source Extensions, which hls.js needs. */
export function hasMediaSource(scope: object = globalThis): boolean {
    return 'MediaSource' in scope || 'ManagedMediaSource' in scope || 'WebKitMediaSource' in scope
}

/**
 * Whether a user agent is Apple's WebKit, whose own HLS is Apple's media software. This is Safari, a
 * WKWebView (its user agent does not contain Safari), and every browser on an iPhone or iPad. It is not
 * Chromium, whose user agent also contains AppleWebKit, and not WebKit on Linux.
 */
export function isAppleWebKit(userAgent: string): boolean {
    return /AppleWebKit\//.test(userAgent) && /Macintosh|iPhone|iPad|iPod/.test(userAgent) && !/Chrome\/|Chromium\/|Android/.test(userAgent)
}

/** The data that decides whether a browser plays HLS itself. The default is that of the page. */
export interface NativeHlsContext {
    userAgent?: string
    /** The object that has the Media Source Extensions, if there are any. It is the window. */
    scope?: object
}

/**
 * Whether the element plays HLS itself and not through hls.js. This is so when the element says that it can,
 * in Apple's WebKit or in a browser without Media Source Extensions. Chromium also says that it can. But its
 * own player fails when a live stream loads paused and then plays, so hls.js plays the stream there.
 */
export function playsHlsNatively(
    video: Pick<HTMLVideoElement, 'canPlayType'>,
    { userAgent = typeof navigator === 'undefined' ? '' : navigator.userAgent, scope = globalThis }: NativeHlsContext = {},
): boolean {
    return video.canPlayType(HLS_TYPE) !== '' && (isAppleWebKit(userAgent) || !hasMediaSource(scope))
}

function kindOf(type: string): VideoErrorKind {
    if (type === 'networkError') return 'network'
    if (type === 'mediaError' || type === 'muxError') return 'decode'
    return 'other'
}

const loadHls = () => import('hls.js')

/** The fatal network errors of the playlist itself, which `startLoad` cannot load again: only `loadSource` fetches it anew. */
const PLAYLIST_ERRORS: ReadonlySet<string> = new Set(['manifestLoadError', 'manifestLoadTimeOut'])

/**
 * The action of the source after a fatal hls.js error, from the number of tries for each kind of error until
 * now:
 *
 * - `reload`: load the playlist again
 * - `load`: continue to load fragments
 * - `recover`: recover the decoder
 * - or stop, and tell the player
 *
 * When a playlist cannot be parsed, the source stops immediately, because a new request would give the same
 * playlist.
 */
export function hlsRecovery(
    data: Pick<ErrorData, 'type' | 'details'>,
    tries: { network: number; media: number },
    recoveries: number,
): 'reload' | 'load' | 'recover' | 'give-up' {
    const kind = kindOf(data.type)
    if (data.details === 'manifestParsingError') return 'give-up'
    if (kind === 'network' && tries.network < recoveries) return PLAYLIST_ERRORS.has(data.details) ? 'reload' : 'load'
    if (kind === 'decode' && tries.media < recoveries) return 'recover'
    return 'give-up'
}

/**
 * Whether hls.js requests a fragment again after an error. The result is hls.js's own answer (`retry`). On a
 * live stream, it is also true for a fragment that is missing on the server (a 4xx). This is so while
 * `retryCount` is below the `maxNumRetry` of the policy. Such a segment can be in the list before the server
 * writes it.
 *
 * hls.js itself does not retry a 4xx, and skips such a fragment on a live stream. The playback would then
 * jump past the missing part.
 */
export function retriesMissing(
    retry: boolean,
    retryCount: number,
    retryConfig: Pick<RetryConfig, 'maxNumRetry'> | null | undefined,
    response: Pick<LoaderResponse, 'code'> | undefined,
    live: boolean,
): boolean {
    if (retry) return true
    return missingLive(response, live) && retryConfig !== null && retryConfig !== undefined && retryCount < retryConfig.maxNumRetry
}

/** Whether a fragment's answer says a live stream's server has it not: a 4xx. */
function missingLive(response: Pick<LoaderResponse, 'code'> | undefined, live: boolean): boolean {
    const code = response?.code ?? 0
    return live && code >= 400 && code < 500
}

/**
 * The settings of hls.js, with a fragment policy that uses `retriesMissing`. The policy is the app's own, or
 * the default of hls.js. An app's own `shouldRetry`, or a policy that never retries, does not change.
 * `exhausted` is called for a missing live fragment that has no tries left.
 */
export function waitingConfig(
    config: Partial<HlsConfig> | undefined,
    defaults: Pick<HlsConfig, 'fragLoadPolicy'>,
    live: () => boolean,
    exhausted: () => void,
): Partial<HlsConfig> | undefined {
    const policy: LoaderConfig = config?.fragLoadPolicy?.default ?? defaults.fragLoadPolicy.default
    const errorRetry = policy.errorRetry
    if (errorRetry === null || errorRetry.shouldRetry !== undefined) return config
    const shouldRetry: RetryConfig['shouldRetry'] = (retryConfig, retryCount, _isTimeout, response, retry) => {
        const again = retriesMissing(retry, retryCount, retryConfig, response, live())
        if (!again && missingLive(response, live())) exhausted()
        return again
    }
    return { ...config, fragLoadPolicy: { default: { ...policy, errorRetry: { ...errorRetry, shouldRetry } } } }
}

/** A number hls.js reports, when it is one: its estimates are `NaN` until it has measured. */
const measured = (value: number | undefined): number | undefined =>
    value !== undefined && Number.isFinite(value) && value > 0 ? value : undefined

/** The size and the length of the fragments that hls.js has loaded. They give a bitrate when the playlist contains none. */
export interface HlsLoaded {
    bytes: number
    /** The number of seconds of media. */
    duration: number
}

/**
 * The data that hls.js has about the playback, for a stats overlay. The bitrate of a rendition comes from its
 * playlist. A single media playlist, as an encoder writes it, contains none. The bitrate is then the size of
 * the loaded fragments divided by their length.
 */
export function hlsStats(
    hls: Pick<Hls, 'bandwidthEstimate' | 'currentLevel' | 'levels' | 'mainForwardBufferInfo' | 'latestLevelDetails'>,
    loaded?: HlsLoaded,
): VideoSourceStats {
    const index = hls.currentLevel
    const level = index >= 0 ? hls.levels[index] : undefined
    const weighed = loaded !== undefined && loaded.duration > 0 ? (loaded.bytes * 8) / loaded.duration : undefined
    return {
        engine: 'hls.js',
        bandwidth: measured(hls.bandwidthEstimate),
        level:
            level === undefined
                ? undefined
                : {
                      index,
                      count: hls.levels.length,
                      bitrate: measured(level.bitrate) ?? measured(weighed),
                      width: measured(level.width),
                      height: measured(level.height),
                  },
        bufferAhead: hls.mainForwardBufferInfo?.len,
        live: hls.latestLevelDetails?.live,
    }
}

/**
 * An HTTP live stream (HLS) for the `source` of `VideoPlayer`, from the URL of its playlist.
 *
 * **Engine.** Apple's WebKit gets the URL itself, and so does a browser that plays HLS but has no Media
 * Source Extensions (`playsHlsNatively`). Every other browser, also Chromium, loads hls.js with a dynamic
 * import when a stream first plays. It uses hls.js with Media Source Extensions. The hls.js package is an
 * optional peer dependency of this package, so an app that plays streams must install it.
 *
 * **Start.** The load starts at the position of the player (`startAt`, or the position at which a try
 * continues). Thus the first loaded fragment is the first one to play. A live stream without such a position
 * starts at its live edge.
 *
 * **Errors.** After a fatal network error, the source loads again, or loads the playlist again if that
 * failed. After a fatal media error, it recovers the decoder. It does each a maximum of `recoveries` times.
 * Then it stops, and the player's own tries start.
 *
 * When a playlist cannot be parsed, the source stops immediately (`hlsRecovery`). The source reports every
 * fatal error to the player's `onError`. It does not report the errors from which hls.js recovers itself.
 *
 * **Missing segments.** When a segment of a live stream is missing on the server, the source requests it
 * again and does not skip it (`retriesMissing`). The player waits for it, as when a stream stalls, and
 * continues from its position when the segment is there. When no tries are left, the source stops, and the
 * player tries again.
 *
 * **Stats.** `stats` gives the handle of the player the bandwidth estimate of hls.js, the current rendition
 * and the length of the buffer.
 */
export function hlsSource(
    url: string,
    { config, native = true, recoveries = 3, skipMissing = false, load = loadHls }: HlsSourceOptions = {},
): VideoSource {
    // The engine playing each element this source is attached to, with what it has loaded, for its stats; `native` where the browser plays it.
    const engines = new WeakMap<HTMLVideoElement, { hls: Hls; loaded: HlsLoaded } | 'native'>()
    return {
        id: url,
        canPlay: (video) => (native && playsHlsNatively(video)) || hasMediaSource(),
        stats: (video) => {
            const engine = engines.get(video)
            if (engine === undefined) return null
            return engine === 'native' ? { engine: 'native' } : hlsStats(engine.hls, engine.loaded)
        },
        attach: (video, report, { startAt } = {}) => {
            if (native && playsHlsNatively(video)) {
                video.src = url
                engines.set(video, 'native')
                return () => {
                    if (engines.get(video) === 'native') engines.delete(video)
                    video.removeAttribute('src')
                    video.load()
                }
            }
            let gone = false
            let engine: Hls | null = null
            void load().then(
                ({ default: Engine }) => {
                    if (gone) return
                    // Set once a missing live fragment's fetches are spent, so the error hls.js then skips it on is a give-up instead.
                    let spent = false
                    const given = skipMissing
                        ? config
                        : waitingConfig(
                              config,
                              Engine.DefaultConfig,
                              () => engine?.latestLevelDetails?.live === true,
                              () => {
                                  spent = true
                              },
                          )
                    const hls = new Engine(
                        startAt === undefined || given?.startPosition !== undefined ? given : { ...given, startPosition: startAt },
                    )
                    engine = hls
                    const loaded: HlsLoaded = { bytes: 0, duration: 0 }
                    engines.set(video, { hls, loaded })
                    const tries = { network: 0, media: 0 }
                    hls.on(Engine.Events.FRAG_LOADED, (_event: string, data: FragLoadedData) => {
                        loaded.bytes += data.frag.stats.loaded
                        loaded.duration += data.frag.duration
                    })
                    hls.on(Engine.Events.FRAG_BUFFERED, () => {
                        tries.network = 0
                        tries.media = 0
                    })
                    hls.on(Engine.Events.ERROR, (_event: string, data: ErrorData) => {
                        if (spent && !data.fatal) {
                            // hls.js has marked the missing fragment a gap to skip; stop before it loads past it.
                            spent = false
                            hls.stopLoad()
                            report({ kind: 'network', message: data.error?.message ?? data.details, fatal: true })
                            return
                        }
                        if (!data.fatal) return
                        const kind = kindOf(data.type)
                        const message = data.error?.message ?? data.details
                        const recovery = hlsRecovery(data, tries, recoveries)
                        report({ kind, message, fatal: recovery === 'give-up' })
                        if (recovery === 'reload' || recovery === 'load') {
                            tries.network += 1
                            if (recovery === 'reload') hls.loadSource(url)
                            else hls.startLoad()
                        } else if (recovery === 'recover') {
                            tries.media += 1
                            if (tries.media > 1) hls.swapAudioCodec()
                            hls.recoverMediaError()
                        }
                    })
                    hls.loadSource(url)
                    hls.attachMedia(video)
                },
                (error: unknown) => {
                    if (gone) return
                    report({ kind: 'other', message: error instanceof Error ? error.message : 'hls.js could not be loaded', fatal: true })
                },
            )
            return () => {
                gone = true
                const held = engines.get(video)
                if (held !== undefined && held !== 'native' && held.hls === engine) engines.delete(video)
                engine?.destroy()
                engine = null
            }
        },
    }
}
