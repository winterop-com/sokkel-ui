import { NotFound } from '@winterop-com/sokkel-ui/NotFound'
import { AccountMenu } from '@winterop-com/sokkel-ui/AccountMenu'
import { Banner } from '@winterop-com/sokkel-ui/Banner'
import type { PaletteGroup } from '@winterop-com/sokkel-ui/CommandPalette'
import { useStored } from '@winterop-com/sokkel-ui/hooks/use-stored'
import { DEFAULT_APPEARANCE } from '@winterop-com/sokkel-ui/lib/appearance'
import { placeCommands } from '@winterop-com/sokkel-ui/lib/commands'
import type { SearchGroup, SearchSource } from '@winterop-com/sokkel-ui/lib/search'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { DropdownMenuItem } from '@winterop-com/sokkel-ui/primitives/dropdown-menu'
import { Toaster } from '@winterop-com/sokkel-ui/primitives/toast'
import { Switch } from '@winterop-com/sokkel-ui/primitives/switch'
import { TooltipProvider } from '@winterop-com/sokkel-ui/primitives/tooltip'
import { Rail, type RailGroup } from '@winterop-com/sokkel-ui/Rail'
import { ServerMenu } from '@winterop-com/sokkel-ui/ServerMenu'
import { SettingsDialog, type SettingsGroup } from '@winterop-com/sokkel-ui/SettingsDialog'
import { Shell } from '@winterop-com/sokkel-ui/Shell'
import type { ShortcutGroup } from '@winterop-com/sokkel-ui/ShortcutsDialog'
import { StatusLine } from '@winterop-com/sokkel-ui/StatusLine'
import { StatusProvider } from '@winterop-com/sokkel-ui/StatusProvider'
import { useThemeSettings } from '@winterop-com/sokkel-ui/ThemePicker'
import { TopBar, type Crumb } from '@winterop-com/sokkel-ui/TopBar'
import {
    Braces,
    ClipboardList,
    FileText,
    HeartPulse,
    Inbox,
    LayoutDashboard,
    MapPin,
    Send,
    ServerCog,
    Settings,
    ServerCrash,
    Users,
} from 'lucide-react'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { toast } from '@winterop-com/sokkel-ui/primitives/toast'
import { useCollection } from 'tidevann-shared/backend'
import { useFrame } from 'tidevann-shared/frame'
import { TidevannMark } from 'tidevann-shared/mark'
import { navigate } from '@winterop-com/sokkel-ui/hooks/use-hash-route.shared'
import { useOverlayRoute } from '@winterop-com/sokkel-ui/hooks/use-overlay-route'

import { forwardAll, households, ME, onServerDownChange, probe, receipts, SERVER, serverDown, setServerDown } from './data/backend'
import { FORMS, KIND } from './data/forms'
import { FormFill } from './pages/FormFill'
import { FormLayout } from './pages/FormLayout'
import { Forms } from './pages/Forms'
import { Health } from './pages/Health'
import { Household } from './pages/Household'
import { Households } from './pages/Households'
import { Overview, type ServerHealth } from './pages/Overview'
import { Places } from './pages/Places'
import { Playground } from './pages/Playground'
import { ReceiptPage } from './pages/Receipt'
import { Responses } from './pages/Responses'
import { Server } from './pages/Server'
import { FootContext, RECEIPT_STATUSES, type Foot } from './ui'
import { CARRIED } from './themes'

/** The themes `app.css` loads, the base theme first. */
/** The place each first part of the route opens. */
const PLACES_BY_ROUTE: Record<string, string> = {
    '': 'overview',
    forms: 'forms',
    responses: 'responses',
    people: 'people',
    places: 'places',
    playground: 'playground',
    server: 'server',
    health: 'health',
}

const TITLES: Record<string, string> = {
    overview: 'Overview',
    forms: 'Forms',
    responses: 'Responses',
    people: 'Households',
    places: 'Places',
    playground: 'Playground',
    server: 'Server',
    health: 'Metadata health',
}

