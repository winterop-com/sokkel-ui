/** The design system's parts from docs/components.md's Frame and navigation. */
import type { Part } from '../parts'

/** Tidevann's mark, a drop over a wave in the current text color, as the stories draw it. */
const MARK = `
function Mark(props) {
    return h('svg', { viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': true, className: (props && props.className) || 'size-4' },
        h('path', { d: 'M12 4c-1 1.8-3 3.5-3 5a3 3 0 0 0 6 0c0-1.5-2-3.2-3-5Z' }),
        h('path', { d: 'M5 13c2-2 4 2 7 0s5-2 7 0v1a7 7 0 0 1-14 0Z' }))
}`

export const parts: Part[] = [
    {
        name: 'Shell',
        module: 'Shell',
        group: 'Frame',
        height: 680,
        shows: "Tidevann's whole frame: the rail of its places with Runs chosen and the account at its foot, the top bar with the trail and the palette's button, the Runs page with its count, New, a search and filters over a table of runs, and the status line along the foot.",
        helpers: { module: 'lib/commands', names: ['placeCommands'] },
        icons: ['LayoutDashboard', 'Play', 'ListChecks', 'CalendarClock', 'FolderGit2', 'Boxes', 'Users', 'Activity', 'Settings', 'Plus'],
        preview:
            MARK +
            `
var I = S.Icons;
var groups = [
    { id: 'work', entries: [
        { id: 'overview', label: 'Overview', icon: I.LayoutDashboard, href: '#' },
        { id: 'runs', label: 'Runs', icon: I.Play, href: '#', active: true },
        { id: 'jobs', label: 'Jobs', icon: I.ListChecks, href: '#' },
        { id: 'schedules', label: 'Schedules', icon: I.CalendarClock, href: '#' },
    ] },
    { id: 'workspace', title: 'Workspace', entries: [
        { id: 'projects', label: 'Projects', icon: I.FolderGit2, href: '#', entries: [
            { id: 'harbor', label: 'harbor', href: '#' },
            { id: 'juniper', label: 'juniper', href: '#' },
            { id: 'larkspur', label: 'larkspur', href: '#' },
        ] },
        { id: 'services', label: 'Services', icon: I.Boxes, href: '#' },
        { id: 'people', label: 'People', icon: I.Users, href: '#' },
    ] },
    { id: 'system', title: 'System', entries: [
        { id: 'activity', label: 'Activity', icon: I.Activity, href: '#' },
        { id: 'settings', label: 'Settings', icon: I.Settings, href: '#' },
    ] },
];
var runs = [
    { id: 'r1', job: 'import-orders', state: 'running', by: 'schedule', started: '14:02', duration: '1m 12s' },
    { id: 'r2', job: 'nightly-export', state: 'failed', by: 'schedule', started: '02:00', duration: '4.2s' },
    { id: 'r3', job: 'rebuild-index', state: 'succeeded', by: 'ada', started: '01:40', duration: '6m 03s' },
    { id: 'r4', job: 'send-digest', state: 'succeeded', by: 'schedule', started: '01:00', duration: '12.8s' },
    { id: 'r5', job: 'sync-inventory', state: 'queued', by: 'grace', started: '-', duration: '-' },
    { id: 'r6', job: 'sync-inventory', state: 'cancelled', by: 'linus', started: 'yesterday', duration: '38s' },
    { id: 'r7', job: 'import-orders', state: 'succeeded', by: 'schedule', started: 'yesterday', duration: '1m 04s' },
    { id: 'r8', job: 'nightly-export', state: 'succeeded', by: 'schedule', started: 'yesterday', duration: '3.9s' },
];
var columns = [
    { id: 'job', header: 'Job', width: 'minmax(10rem,1fr)', cell: function (r) { return h('span', { className: 'font-mono' }, r.job) } },
    { id: 'state', header: 'State', width: '7.5rem', cell: function (r) { return h(S.StatusChip, { status: r.state }) } },
    { id: 'by', header: 'Started by', width: '7rem', cell: function (r) { return h('span', { className: 'text-muted-foreground' }, r.by) } },
    { id: 'started', header: 'Started', width: '6.5rem', cell: function (r) { return h('span', { className: 'tabular-nums' }, r.started) } },
    { id: 'duration', header: 'Duration', width: '6rem', align: 'end', cell: function (r) { return h('span', { className: 'tabular-nums' }, r.duration) } },
];
var stateOptions = ['succeeded', 'failed', 'running', 'queued', 'cancelled', 'skipped'].map(function (s) { return { value: s, row: h(S.StatusChip, { status: s }) } });
var jobOptions = ['nightly-export', 'sync-inventory', 'rebuild-index', 'send-digest', 'import-orders'].map(function (j) { return { value: j } });
function App() {
    var c = React.useState(false), collapsed = c[0], setCollapsed = c[1];
    var q = React.useState(''), query = q[0], setQuery = q[1];
    var rows = runs.filter(function (r) { return r.job.indexOf(query.trim()) !== -1 });
    return h(S.TooltipProvider, null, h(S.Shell, {
        palette: S.placeCommands(groups, function () {}),
        rail: h(S.Rail, {
            mark: h(Mark), name: 'Tidevann', groups: groups, collapsed: collapsed, onCollapsedChange: setCollapsed,
            foot: h(S.AccountMenu, { name: 'ada', where: 'tidevann.example.org', collapsed: collapsed, onSettings: function () {}, onSignOut: function () {} }),
        }),
        top: h(S.TopBar, { trail: [{ label: 'harbor', href: '#' }, { label: 'Runs' }] }),
        foot: h(S.StatusLine, { note: 'import-orders is running', tone: 'live', live: true },
            h(S.StatusItem, { label: 'runs today' }, '248'),
            h(S.StatusItem, null, '1.4.0')),
    }, h(S.Page, null,
        h(S.PageHeader, { title: 'Runs', count: '248 today', actions: h(S.Button, { size: 'sm' }, h(I.Plus, { 'aria-hidden': true }), 'New') }),
        h(S.DataTable, {
            search: h(S.SearchField, { value: query, onValueChange: setQuery, placeholder: 'Search' }),
            toolbar: h(React.Fragment, null,
                h(S.FilterChip, { facet: 'State', options: stateOptions, multiple: true }),
                h(S.FilterChip, { facet: 'Job', options: jobOptions, multiple: true })),
            columns: columns, rows: rows, rowKey: function (r) { return r.id }, rowLabel: function (r) { return r.job },
            total: 248, minWidth: '36rem',
        }))))
}
// The shell fills the window; the card is its window, so it takes the card's whole face.
render(h('div', { className: '-m-4' }, h(App)))`,
    },
    {
        name: 'Rail',
        module: 'Rail',
        group: 'Navigation',
        height: 616,
        shows: "Tidevann's navigation four ways: expanded with titled groups, Runs chosen with its count, a dot on Jobs and the account at its foot; collapsed to its icons; as the labeled strip a team chat keeps on its far left; and as a chat app's own list, its titles in sentence case, its projects folders that open, the conversation shown on its wash alone, and a menu on each conversation behind a more button that shows on pointing, or a right-click.",
        icons: [
            'Play',
            'CalendarClock',
            'Workflow',
            'Server',
            'Webhook',
            'BookOpen',
            'House',
            'MessagesSquare',
            'Bell',
            'Files',
            'Ellipsis',
            'Plus',
            'SquarePen',
            'Search',
            'Folder',
            'FolderOpen',
            'Pin',
            'PencilLine',
            'Trash2',
        ],
        preview:
            MARK +
            `
var I = S.Icons;
var nav = [
    { id: 'operate', title: 'Operate', entries: [
        { id: 'runs', label: 'Runs', icon: I.Play, href: '#', active: true, count: 3 },
        { id: 'schedules', label: 'Schedules', icon: I.CalendarClock, href: '#' },
    ] },
    { id: 'build', title: 'Build', entries: [
        { id: 'jobs', label: 'Jobs', icon: I.Workflow, href: '#', unread: true },
        { id: 'services', label: 'Services', icon: I.Server, href: '#', count: 12 },
        { id: 'webhooks', label: 'Webhooks', icon: I.Webhook, href: '#' },
    ] },
    { id: 'learn', title: 'Learn', entries: [{ id: 'docs', label: 'Docs', icon: I.BookOpen, href: '#' }] },
];
var strip = [{ id: 'places', entries: [
    { id: 'home', label: 'Home', icon: I.House, href: '#', active: true },
    { id: 'dms', label: 'DMs', icon: I.MessagesSquare, href: '#', count: 3 },
    { id: 'activity', label: 'Activity', icon: I.Bell, href: '#', count: 128 },
    { id: 'files', label: 'Files', icon: I.Files, href: '#', unread: true },
    { id: 'more', label: 'More', icon: I.Ellipsis, href: '#' },
] }];
var talk = function (id, label, active) { return { id: id, label: label, href: '#', active: active } };
var talks = [
    { id: 'places', entries: [
        { id: 'new', label: 'New conversation', icon: I.SquarePen, href: '#' },
        { id: 'search', label: 'Search', icon: I.Search, href: '#' },
    ] },
    { id: 'pinned', title: 'Pinned', titleStyle: 'sentence', entries: [talk('export-failures', 'Why nightly-export failed')] },
    { id: 'projects', title: 'Projects', titleStyle: 'sentence', entries: [
        { id: 'harbor', label: 'harbor', icon: I.Folder, openIcon: I.FolderOpen, entries: [
            talk('harbor-sync', 'sync-inventory retries', true),
            talk('harbor-index', 'rebuild-index timings'),
        ] },
        { id: 'juniper', label: 'juniper', icon: I.Folder, openIcon: I.FolderOpen, entries: [talk('juniper-digest', 'send-digest wording')] },
    ] },
    { id: 'recent', title: 'Recent', titleStyle: 'sentence', entries: [
        talk('scheduler-drift', 'Scheduler clock drift'),
    ] },
];
function talkMenu(entry) {
    if (entry.icon) return undefined;
    return [
        { id: 'pin', label: 'Pin', icon: h(I.Pin), onSelect: function () {} },
        { id: 'rename', label: 'Rename', icon: h(I.PencilLine), onSelect: function () {} },
        { id: 'gap', separator: true },
        { id: 'delete', label: 'Delete', icon: h(I.Trash2), destructive: true, onSelect: function () {} },
    ]
}
function Navigation(props) {
    var c = React.useState(props.collapsed), collapsed = c[0], setCollapsed = c[1];
    return h(S.Rail, {
        mark: h(Mark), name: 'Tidevann', markHref: '#', groups: nav, collapsed: collapsed, onCollapsedChange: setCollapsed,
        foot: h(S.AccountMenu, { name: 'ada', where: 'tidevann.example.org', collapsed: collapsed, onSettings: function () {} }),
    })
}
render(h(S.TooltipProvider, null, h('div', { className: 'flex h-[584px] gap-10' },
    h(Navigation, { collapsed: false }),
    h(Navigation, { collapsed: true }),
    h(S.Rail, { variant: 'strip', mark: h(Mark, { className: 'size-5' }), name: 'Tidevann', groups: strip, foot: h(React.Fragment, null,
        h(S.IconButton, { label: 'Create', variant: 'secondary', size: 'lg' }, h(I.Plus, { 'aria-hidden': true })),
        h(S.AccountMenu, { name: 'ada', where: 'tidevann.example.org', onSettings: function () {}, onSignOut: function () {} })) }),
    h(S.Rail, { mark: h(Mark), name: 'Tidevann', markHref: '#', groups: talks, activeStyle: 'wash', actions: talkMenu, onCollapsedChange: function () {},
        foot: h(S.AccountMenu, { name: 'ada', where: 'tidevann.example.org', onSettings: function () {} }) }))))`,
    },
    {
        name: 'TopBar',
        module: 'TopBar',
        group: 'Frame',
        height: 304,
        shows: "The shell's top bar four ways: the trail ending at the current run with the palette's button; the trail of the screens above alone; play controls in its center; and a search field at its start with an action at its end.",
        icons: ['Play', 'Pause', 'StepForward'],
        preview: `
var I = S.Icons;
function PlayControls() {
    var p = React.useState(false), playing = p[0], setPlaying = p[1];
    return h(S.Row, { gap: 'xs' },
        h(S.IconButton, { label: 'Play', pressed: playing, side: 'bottom', onClick: function () { setPlaying(true) } }, h(I.Play)),
        h(S.IconButton, { label: 'Pause', side: 'bottom', onClick: function () { setPlaying(false) } }, h(I.Pause)),
        h(S.IconButton, { label: 'Step', side: 'bottom' }, h(I.StepForward)))
}
function Search() {
    var q = React.useState(''), query = q[0], setQuery = q[1];
    return h(S.SearchField, { value: query, onValueChange: setQuery, placeholder: 'Search' })
}
// Each bar as a specimen on a surface, as the top bar story's Specimen shows one outside the shell.
render(h(S.TooltipProvider, null, h(S.Stack, { gap: 'md' },
    h(S.Surface, { pad: true }, h(S.TopBar, { onSearch: function () {}, trail: [{ label: 'harbor', href: '#' }, { label: 'Runs', href: '#' }, { label: 'Run 1842' }] })),
    h(S.Surface, { pad: true }, h(S.TopBar, { onSearch: function () {}, trailEnds: 'ancestor', trail: [{ label: 'harbor', href: '#' }, { label: 'Runs', href: '#' }] })),
    h(S.Surface, { pad: true }, h(S.TopBar, { onSearch: function () {}, trail: [{ label: 'harbor', href: '#' }, { label: 'Pier scene' }], center: h(PlayControls) })),
    h(S.Surface, { pad: true }, h(S.TopBar, {
        onSearch: function () {},
        search: h(Search),
        trail: [{ label: 'harbor', href: '#' }, { label: 'Runs', href: '#' }, { label: 'run_01JCF8Q2', code: true }],
        actions: h(S.IconButton, { label: 'Run now' }, h(I.Play, { 'aria-hidden': true })),
    })))))`,
    },
    {
        name: 'StatusLine',
        module: 'StatusLine',
        group: 'Frame',
        height: 376,
        shows: 'The foot strip in each tone: live with a running run, plain with a trace, a warning, an error with its retry, and items alone.',
        preview: `
render(h(S.Stack, { gap: 'xl' },
    h(S.StatusLine, { note: 'import-orders is running', tone: 'live', live: true },
        h(S.StatusItem, { label: 'run', code: true }, 'run_01JCF8Q2'),
        h(S.StatusItem, null, 'step 3 of 5')),
    h(S.StatusLine, { note: '248 runs, 12 failed' },
        h(S.StatusItem, { label: 'trace', code: true }, '4bf92f35')),
    h(S.StatusLine, { note: 'The event stream dropped; reconnecting', tone: 'warn' }),
    h(S.StatusLine, { note: 'The server stopped answering at 14:02', tone: 'error' },
        h(S.StatusItem, null, 'retry in 8s')),
    h(S.StatusLine, null,
        h(S.StatusItem, { label: 'branch', code: true }, 'main'),
        h(S.StatusItem, null, '1.4.0'))))`,
    },
    {
        name: 'StatusServer',
        module: 'StatusServer',
        group: 'Frame',
        height: 304,
        shows: "The server at the status line's end in each state: a dot alone while it answers, pulsing while it is asked, its words beside its name when it does not answer, and a state of the app's own.",
        preview: `
render(h(S.Stack, { gap: 'xl' },
    h(S.StatusLine, { note: '248 runs, 12 failed' },
        h(S.StatusServer, { name: 'api.example.org', state: 'up', code: true })),
    h(S.StatusLine, { note: 'Asking the server' },
        h(S.StatusServer, { name: 'api.example.org', state: 'checking', code: true })),
    h(S.StatusLine, { note: 'The server stopped answering at 14:02', tone: 'error' },
        h(S.StatusItem, null, 'retry in 8s'),
        h(S.StatusServer, { name: 'api.example.org', state: 'down', code: true })),
    h(S.StatusLine, { note: 'Exports run slowly' },
        h(S.StatusServer, { name: 'worker', state: 'degraded', states: { degraded: { label: 'Degraded', color: 'warning' } } }))))`,
    },
    {
        name: 'CommandPalette',
        module: 'CommandPalette',
        group: 'Navigation',
        height: 720,
        shows: "The palette open over the page: places to go to with their keys, things to create (one dimmed with why), recent records with their hints and code, the app's own commands, and the foot with Tidevann's mark and the keys it answers.",
        icons: ['Play', 'ListChecks', 'CalendarClock', 'FolderGit2', 'Users', 'Plus', 'FileText', 'Moon', 'Settings'],
        preview:
            MARK +
            `
var I = S.Icons;
function none() {}
var groups = [
    { title: 'Go to', commands: [
        { id: 'runs', label: 'Runs', icon: I.Play, keys: ['G', 'R'], onSelect: none },
        { id: 'jobs', label: 'Jobs', icon: I.ListChecks, keys: ['G', 'J'], onSelect: none },
        { id: 'schedules', label: 'Schedules', icon: I.CalendarClock, onSelect: none },
        { id: 'projects', label: 'Projects', icon: I.FolderGit2, onSelect: none },
        { id: 'people', label: 'People', icon: I.Users, onSelect: none },
    ] },
    { title: 'Create', commands: [
        { id: 'new-job', label: 'New job', icon: I.Plus, keys: ['C'], onSelect: none },
        { id: 'new-schedule', label: 'New schedule', icon: I.Plus, onSelect: none },
        { id: 'new-project', label: 'New project', icon: I.Plus, disabled: 'Only an owner can make one', onSelect: none },
    ] },
    { title: 'Recent', commands: [
        { id: 'r-export', label: 'nightly-export', icon: I.FileText, hint: 'job, failed 02:00', onSelect: none },
        { id: 'r-import', label: 'import-orders', icon: I.FileText, hint: 'job, running', onSelect: none },
        { id: 'r-run', label: 'Last sync-inventory run', icon: I.FileText, code: '01a1a5c6', onSelect: none },
    ] },
    { title: 'App', commands: [
        { id: 'theme', label: 'Switch to light', icon: I.Moon, keywords: ['theme', 'dark', 'scheme'], onSelect: none },
        { id: 'settings', label: 'Settings', icon: I.Settings, keys: ['\\u2318', ','], onSelect: none },
    ] },
];
function Palette() {
    var o = React.useState(true), open = o[0], setOpen = o[1];
    return h(S.Stack, { align: 'center' },
        h(S.Button, { variant: 'outline', size: 'sm', onClick: function () { setOpen(true) } }, 'Open the palette ', h(S.Kbd, null, '\\u2318K')),
        h(S.CommandPalette, { open: open, onOpenChange: setOpen, groups: groups, foot: { mark: h(Mark), name: 'Tidevann' } }))
}
render(h(Palette))`,
    },
    {
        name: 'AccountMenu',
        module: 'AccountMenu',
        group: 'Menus',
        height: 520,
        shows: "The account menu open upward from the foot of Tidevann's rail: ada at tidevann.example.org at its head, Settings, Appearance, Keyboard shortcuts with its key, the app's own Switch project, and Sign out.",
        icons: ['Play', 'CalendarClock', 'Workflow', 'FolderGit2'],
        preview:
            MARK +
            `
var I = S.Icons;
function none() {}
var places = [{ id: 'operate', entries: [
    { id: 'runs', label: 'Runs', icon: I.Play, href: '#', active: true },
    { id: 'schedules', label: 'Schedules', icon: I.CalendarClock, href: '#' },
    { id: 'jobs', label: 'Jobs', icon: I.Workflow, href: '#' },
] }];
render(h(S.TooltipProvider, null, h(S.Row, { gap: 'none', align: 'stretch', className: 'h-[488px]' },
    h(S.Rail, { mark: h(Mark), name: 'Tidevann', groups: places, foot: h(S.AccountMenu, {
        name: 'ada',
        where: 'tidevann.example.org',
        onSettings: none,
        onAppearance: none,
        onShortcuts: none,
        extra: [{ id: 'project', label: 'Switch project', icon: I.FolderGit2, onSelect: none }],
        onSignOut: none,
        defaultOpen: true,
    }) }))))`,
    },
    {
        name: 'ServerMenu',
        module: 'ServerMenu',
        group: 'Menus',
        height: 400,
        shows: "Tidevann's server at the end of the top bar, degraded, its menu open: the state in words, the server's facts, each check behind the state (api, worker, scheduler) with its detail, Check again and the app's own item.",
        icons: ['LayoutDashboard', 'Play', 'Workflow', 'ServerCog'],
        preview:
            MARK +
            `
var I = S.Icons;
var places = [{ id: 'work', entries: [
    { id: 'overview', label: 'Overview', icon: I.LayoutDashboard, href: '#', active: true },
    { id: 'runs', label: 'Runs', icon: I.Play, href: '#' },
    { id: 'jobs', label: 'Jobs', icon: I.Workflow, href: '#' },
    { id: 'services', label: 'Services', icon: I.ServerCog, href: '#' },
] }];
var states = {
    healthy: { label: 'Healthy', color: 'good' },
    degraded: { label: 'Degraded', color: 'warning' },
    unhealthy: { label: 'Unhealthy', color: 'critical' },
};
var checks = [
    { name: 'api', state: 'healthy', detail: '48 ms' },
    { name: 'worker', state: 'degraded', detail: '214 jobs queued' },
    { name: 'scheduler', state: 'healthy', detail: 'next run at 02:00' },
];
render(h('div', { className: '-m-4' }, h(S.TooltipProvider, null, h(S.Shell, {
    rail: h(S.Rail, { mark: h(Mark), name: 'Tidevann', groups: places }),
    top: h(S.TopBar, { onSearch: function () {}, actions: h(S.ServerMenu, {
        name: 'Tidevann',
        version: '3.1.0',
        state: 'degraded',
        states: states,
        checks: checks,
        facts: ['api.example.org', 'Runs 5 jobs in 3 projects', 'Keeps run logs for 30 days'],
        onCheck: function () {},
        defaultOpen: true,
    }, h(S.DropdownMenuItem, null, h(I.ServerCog, { 'aria-hidden': true }), 'What this server offers')) }),
}, h(S.Page, null, h(S.PageHeader, { title: 'Overview', description: 'What the server holds right now.' }))))))`,
    },
    {
        name: 'AppBar',
        module: 'AppBar',
        group: 'Frame',
        height: 200,
        shows: 'The bar along the top of a screen drawn without the shell: the mark, the trail to a job, the search, Run now and the scheme toggle, over the page it heads.',
        preview:
            MARK +
            `
function Bar() {
    var d = React.useState(true), dark = d[0], setDark = d[1];
    return h(S.TooltipProvider, null, h(S.Stack, { gap: 'none' },
        h(S.AppBar, {
            mark: h(Mark),
            trail: [{ label: 'Tidevann', href: '#' }, { label: 'harbor', href: '#' }, { label: 'nightly-export', code: true }],
            onSearch: function () {},
            actions: h(React.Fragment, null,
                h(S.Button, { size: 'sm', variant: 'outline' }, 'Run now'),
                h(S.SchemeToggle, { scheme: dark ? 'dark' : 'light', onSchemeChange: function (next) { setDark(next === 'dark') } })),
        }),
        h(S.Page, null, h(S.PageHeader, { title: 'Nightly export', description: "Writes the day's orders to the warehouse, every night at 02:00 UTC." }))))
}
render(h('div', { className: '-m-4' }, h(Bar)))`,
    },
    {
        name: 'Dock',
        module: 'Dock',
        group: 'Layout',
        height: 296,
        shows: "A dock along the bottom of the content holding a failed nightly-export run's log, with a level switch in its head bar and the fold control at its end.",
        preview: `
var log = [
    { at: '02:00:04.112', level: 'info', source: 'fetch', text: 'GET https://api.example.org/orders?since=24h' },
    { at: '02:00:05.020', level: 'info', source: 'fetch', text: 'read 2,184 rows in 0.9s' },
    { at: '02:00:06.301', level: 'warning', source: 'transform', text: 'currency missing on 12 rows; assumed EUR' },
    { at: '02:00:08.244', level: 'error', source: 'validate', text: 'amount must be a number (37 rows), first at row 112' },
    { at: '02:00:08.245', level: 'info', source: 'run', text: 'failed after 4.2s' },
];
function Docked() {
    var o = React.useState(true), open = o[0], setOpen = o[1];
    var l = React.useState('all'), level = l[0], setLevel = l[1];
    var lines = level === 'all' ? log : log.filter(function (line) { return line.level === level || (level === 'warning' && line.level === 'error') });
    return h(S.TooltipProvider, null, h(S.Stack, { gap: 'none', className: 'h-[264px]' },
        h(S.Fill),
        h(S.Dock, {
            title: 'Log, nightly-export',
            open: open,
            onOpenChange: setOpen,
            defaultSize: 200,
            bar: h(S.Segmented, { label: 'Level', size: 'sm', value: level, onValueChange: setLevel, options: [
                { value: 'all', label: 'All' }, { value: 'warning', label: 'Warnings' }, { value: 'error', label: 'Errors' },
            ] }),
        }, h(S.LogView, { lines: lines, framed: false }))))
}
render(h(Docked))`,
    },
    {
        name: 'DockLayout',
        module: 'DockLayout',
        group: 'Layout',
        height: 520,
        shows: "An editor's workspace: Hierarchy and Tweaks in the left pane, the pier scene's settings on the right and its console under the viewport, each pane a tab strip of panels.",
        icons: ['Boxes', 'Camera', 'Sun', 'Waves', 'Box', 'Lamp', 'Package', 'ListTree', 'SlidersHorizontal', 'ScrollText'],
        preview: `
var I = S.Icons;
var nodes = [{ id: 'pier-scene', label: 'Pier scene', icon: I.Boxes, children: [
    { id: 'camera', label: 'Main camera', icon: I.Camera },
    { id: 'sun', label: 'Sun light', icon: I.Sun },
    { id: 'water', label: 'Water', icon: I.Waves },
    { id: 'pier', label: 'Pier', icon: I.Box, children: [{ id: 'planks', label: 'Planks', icon: I.Box }, { id: 'bollards', label: 'Bollards', icon: I.Box }] },
    { id: 'lighthouse', label: 'Lighthouse', icon: I.Box, children: [{ id: 'lamp', label: 'Lamp', icon: I.Lamp }] },
    { id: 'boats', label: 'Boats', icon: I.Box, children: [{ id: 'skiff', label: 'Skiff', icon: I.Package }, { id: 'trawler', label: 'Trawler', icon: I.Package }] },
] }];
var tweaks = [
    { term: 'Beam speed', value: '12 deg/s', numeric: true },
    { term: 'Foghorn interval', value: '30 s', numeric: true },
    { term: 'Wave height', value: '0.4 m', numeric: true },
];
var settings = [
    { term: 'Sky', value: 'Dusk' },
    { term: 'Fog density', value: '0.24', numeric: true },
    { term: 'Ambient', value: 'Harbor evening' },
];
var consoleLines = [
    { at: '20:14:02.118', level: 'info', source: 'scene', text: 'Loaded Pier scene with 12 objects' },
    { at: '20:14:02.240', level: 'debug', source: 'beam.lua', text: 'Beam turns at 12 degrees a second after dusk' },
    { at: '20:14:05.002', level: 'info', source: 'foghorn', text: 'Played from Lighthouse', fields: { interval: 30 } },
    { at: '20:14:07.510', level: 'warning', source: 'beam.lua', text: 'Fog density 0.24 is above 0.2: the foghorn plays' },
];
var panels = [
    { id: 'hierarchy', title: 'Hierarchy', icon: I.ListTree, content: h(S.Tree, { label: 'Hierarchy', nodes: nodes, defaultExpanded: ['pier-scene'] }) },
    { id: 'tweaks', title: 'Tweaks', icon: I.SlidersHorizontal, content: h(S.PanelSection, { title: 'Tweaks' }, h(S.DescriptionList, { size: 'sm', items: tweaks })) },
    { id: 'scene', title: 'Scene', icon: I.Sun, content: h(S.PanelSection, { title: 'Pier scene' }, h(S.DescriptionList, { size: 'sm', items: settings })) },
    { id: 'console', title: 'Console', icon: I.ScrollText, content: h(S.LogView, { lines: consoleLines, numbered: false }) },
];
render(h(S.TooltipProvider, null, h(S.Stack, { gap: 'none', className: 'h-[488px]' },
    h(S.DockLayout, { panels: panels, defaultValue: { left: { panels: ['hierarchy', 'tweaks'] }, right: { panels: ['scene'] }, bottom: { panels: ['console'] } } },
        h(S.Empty, null, h(S.EmptyHeader, null, h(S.EmptyTitle, null, 'Viewport'), h(S.EmptyDescription, null, 'The pier scene draws here.')))))))`,
    },
    {
        name: 'Link',
        module: 'Link',
        group: 'Navigation',
        height: 480,
        shows: "One link renderer for the whole app: under LinkProvider the navigation, the stat tiles, the job cards and the links in a sentence all move through the app's router in place, and the external link stays a plain anchor.",
        preview:
            MARK +
            `
var places = [{ id: 'runs', label: 'Runs' }, { id: 'jobs', label: 'Jobs' }, { id: 'people', label: 'People' }];
var jobs = ['nightly-export', 'sync-inventory', 'rebuild-index'];
// A router's link with no router behind it: a plain press calls go with the address in place of loading it.
function routerLink(go) {
    return function RouterLink(props) {
        return h('a', Object.assign({}, props, { onClick: function (event) {
            if (props.onClick) props.onClick(event);
            if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            go(props.href);
        } }))
    }
}
function Router() {
    var p = React.useState('/runs'), path = p[0], setPath = p[1];
    var parts = path.split('/').filter(function (part) { return part !== '' });
    var place = parts[0] || 'runs', item = parts[1];
    var label = (places.find(function (entry) { return entry.id === place }) || places[0]).label;
    return h(S.LinkProvider, { render: routerLink(setPath) },
        h(S.NavBar, { mark: h(Mark), name: 'Tidevann', links: places.map(function (entry) { return Object.assign({}, entry, { href: '/' + entry.id, active: entry.id === place }) }) }),
        h(S.Stack, { gap: 'lg', className: 'p-6' },
            h(S.PageHeader, { trail: item === undefined ? undefined : [{ label: label, href: '/' + place }], title: item || label, description: h(React.Fragment, null, 'At ', h('code', null, path), ', reached without a reload.') }),
            h(S.Columns, { count: 3, min: 'sm', gap: 'md' },
                h(S.Stat, { variant: 'tile', label: 'Succeeded', value: '128', href: '/runs/succeeded' }),
                h(S.Stat, { variant: 'tile', label: 'Failed', value: '3', href: '/runs/failed' }),
                h(S.Stat, { variant: 'tile', label: 'Running', value: '2', href: '/runs/running' })),
            h(S.Columns, { count: 3, min: 'sm', gap: 'md' }, jobs.map(function (job) {
                return h(S.ItemCard, { key: job, code: job, description: 'Runs every night on the worker', href: '/jobs/' + job })
            })),
            h('p', { className: 'text-sm' }, 'Owned by ', h(S.TextLink, { href: '/people/margaret' }, 'margaret'), '; see ', h(S.Link, { href: '/jobs' }, 'every job'),
                '; the handbook is at ', h(S.TextLink, { href: 'https://handbook.example.org', external: true }, 'handbook.example.org'), ', which opens in a new tab.')))
}
render(h('div', { className: '-m-4' }, h(Router)))`,
    },
    {
        name: 'LocaleProvider',
        module: 'LocaleProvider',
        group: 'Frame',
        height: 440,
        shows: 'A table of 1,234 runs under LocaleProvider with nb-NO and a small Norwegian catalog: its selection, pager and counts in bokmål and its totals grouped the Norwegian way; the switch puts them back in English.',
        preview: `
var nb = {
    'dataTable.rows': '{count, plural, one {# rad} other {# rader}}',
    'dataTable.range': '{from, number}\\u2013{to, number} av {total, number}',
    'dataTable.page': 'Side {page, number} av {pages, number}',
    'dataTable.perPage': 'Rader per side',
    'dataTable.firstPage': 'F\\u00f8rste side',
    'dataTable.previousPage': 'Forrige side',
    'dataTable.nextPage': 'Neste side',
    'dataTable.lastPage': 'Siste side',
    'dataTable.selected': '{count, number} valgt',
    'dataTable.clear': 'T\\u00f8m',
    'dataTable.selectAll': 'Velg alle rader',
    'dataTable.selectEvery': 'Velg alle {count, number}',
    'dataTable.selectRow': 'Velg rad',
    'dataTable.columns': 'Kolonner',
};
var jobs = ['nightly-export', 'sync-inventory', 'rebuild-index', 'send-digest', 'import-orders'];
var projects = ['harbor', 'juniper', 'larkspur'];
var runs = [];
for (var i = 0; i < 1234; i++) runs.push({ id: 'run_' + (0x8f3a00 + i).toString(16), job: jobs[i % 5], project: projects[i % 3], records: (i * 7919) % 48000 + 120 });
var columns = [
    { id: 'id', header: 'Run', width: '8.5rem', cell: function (r) { return h('span', { className: 'font-mono' }, r.id) }, sortValue: function (r) { return r.id } },
    { id: 'job', header: 'Job', width: 'minmax(10rem,1fr)', cell: function (r) { return h('span', { className: 'font-mono' }, r.job) }, sortValue: function (r) { return r.job } },
    { id: 'project', header: 'Project', width: '7rem', cell: function (r) { return r.project }, sortValue: function (r) { return r.project } },
    { id: 'records', header: 'Records', width: '7rem', align: 'end', cell: function (r) { return h('span', { className: 'tabular-nums' }, r.records) }, sortValue: function (r) { return r.records } },
];
function Page() {
    var l = React.useState('nb-NO'), language = l[0], setLanguage = l[1];
    return h(S.TooltipProvider, null, h(S.Stack, { gap: 'lg' },
        h(S.Segmented, { label: 'Language', value: language, onValueChange: setLanguage, options: [{ value: 'en-US', label: 'English' }, { value: 'nb-NO', label: 'Norsk bokm\\u00e5l' }] }),
        h(S.LocaleProvider, { locale: language, messages: language === 'nb-NO' ? nb : undefined },
            h(S.DataTable, {
                columns: columns, rows: runs, rowKey: function (r) { return r.id },
                selectable: true, paging: 'client', defaultPageSize: 5, pageSizes: [5, 25, 50],
                defaultSelected: new Set(['run_8f3a00', 'run_8f3a02']),
            }))))
}
render(h(Page))`,
    },
    {
        name: 'NavBar',
        module: 'NavBar',
        group: 'Navigation',
        height: 200,
        shows: "The frame along the top for an app with few places and no rail: Tidevann's mark and name and its three places, Runs chosen, over the page.",
        preview:
            MARK +
            `
var places = [{ id: 'runs', label: 'Runs' }, { id: 'jobs', label: 'Jobs' }, { id: 'people', label: 'People' }];
function App() {
    var p = React.useState('runs'), place = p[0], setPlace = p[1];
    return h(S.LinkProvider, { render: function (props) {
        return h('a', Object.assign({}, props, { onClick: function (event) { event.preventDefault(); setPlace(props.href.slice(1)) } }))
    } },
        h(S.NavBar, { mark: h(Mark), name: 'Tidevann', links: places.map(function (entry) { return Object.assign({}, entry, { href: '/' + entry.id, active: entry.id === place }) }) }),
        h(S.Page, null, h(S.PageHeader, { title: places.find(function (entry) { return entry.id === place }).label, description: 'Every run of every job in harbor, newest first.' })))
}
render(h('div', { className: '-m-4' }, h(App)))`,
    },
    {
        name: 'PaneTabs',
        module: 'PaneTabs',
        group: 'Layout',
        height: 400,
        shows: "A pane's own tab strip: Chat, Hierarchy and Tweaks in small capitals, Hierarchy shown over the pier scene's tree, with the pane's add and more buttons at its end.",
        icons: ['MessageSquare', 'ListTree', 'SlidersHorizontal', 'Boxes', 'Camera', 'Sun', 'Waves', 'Box', 'Lamp', 'Package'],
        preview: `
var I = S.Icons;
var nodes = [{ id: 'pier-scene', label: 'Pier scene', icon: I.Boxes, children: [
    { id: 'camera', label: 'Main camera', icon: I.Camera },
    { id: 'sun', label: 'Sun light', icon: I.Sun },
    { id: 'water', label: 'Water', icon: I.Waves },
    { id: 'pier', label: 'Pier', icon: I.Box, children: [{ id: 'planks', label: 'Planks', icon: I.Box }, { id: 'bollards', label: 'Bollards', icon: I.Box }] },
    { id: 'lighthouse', label: 'Lighthouse', icon: I.Box, children: [{ id: 'lamp', label: 'Lamp', icon: I.Lamp }] },
    { id: 'boats', label: 'Boats', icon: I.Box, children: [{ id: 'skiff', label: 'Skiff', icon: I.Package }, { id: 'trawler', label: 'Trawler', icon: I.Package }] },
] }];
var tabs = [
    { id: 'chat', label: 'Chat', icon: I.MessageSquare, content: h(S.PanelSection, { title: 'Chat' }, h(S.DescriptionList, { size: 'sm', items: [{ term: 'Asked', value: 'Make the beam sweep slower at night' }] })) },
    { id: 'hierarchy', label: 'Hierarchy', icon: I.ListTree, content: h(S.Tree, { label: 'Hierarchy', nodes: nodes, defaultExpanded: ['pier-scene', 'lighthouse'] }) },
    { id: 'tweaks', label: 'Tweaks', icon: I.SlidersHorizontal, content: h(S.PanelSection, { title: 'Tweaks' }, h(S.DescriptionList, { size: 'sm', items: [
        { term: 'Beam speed', value: '12 deg/s', numeric: true },
        { term: 'Foghorn interval', value: '30 s', numeric: true },
        { term: 'Wave height', value: '0.4 m', numeric: true },
    ] })) },
];
var menu = h(React.Fragment, null, h(S.DropdownMenuItem, null, 'Fold the pane'), h(S.DropdownMenuItem, null, 'Reset the pane'));
render(h(S.TooltipProvider, null, h('div', { className: 'h-[368px] max-w-sm bg-sidebar text-sidebar-foreground' },
    h(S.PaneTabs, { tabs: tabs, defaultValue: 'hierarchy', onAdd: function () {}, menu: menu, className: 'h-full' }))))`,
    },
    {
        name: 'ResizeHandle',
        module: 'ResizeHandle',
        group: 'Layout',
        height: 320,
        shows: 'The edge a panel is resized by, here the right edge of a column of jobs, focused so its line in the accent shows; dragged, arrowed or double-clicked back to its start.',
        preview: `
function Panel() {
    var list = React.useRef(null);
    var s = React.useState(260), size = s[0], setSize = s[1];
    // Focused from the start, so the edge's line shows without a pointer over it.
    React.useEffect(function () { var edge = document.querySelector('[role="separator"]'); if (edge) edge.focus() }, []);
    return h(S.Row, { gap: 'none', align: 'stretch', className: 'h-[288px]' },
        h('div', { ref: list, style: { width: size }, className: 'shrink-0 overflow-hidden border-r border-border bg-sidebar' },
            h(S.ListRows, { label: 'Jobs' },
                h(S.ListRow, { title: 'nightly-export', detail: 'Every day at 02:00', mono: true }),
                h(S.ListRow, { title: 'sync-inventory', detail: 'Every hour', mono: true }),
                h(S.ListRow, { title: 'rebuild-index', detail: 'Every Sunday at 03:00', mono: true }),
                h(S.ListRow, { title: 'send-digest', detail: 'Every day at 08:00', mono: true }))),
        h(S.ResizeHandle, { target: list, size: size, onSize: setSize, min: 200, max: 480, reset: 260, label: 'Resize the jobs' }),
        h(S.Fill, null, h(S.Page, null, h(S.PageHeader, { title: 'nightly-export', description: 'Writes the day\\u2019s orders to the warehouse.' }))))
}
render(h(Panel))`,
    },
    {
        name: 'SchemeChoice',
        module: 'SchemeChoice',
        group: 'Inputs',
        height: 112,
        shows: 'The scheme as a settings row: light, dark, or following the device, here following it.',
        preview: `
function SchemeRow() {
    var s = React.useState('system'), scheme = s[0], setScheme = s[1];
    return h('div', { className: 'max-w-2xl' }, h(S.SettingRow, {
        title: 'Scheme',
        description: 'Light, dark, or following the device.',
        control: h(S.SchemeChoice, { value: scheme, onValueChange: setScheme }),
    }))
}
render(h(SchemeRow))`,
    },
    {
        name: 'SchemeToggle',
        module: 'SchemeToggle',
        group: 'Actions',
        height: 88,
        shows: 'The light and dark switch at the end of a bar: its icon shows the scheme in use, and its name and tooltip say what a press does.',
        preview: `
function Toggle() {
    var d = React.useState(true), dark = d[0], setDark = d[1];
    return h(S.TooltipProvider, null, h(S.Row, { className: 'h-shell-top rounded-surface border border-border-strong bg-sidebar px-3' },
        h('span', { className: 'text-sm font-medium' }, 'Tidevann'),
        h('span', { className: 'font-mono text-xs text-muted-foreground' }, '1.4.0'),
        h('div', { className: 'flex-1' }),
        h(S.SchemeToggle, { scheme: dark ? 'dark' : 'light', onSchemeChange: function (next) { setDark(next === 'dark') } })))
}
render(h(Toggle))`,
    },
    {
        name: 'ThemeCards',
        module: 'ThemeCards',
        group: 'Inputs',
        height: 336,
        shows: 'Every theme as a card, contrast chosen; the arrow keys move and choose. In an app each card is a small page in its own theme; this system carries only the base theme, so here every card wears it.',
        preview: `
function Cards() {
    var t = React.useState('contrast'), theme = t[0], setTheme = t[1];
    return h(S.ThemeCards, { value: theme, onValueChange: setTheme })
}
render(h(Cards))`,
    },
    {
        name: 'ThemePicker',
        module: 'ThemePicker',
        group: 'Inputs',
        height: 344,
        shows: 'The appearance controls on their own: the theme, the scheme and the density, paper and dark chosen.',
        helpers: { module: 'lib/appearance', names: ['THEMES'] },
        preview: `
function Picker() {
    var s = React.useState({ theme: 'paper', scheme: 'dark', density: 'regular', corners: 'theme', typeface: 'theme' }), settings = s[0], setSettings = s[1];
    return h('div', { className: 'w-full max-w-xs rounded-surface border border-border-strong bg-card p-4' },
        h(S.ThemePicker, { value: settings, onValueChange: setSettings, themes: S.THEMES }))
}
render(h(Picker))`,
    },
    {
        name: 'SidePanel',
        module: 'SidePanel',
        group: 'Layout',
        height: 520,
        shows: "The right-hand panel beside a page, a Tidevann run's: Details, Log and Outputs as its tabs, the log shown.",
        icons: ['Info', 'FileText', 'Package'],
        preview: `
var I = S.Icons;
var log = [
    { at: '09:52:01.114', level: 'info', source: 'fetch', text: 'reading orders from api.example.org since 2026-11-09T09:50Z' },
    { at: '09:52:03.870', level: 'info', source: 'fetch', text: 'fetched 1,204 records in 3 pages' },
    { at: '09:52:04.002', level: 'info', source: 'transform', text: 'mapping 1,204 records to the export shape' },
    { at: '09:52:04.911', level: 'warning', source: 'transform', text: '3 records have no region; kept with region unset' },
    { at: '09:52:05.240', level: 'info', source: 'validate', text: 'all 1,204 records pass the export schema' },
    { at: '09:52:07.618', level: 'info', source: 'upload', text: 'wrote exports/harbor/2026-11-10.jsonl (412 KB)' },
    { at: '09:52:07.702', level: 'info', source: 'notify', text: 'sent the digest to ada and grace' },
];
var tabs = [
    { id: 'details', label: 'Details', icon: I.Info, content: h(S.PanelSection, { title: 'Run' }, h(S.DescriptionList, { items: [
        { term: 'Run', value: 'run-4821', code: true },
        { term: 'Job', value: 'nightly-export', code: true },
        { term: 'Project', value: 'harbor' },
        { term: 'State', value: h(S.StatusChip, { status: 'succeeded' }) },
        { term: 'Started by', value: 'ada' },
        { term: 'Duration', value: '6.6 s', numeric: true },
        { term: 'Records', value: '1,204', numeric: true },
    ] })) },
    { id: 'log', label: 'Log', icon: I.FileText, content: h(S.LogView, { lines: log, wrap: true, numbered: false, className: 'm-3' }) },
    { id: 'outputs', label: 'Outputs', icon: I.Package, content: h(S.PanelSection, { title: 'Outputs' }, h(S.JsonTree, { open: 2, value: {
        file: 'exports/harbor/2026-11-10.jsonl', records: 1204, skipped: 0, regions: { europe: 812, americas: 297, asia: 92, unset: 3 },
    } })) },
];
render(h(S.TooltipProvider, null, h(S.Row, { gap: 'none', align: 'stretch', className: 'h-[488px]' },
    h(S.Fill, null, h(S.Page, null, h(S.PageHeader, { code: 'run-4821', title: 'nightly-export', description: 'Started by ada in harbor.' }))),
    h(S.SidePanel, { tabs: tabs, defaultActive: 'log' }))))`,
    },
    {
        name: 'SubNav',
        module: 'SubNav',
        group: 'Navigation',
        height: 400,
        shows: "A section's column of folders beside its page, under a group label, harbor's exports chosen; its right edge drags to resize it.",
        preview: `
var folders = [
    { id: 'harbor', label: 'harbor', children: [
        { id: 'harbor/exports', label: 'exports', meta: '214' },
        { id: 'harbor/shared', label: 'shared', children: [{ id: 'harbor/shared/reports', label: 'reports', meta: '18' }] },
    ] },
    { id: 'juniper', label: 'juniper', children: [{ id: 'juniper/index', label: 'index', meta: '6' }] },
    { id: 'larkspur', label: 'larkspur', children: [{ id: 'larkspur/digests', label: 'digests', meta: '52' }] },
];
function Folders() {
    var f = React.useState('harbor/exports'), folder = f[0], setFolder = f[1];
    return h(S.Row, { gap: 'none', align: 'stretch', className: 'h-[368px]' },
        h(S.SubNav, { title: 'Folders', from: 'md' }, h(S.Tree, {
            label: 'Folders', nodes: folders, selected: [folder],
            onSelectedChange: function (ids) { setFolder(ids[0]) },
            defaultExpanded: ['harbor', 'harbor/shared'],
        })),
        h(S.Fill, { scroll: true }, h(S.Page, null, h(S.PageHeader, { title: folder.split('/').pop(), count: '214 items' }))))
}
render(h(Folders))`,
    },
    {
        name: 'TableOfContents',
        module: 'TableOfContents',
        group: 'Navigation',
        height: 440,
        shows: 'The On this page list beside a runbook for nightly-export: its headings, the deeper ones indented, What it writes marked as the one being read.',
        preview: `
var body = 'The scheduler starts nightly-export at 02:00 on the worker service. Each step hands its rows to the next, and a step that fails stops the run, so the steps after it are skipped.';
var sections = [
    ['Overview', ['What it reads', 'What it writes']],
    ['Schedule', ['Time zones', 'Pausing a run']],
    ['Failures', ['Rejected rows', 'Retries and back-off']],
    ['Owners', ['Who is on call']],
];
function slug(text) { return text.toLowerCase().replace(/[^a-z0-9]+/g, '-') }
var page = sections.map(function (s) {
    return ['## ' + s[0], body].concat(s[1].map(function (sub) { return '### ' + sub + '\\n\\n' + body })).join('\\n\\n')
}).join('\\n\\n');
var entries = [];
sections.forEach(function (s) {
    entries.push({ id: slug(s[0]), label: s[0], level: 2 });
    s[1].forEach(function (sub) { entries.push({ id: slug(sub), label: sub, level: 3 }) });
});
render(h('div', { className: 'h-[408px] overflow-y-auto' }, h(S.Row, { gap: '3xl', align: 'stretch' },
    h('article', { className: 'max-w-2xl min-w-0 flex-1' }, h(S.PlainMarkdown, { content: page, anchors: true, scale: 'document' })),
    h(S.TableOfContents, { entries: entries, active: 'what-it-writes', className: 'sticky top-0 w-52 shrink-0 self-start' }))))`,
    },
    {
        name: 'Kiosk',
        module: 'Kiosk',
        group: 'Wall screens',
        height: 616,
        shows: "A wall view of Tidevann's services: the head with the clock, a row of counters, the wall as the stage, and the alerts along the bottom.",
        preview: `
render(h('div', { className: 'h-[584px]' }, h(S.Kiosk, {
    title: 'Tidevann',
    clock: '11:55',
    figures: h('div', { className: 'grid grid-cols-3 gap-3' },
        h(S.Stat, { variant: 'tile', label: 'Runs today', value: '248' }),
        h(S.Stat, { variant: 'tile', label: 'Failed', value: '4' }),
        h(S.Stat, { variant: 'tile', label: 'Queued', value: '12' })),
    foot: h(S.AlertTicker, { label: 'Alerts', paused: true, items: [{ id: 'a1', tone: 'critical', text: 'rebuild-index failed on the worker', when: '02:14' }] }),
},
    h(S.StatusWall, { label: 'Services' },
        h(S.StatusTile, { name: 'api', status: 'up', value: '42', unit: 'ms' }),
        h(S.StatusTile, { name: 'worker', status: 'degraded', value: '1.2', unit: 's' }),
        h(S.StatusTile, { name: 'scheduler', status: 'down' })))))`,
    },
]