function railGroups(place: string, waiting: number): RailGroup[] {
    const entry = (
        id: string,
        label: string,
        description: string,
        icon: RailGroup['entries'][number]['icon'],
        href: string,
        extra = {},
    ) => ({
        id,
        label,
        description,
        icon,
        href,
        active: place === id,
        ...extra,
    })
    return [
        {
            id: 'records',
            entries: [
                entry('overview', 'Overview', 'What waits for review', LayoutDashboard, '#/'),
                entry('forms', 'Forms', 'Start a record', ClipboardList, '#/forms'),
                entry('responses', 'Responses', 'What was filed', Inbox, '#/responses', waiting > 0 ? { count: waiting } : {}),
                entry('people', 'Households', 'Who the survey follows', Users, '#/people', { keywords: ['people', 'register'] }),
                entry('places', 'Places', 'Regions and sites', MapPin, '#/places', {
                    keywords: ['map', 'hierarchy'],
                }),
            ],
        },
        {
            id: 'server',
            title: 'Server',
            entries: [
                entry('playground', 'Playground', 'Try the API', Braces, '#/playground'),
                entry('server', 'Server', 'What the server offers', ServerCog, '#/server'),
                entry('health', 'Metadata health', 'Names, codes and translations', HeartPulse, '#/health'),
            ],
        },
        {
            id: 'system',
            entries: [
                {
                    id: 'settings',
                    label: 'Settings',
                    description: 'Look, forms, demo server',
                    icon: Settings,
                    href: '#/settings',
                    keywords: ['preferences', 'theme'],
                },
            ],
        },
    ]
}

const SHORTCUTS: ShortcutGroup[] = [
    {
        title: 'Forms',
        shortcuts: [
            { id: 'form-next', action: 'Move to the next field', keys: ['Tab'] },
            {
                id: 'form-cell',
                action: 'Save a count and move down',
                keys: ['Enter'],
            },
        ],
    },
]

/** Whether the server answers, asked when the app opens, when the outage is turned on or off, and on Check again. */
function useServerState(): { state: ServerHealth; check: () => void } {
    const [state, setState] = useState<ServerHealth>('checking')
    const check = useCallback(() => {
        setState('checking')
        probe().then(
            () => setState('up'),
            () => setState('down'),
        )
    }, [])
    useEffect(() => {
        check()
        return onServerDownChange(check)
    }, [check])
    return { state, check }
}

/** The Records example: forms filled in sections, responses and receipts, households and their visits, places on a map, the API and the metadata's health. */
export function App() {
    const frame = useFrame(CARRIED)
    // Settings open as a dialog over the page they were opened from.
    const settingsRoute = useOverlayRoute(frame.route, 'settings')
    const route = settingsRoute.route
    const place = PLACES_BY_ROUTE[route[0] ?? ''] ?? 'overview'
    const missing = PLACES_BY_ROUTE[route[0] ?? ''] === undefined
    const { rows: all } = useCollection(receipts)
    const { rows: homes } = useCollection(households)
    const waiting = all?.filter((receipt) => receipt.state === 'received').length ?? 0
    const groups = railGroups(place, waiting)
    const server = useServerState()
    const [foot, setFoot] = useState<Foot>({})
    const [section, setSection] = useState('appearance')
    const [settingsQuery, setSettingsQuery] = useState('')
    const [keepPlace, setKeepPlace] = useStored('keep-place', true)
    const { settings, setSettings } = frame.appearance
    const down = server.state === 'down'

    const openSettings = (at = 'appearance') => {
        setSection(at)
        if (!settingsRoute.open) navigate('/settings')
    }

    const sendOn = () => {
        forwardAll().then(
            ({ taken, refused }) =>
                taken + refused === 0
                    ? toast.add({ title: 'Nothing waits to be sent on' })
                    : toast.add({
                          type: 'success',
                          title: `${String(taken + refused)} sent on to the register`,
                          description: refused === 0 ? 'The register took them all.' : `${String(refused)} refused; each receipt says why.`,
                      }),
            (failure: unknown) =>
                toast.add({
                    type: 'error',
                    title: 'Nothing was sent on',
                    description: failure instanceof Error ? failure.message : String(failure),
                }),
        )
    }

    const palette: PaletteGroup[] = [
        ...placeCommands(groups, (href) => navigate(href.slice(1)), { title: 'Pages' }),
        {
            title: 'Forms',
            commands: FORMS.map((form) => ({
                id: `form-${form.id}`,
                label: form.title,
                icon: ClipboardList,
                code: form.id,
                keywords: [KIND[form.kind].label],
                onSelect: () => navigate(`/forms/${form.id}`),
            })),
        },
        {
            title: 'Actions',
            verb: 'Run',
            commands: [
                {
                    id: 'send-on',
                    label: 'Send on every received response',
                    icon: Send,
                    keywords: ['forward'],
                    onSelect: sendOn,
                },
                {
                    id: 'check-server',
                    label: 'Check the server again',
                    icon: ServerCrash,
                    onSelect: server.check,
                },
            ],
        },
        ...frame.palette,
    ]

    const search: SearchSource = useCallback(
        (query: string) => {
            const asked = query.trim().toLowerCase()
            const found: SearchGroup[] = [
                {
                    kind: 'responses',
                    title: 'Responses',
                    results: (all ?? [])
                        .filter((receipt) => receipt.receipt.startsWith(asked))
                        .slice(0, 8)
                        .map((receipt) => ({
                            id: receipt.receipt,
                            title: FORMS.find((form) => form.id === receipt.formId)?.title ?? receipt.formId,
                            meta: receipt.receipt.slice(0, 12),
                            detail: receipt.state,
                            icon: FileText,
                        })),
                },
                {
                    kind: 'households',
                    title: 'Households',
                    results: (homes ?? [])
                        .filter((home) => home.identifier.toLowerCase().includes(asked))
                        .slice(0, 8)
                        .map((home) => ({
                            id: home.id,
                            title: home.identifier,
                            detail: `${String(home.size)} people`,
                            icon: Users,
                        })),
                },
            ]
            return found
        },
        [all, homes],
    )

    const settingsGroups: SettingsGroup[] = [
        {
            id: 'app',
            sections: [
                {
                    id: 'appearance',
                    label: 'Appearance',
                    settings: [
                        ...useThemeSettings({
                            value: settings,
                            onValueChange: setSettings,
                            themes: frame.themes,
                            system: true,
                            themeList: true,
                        }),
                    ],
                },
                {
                    id: 'forms',
                    label: 'Forms',
                    settings: [
                        {
                            id: 'keep-place',
                            title: 'Keep the place chosen',
                            description: 'The next form opens reporting from the place the last one was filed for.',
                            control: <Switch aria-label="Keep the place chosen" checked={keepPlace} onCheckedChange={setKeepPlace} />,
                        },
                    ],
                },
                {
                    id: 'demo',
                    label: 'Demo server',
                    reset: false,
                    settings: [
                        {
                            id: 'answers',
                            title: 'The server answers',
                            description:
                                'Turn it off to see the app with a server that does not answer: the banner and the top bar say so, pages keep what they read before, and nothing can be filed, sent on, changed or asked of the API.',
                            keywords: ['offline', 'outage'],
                            control: (
                                <Switch
                                    aria-label="The server answers"
                                    checked={!serverDown()}
                                    onCheckedChange={(on) => setServerDown(!on)}
                                />
                            ),
                        },
                        {
                            id: 'reset',
                            title: 'Reset the demo data',
                            description: 'Puts back the responses and households the demo starts with.',
                            control: (
                                <Button variant="outline" size="sm" onClick={frame.askReset}>
                                    Reset
                                </Button>
                            ),
                        },
                    ],
                },
            ],
        },
    ]

    const trail: Crumb[] = [{ label: 'juniper', href: '#/', code: true }, { label: missing ? 'Not found' : (TITLES[place] ?? '') }]

    let page: ReactNode
    const [first, second, third, fourth] = route
    if (first === 'forms' && second !== undefined && third === 'layout') page = <FormLayout formId={second} />
    else if (first === 'forms' && second !== undefined)
        page = (
            <FormFill
                key={`${second}-${fourth ?? ''}`}
                formId={second}
                householdId={third === 'for' ? fourth : undefined}
                keepPlace={keepPlace}
            />
        )
    else if (first === 'forms') page = <Forms />
    else if (first === 'responses' && second !== undefined && second !== 'in') page = <ReceiptPage code={second} />
    else if (first === 'responses') page = <Responses state={second === 'in' ? third : undefined} />
    else if (first === 'people' && second !== undefined) page = <Household id={second} />
    else if (first === 'people') page = <Households />
    else if (first === 'places')
        page = <Places selected={second === undefined ? undefined : decodeURIComponent(route.slice(1).join('/'))} />
    else if (first === 'playground') page = <Playground />
    else if (first === 'server') page = <Server />
    else if (first === 'health') page = <Health />
    else if (missing) page = <NotFound />
    else page = <Overview serverState={server.state} />
    // A form being filled or laid out, a response, a household and the playground report on themselves; the lists draw no foot.
    const footed =
        (first === 'forms' && second !== undefined) ||
        (first === 'responses' && second !== undefined && second !== 'in') ||
        (first === 'people' && second !== undefined) ||
        first === 'playground'
    // A new page mounts afresh; choosing a place on the map or a state to list keeps the page.
    const contentKey =
        first === 'places' || (first === 'responses' && (second === undefined || second === 'in')) ? first : route.slice(0, 2).join('/')

    return (
        <TooltipProvider>
            <StatusProvider statuses={RECEIPT_STATUSES}>
                <FootContext.Provider value={setFoot}>
                    <Shell
                        palette={palette}
                        paletteSearch={{
                            search,
                            minQuery: 2,
                            onOpen: (result, group) =>
                                navigate(group.kind === 'responses' ? `/responses/${result.id}` : `/people/${result.id}`),
                        }}
                        paletteFoot={{ mark: <TidevannMark />, name: 'Records' }}
                        paletteWords={{
                            placeholder: 'Go to a page, open a form, find a response',
                        }}
                        shortcuts={SHORTCUTS}
                        desktop={frame.desktop}
                        route={route.join('/')}
                        contentKey={contentKey}
                        banner={
                            down ? (
                                <Banner
                                    tone="critical"
                                    actions={
                                        <Button size="sm" variant="outline" onClick={server.check}>
                                            Check again
                                        </Button>
                                    }
                                >
                                    The server is not answering. What is shown was read before it stopped; nothing can be filed or sent on.
                                </Banner>
                            ) : undefined
                        }
                        rail={
                            <Rail
                                mark={<TidevannMark />}
                                markHref="#/"
                                name="Records"
                                groups={groups}
                                foot={
                                    <AccountMenu
                                        name={ME}
                                        where={SERVER.address}
                                        local
                                        onSettings={() => openSettings()}
                                        onAppearance={() => openSettings('appearance')}
                                    />
                                }
                            />
                        }
                        top={
                            <TopBar
                                trail={trail}
                                actions={
                                    <ServerMenu
                                        name={SERVER.name}
                                        version={server.state === 'up' ? SERVER.version : undefined}
                                        state={server.state}
                                        facts={[
                                            SERVER.address,
                                            'Serves forms, places, households and responses',
                                            'Keeps every response it receives',
                                        ]}
                                        onCheck={server.check}
                                    >
                                        <DropdownMenuItem onClick={() => navigate('/server')}>
                                            <ServerCog aria-hidden />
                                            What this server offers
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => openSettings('demo')}>
                                            <Settings aria-hidden />
                                            Demo server settings
                                        </DropdownMenuItem>
                                    </ServerMenu>
                                }
                            />
                        }
                        foot={footed ? <StatusLine note={foot.note}>{foot.items}</StatusLine> : undefined}
                    >
                        {page}
                    </Shell>
                    <SettingsDialog
                        open={settingsRoute.open}
                        onOpenChange={(open) => {
                            if (!open) settingsRoute.close()
                        }}
                        groups={settingsGroups}
                        active={section}
                        onActiveChange={setSection}
                        search={settingsQuery}
                        onSearchChange={setSettingsQuery}
                        onReset={(at) => {
                            if (at === 'appearance') setSettings({ ...DEFAULT_APPEARANCE })
                            if (at === 'forms') setKeepPlace(true)
                        }}
                    />
                    <Toaster />
                </FootContext.Provider>
            </StatusProvider>
            {frame.dialogs}
        </TooltipProvider>
    )
}
