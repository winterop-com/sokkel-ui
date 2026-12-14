/**
 * The parts the design system carries, each mounted live in its preview from the bundle. `module` is
 * the file under packages/core/src/components that exports them; `exports` are the names the bundle
 * puts on `window.Sokkel`, the part itself first; `preview` is the script the preview runs, with
 * `S` the namespace and `h` React's `createElement`. Every example uses Tidevann's neutral workspace.
 */
export interface Part {
    name: string
    module: string
    exports: readonly string[]
    group: string
    height: number
    /** What the preview shows, a line in the part's README. */
    shows: string
    preview: string
}

const STATES = ['succeeded', 'failed', 'running', 'queued', 'waiting', 'pending', 'cancelled', 'skipped', 'completed_with_errors']

export const PARTS: readonly Part[] = [
    {
        name: 'Button',
        module: 'ui/button',
        exports: ['Button'],
        group: 'Actions',
        height: 136,
        shows: 'Every variant at the ordinary size, then the four sizes, a busy button and one shut with a reason.',
        preview: `
var variants = ['default', 'outline', 'secondary', 'ghost', 'destructive', 'link'];
render(h('div', { className: 'flex flex-col gap-4' },
    h('div', { className: 'flex flex-wrap items-center gap-3' }, variants.map(function (v) { return h(S.Button, { key: v, variant: v }, v === 'default' ? 'Run now' : v === 'destructive' ? 'Delete' : v === 'link' ? 'View logs' : v === 'outline' ? 'New job' : v === 'secondary' ? 'Export' : 'Cancel') })),
    h('div', { className: 'flex flex-wrap items-center gap-3' },
        ['xs', 'sm', 'md', 'lg'].map(function (s) { return h(S.Button, { key: s, size: s, variant: 'outline' }, 'Size ' + s) }),
        h(S.Button, { busy: true }, 'Saving'),
        h(S.Button, { reason: 'The worker is not answering' }, 'Run now'))))`,
    },
    {
        name: 'Segmented',
        module: 'Segmented',
        exports: ['Segmented'],
        group: 'Actions',
        height: 104,
        shows: 'A range as the track look and a view switch as the outline look, each holding its own choice.',
        preview: `
function Pick(props) {
    var state = React.useState(props.start);
    return h(S.Segmented, { label: props.label, value: state[0], onValueChange: state[1], options: props.options, variant: props.variant });
}
render(h('div', { className: 'flex flex-col items-start gap-4' },
    h(Pick, { label: 'Range', start: '7d', options: [{ value: '24h', label: '24h' }, { value: '7d', label: '7 days' }, { value: '30d', label: '30 days' }] }),
    h(Pick, { label: 'View', start: 'list', variant: 'outline', options: [{ value: 'list', label: 'List' }, { value: 'board', label: 'Board' }, { value: 'calendar', label: 'Calendar' }] })))`,
    },
    {
        name: 'TextField',
        module: 'TextField',
        exports: ['TextField'],
        group: 'Inputs',
        height: 248,
        shows: 'A filled field in the code face, an empty one with a placeholder and help, and one holding a refused value.',
        preview: `
render(h('div', { className: 'grid max-w-md gap-4' },
    h(S.TextField, { id: 'job', label: 'Job', defaultValue: 'nightly-export', mono: true }),
    h(S.TextField, { id: 'host', label: 'Host', placeholder: 'api.example.org', help: 'Where the job sends its files.' }),
    h(S.TextField, { id: 'retries', label: 'Retries', defaultValue: '-1', error: 'Enter 0 or more.' })))`,
    },
    {
        name: 'SelectField',
        module: 'SelectField',
        exports: ['SelectField'],
        group: 'Inputs',
        height: 96,
        shows: 'A project chosen from three, closed as a form shows it at rest.',
        preview: `
render(h('div', { className: 'grid max-w-md gap-4' },
    h(S.SelectField, { id: 'project', label: 'Project', defaultValue: 'harbor', options: [{ value: 'harbor', label: 'harbor' }, { value: 'juniper', label: 'juniper' }, { value: 'larkspur', label: 'larkspur' }] })))`,
    },
    {
        name: 'CheckboxField',
        module: 'CheckboxField',
        exports: ['CheckboxField', 'CheckboxList'],
        group: 'Inputs',
        height: 168,
        shows: 'A checked box, one with a line under its label, and a shut one.',
        preview: `
render(h(S.CheckboxList, { label: 'When a run ends' },
    h(S.CheckboxField, { label: 'Notify on failure', defaultChecked: true }),
    h(S.CheckboxField, { label: 'Retry failed steps', description: 'Up to three times, a minute apart.' }),
    h(S.CheckboxField, { label: 'Keep the logs for a year', disabled: true })))`,
    },
    {
        name: 'SwitchField',
        module: 'SwitchField',
        exports: ['SwitchField'],
        group: 'Inputs',
        height: 136,
        shows: 'A setting turned on with a line that explains it, and one turned off.',
        preview: `
render(h('div', { className: 'grid max-w-md gap-2' },
    h(S.SwitchField, { id: 'digest', label: 'Send a daily digest', explain: 'To ada and grace at 08:00.', defaultChecked: true }),
    h(S.SwitchField, { id: 'pause', label: 'Pause the scheduler' })))`,
    },
    {
        name: 'Badge',
        module: 'ui/badge',
        exports: ['Badge'],
        group: 'Status',
        height: 72,
        shows: 'Each variant with a short value.',
        preview: `
render(h('div', { className: 'flex flex-wrap items-center gap-3' },
    h(S.Badge, null, 'new'), h(S.Badge, { variant: 'secondary' }, 'v0.41.5'), h(S.Badge, { variant: 'outline' }, 'harbor'),
    h(S.Badge, { variant: 'destructive' }, 'blocked'), h(S.Badge, { variant: 'secondary', kind: 'violet' }, 'juniper')))`,
    },
    {
        name: 'Chip',
        module: 'Chip',
        exports: ['Chip'],
        group: 'Status',
        height: 72,
        shows: 'Every tone, each with a value it would carry.',
        preview: `
var tones = [['neutral', 'draft'], ['good', 'healthy'], ['critical', 'blocked'], ['warning', 'slow'], ['info', 'new'], ['outline', 'nightly'], ['absent', 'none']];
render(h('div', { className: 'flex flex-wrap items-center gap-2' }, tones.map(function (t) { return h(S.Chip, { key: t[0], tone: t[0] }, t[1]) })))`,
    },
    {
        name: 'StatusChip',
        module: 'StatusChip',
        exports: ['StatusChip'],
        group: 'Status',
        height: 72,
        shows: 'Every run state the library knows without being told.',
        preview: `
render(h('div', { className: 'flex flex-wrap items-center gap-2' }, ${JSON.stringify(STATES)}.map(function (s) { return h(S.StatusChip, { key: s, status: s }) })))`,
    },
    {
        name: 'TagChips',
        module: 'TagChips',
        exports: ['TagChips'],
        group: 'Status',
        height: 96,
        shows: 'The same tags in a wide room and in a narrow one, where a +N chip stands for the rest.',
        preview: `
var tags = ['nightly', 'export', 'harbor', 'orders', 'critical-path'];
render(h('div', { className: 'grid gap-3' },
    h('div', { className: 'max-w-md' }, h(S.TagChips, { tags: tags })),
    h('div', { className: 'max-w-40' }, h(S.TagChips, { tags: tags }))))`,
    },
    {
        name: 'PersonAvatar',
        module: 'PersonAvatar',
        exports: ['PersonAvatar', 'PresenceDot'],
        group: 'Status',
        height: 88,
        shows: 'Four people in their colors at growing sizes, three with their presence.',
        preview: `
render(h('div', { className: 'flex flex-wrap items-center gap-4' },
    h(S.PersonAvatar, { name: 'ada', color: 'blue', size: 'sm', presence: 'active' }),
    h(S.PersonAvatar, { name: 'grace', color: 'violet', size: 'md', presence: 'away' }),
    h(S.PersonAvatar, { name: 'linus', color: 'green', size: 'lg', presence: 'offline' }),
    h(S.PersonAvatar, { name: 'margaret', color: 'teal', size: 'xl', shape: 'square' })))`,
    },
    {
        name: 'Progress',
        module: 'ui/progress',
        exports: ['Progress', 'ProgressTrack', 'ProgressIndicator', 'ProgressLabel', 'ProgressValue'],
        group: 'Status',
        height: 112,
        shows: 'An upload part way and an export nearly done, each with its label and value.',
        preview: `
render(h('div', { className: 'grid max-w-md gap-5' },
    h(S.Progress, { value: 35 }, h(S.ProgressLabel, null, 'Uploading orders.csv'), h(S.ProgressValue, null)),
    h(S.Progress, { value: 92 }, h(S.ProgressLabel, null, 'nightly-export'), h(S.ProgressValue, null))))`,
    },
    {
        name: 'Meter',
        module: 'ui/meter',
        exports: ['Meter', 'MeterTrack', 'MeterIndicator', 'MeterLabel', 'MeterValue'],
        group: 'Status',
        height: 168,
        shows: "The worker's disk at three fills against bounds of 70 and 90 percent: good, the warning tone, critical.",
        preview: `
render(h('div', { className: 'grid max-w-md gap-5' }, [46, 82, 96].map(function (v) {
    return h(S.Meter, { key: v, value: v, low: 70, high: 90 }, h(S.MeterLabel, null, 'Disk on worker'), h(S.MeterValue, null));
})))`,
    },
    {
        name: 'Card',
        module: 'ui/card',
        exports: ['Card', 'CardHeader', 'CardTitle', 'CardDescription', 'CardAction', 'CardContent', 'CardFooter'],
        group: 'Layout',
        height: 232,
        shows: 'A job as a card: its title and line, an action in the header, a sentence of content and the actions in the footer.',
        preview: `
render(h('div', { className: 'max-w-md' }, h(S.Card, null,
    h(S.CardHeader, null, h(S.CardTitle, null, 'nightly-export'), h(S.CardDescription, null, 'Every day at 02:00 on the worker'), h(S.CardAction, null, h(S.StatusChip, { status: 'succeeded' }))),
    h(S.CardContent, null, 'Exports the day\\u2019s orders from harbor to api.example.org and sends the digest to ada.'),
    h(S.CardFooter, { className: 'gap-2' }, h(S.Button, { variant: 'outline', size: 'sm' }, 'View runs'), h(S.Button, { size: 'sm' }, 'Run now')))))`,
    },
    {
        name: 'PageHeader',
        module: 'PageHeader',
        exports: ['PageHeader'],
        group: 'Layout',
        height: 152,
        shows: "A list page's title with its count and actions, and a job's page with its name in the code face under the title.",
        preview: `
render(h('div', { className: 'grid gap-6' },
    h(S.PageHeader, { title: 'Runs', count: '248', actions: [h(S.Button, { key: 'e', variant: 'outline' }, 'Export'), h(S.Button, { key: 'r' }, 'Run now')] }),
    h(S.PageHeader, { title: 'Nightly export', code: 'nightly-export', description: 'Exports the day\\u2019s orders from harbor.' })))`,
    },
    {
        name: 'Tabs',
        module: 'ui/tabs',
        exports: ['Tabs', 'TabsList', 'TabsTrigger', 'TabsContent'],
        group: 'Layout',
        height: 120,
        shows: "A job's three views, the first shown.",
        preview: `
render(h(S.Tabs, { defaultValue: 'runs' },
    h(S.TabsList, null, h(S.TabsTrigger, { value: 'runs' }, 'Runs'), h(S.TabsTrigger, { value: 'schedule' }, 'Schedule'), h(S.TabsTrigger, { value: 'settings' }, 'Settings')),
    h(S.TabsContent, { value: 'runs', className: 'pt-3 text-muted-foreground' }, '248 runs in the last 30 days.'),
    h(S.TabsContent, { value: 'schedule', className: 'pt-3 text-muted-foreground' }, 'Every day at 02:00.'),
    h(S.TabsContent, { value: 'settings', className: 'pt-3 text-muted-foreground' }, 'Runs on the worker.')))`,
    },
    {
        name: 'Breadcrumb',
        module: 'ui/breadcrumb',
        exports: [
            'Breadcrumb',
            'BreadcrumbList',
            'BreadcrumbItem',
            'BreadcrumbLink',
            'BreadcrumbPage',
            'BreadcrumbSeparator',
            'BreadcrumbEllipsis',
        ],
        group: 'Layout',
        height: 72,
        shows: 'The way from a project to one of its jobs.',
        preview: `
render(h(S.Breadcrumb, null, h(S.BreadcrumbList, null,
    h(S.BreadcrumbItem, null, h(S.BreadcrumbLink, { href: '#' }, 'harbor')), h(S.BreadcrumbSeparator, null),
    h(S.BreadcrumbItem, null, h(S.BreadcrumbLink, { href: '#' }, 'Jobs')), h(S.BreadcrumbSeparator, null),
    h(S.BreadcrumbItem, null, h(S.BreadcrumbPage, { className: 'font-mono' }, 'nightly-export')))))`,
    },
    {
        name: 'Stat',
        module: 'Stat',
        exports: ['Stat', 'Sparkline'],
        group: 'Data',
        height: 160,
        shows: 'Three figures as tiles: a count that rose, a rate that fell for the better, and a duration with its trend.',
        preview: `
render(h('div', { className: 'grid max-w-3xl grid-cols-3 gap-3' },
    h(S.Stat, { variant: 'tile', label: 'Runs today', value: '248', change: '+12%', good: true, note: 'vs yesterday' }),
    h(S.Stat, { variant: 'tile', label: 'Failure rate', value: '1.6', unit: '%', change: '-0.4%', good: true }),
    h(S.Stat, { variant: 'tile', label: 'Median duration', value: '42', unit: 's', trend: h(S.Sparkline, { values: [48, 46, 47, 44, 45, 43, 42], label: 'Median duration over seven days' }) })))`,
    },
    {
        name: 'StatPanel',
        module: 'dashboard/StatPanel',
        exports: ['StatPanel'],
        group: 'Data',
        height: 176,
        shows: 'Two dashboard tiles: runs with a trend behind the figure, and a failure rate against yesterday.',
        preview: `
render(h('div', { className: 'grid max-w-2xl grid-cols-2 gap-3' },
    h('div', { className: 'h-36' }, h(S.StatPanel, { title: 'Runs today', value: 248, sparkline: [180, 196, 210, 205, 222, 236, 248], delta: '+12%', good: true, compared: 'vs yesterday' })),
    h('div', { className: 'h-36' }, h(S.StatPanel, { title: 'Failure rate', value: 1.6, decimals: 1, unit: '%', delta: '-0.4%', good: true, compared: 'vs yesterday' }))))`,
    },
    {
        name: 'DescriptionList',
        module: 'DescriptionList',
        exports: ['DescriptionList', 'DescriptionListGroup'],
        group: 'Data',
        height: 200,
        shows: "A run's facts: its state, when it started, how long it took, the host in the code face and who started it.",
        preview: `
render(h('div', { className: 'max-w-md' }, h(S.DescriptionList, { items: [
    { term: 'State', value: h(S.StatusChip, { status: 'running' }) },
    { term: 'Started', value: '02:00', numeric: true },
    { term: 'Took', value: '4m 12s', numeric: true },
    { term: 'Host', value: 'worker.example.org', code: true },
    { term: 'Started by', value: 'ada' },
] })))`,
    },
    {
        name: 'ListRow',
        module: 'ListRow',
        exports: ['ListRow', 'ListRows'],
        group: 'Data',
        height: 200,
        shows: 'Three jobs as rows: the name in the code face, its schedule under it, and its last state at the end.',
        preview: `
render(h('div', { className: 'max-w-md' }, h(S.ListRows, { label: 'Jobs' },
    h(S.ListRow, { title: 'nightly-export', detail: 'Every day at 02:00', mono: true, aside: h(S.StatusChip, { status: 'succeeded' }) }),
    h(S.ListRow, { title: 'sync-inventory', detail: 'Every hour', mono: true, aside: h(S.StatusChip, { status: 'running' }) }),
    h(S.ListRow, { title: 'send-digest', detail: 'Every day at 08:00', mono: true, aside: h(S.StatusChip, { status: 'failed' }) }))))`,
    },
    {
        name: 'DataTable',
        module: 'DataTable',
        exports: ['DataTable'],
        group: 'Data',
        height: 320,
        shows: 'A short listing of runs: the job in the code face, its state, who started it and how long it took, with a foot that counts the rows.',
        preview: `
var runs = [
    { id: 'r1', job: 'nightly-export', state: 'succeeded', by: 'ada', took: '4m 12s' },
    { id: 'r2', job: 'sync-inventory', state: 'running', by: 'grace', took: '\\u2014' },
    { id: 'r3', job: 'rebuild-index', state: 'failed', by: 'linus', took: '1m 03s' },
    { id: 'r4', job: 'send-digest', state: 'queued', by: 'margaret', took: '\\u2014' },
    { id: 'r5', job: 'import-orders', state: 'succeeded', by: 'ada', took: '38s' },
];
var columns = [
    { id: 'job', header: 'Job', width: 'minmax(0,1fr)', cell: function (r) { return h('span', { className: 'font-mono' }, r.job) } },
    { id: 'state', header: 'State', width: '9rem', cell: function (r) { return h(S.StatusChip, { status: r.state }) } },
    { id: 'by', header: 'Started by', width: '8rem', cell: function (r) { return h('span', { className: 'text-muted-foreground' }, r.by) } },
    { id: 'took', header: 'Took', width: '6rem', align: 'end', cell: function (r) { return h('span', { className: 'tabular-nums' }, r.took) } },
];
render(h(S.DataTable, { variant: 'list', columns: columns, rows: runs, rowKey: function (r) { return r.id }, foot: '5 of 248' }))`,
    },
    {
        name: 'UptimeBar',
        module: 'UptimeBar',
        exports: ['UptimeBar'],
        group: 'Data',
        height: 104,
        shows: "The api's last thirty days, one bar a day: up on most, short of it on two, and one not measured.",
        preview: `
var days = [];
for (var i = 0; i < 30; i += 1) {
    var day = String(i + 1).padStart(2, '0');
    days.push({ date: '2026-11-' + day, uptime: i === 11 ? 0.93 : i === 19 ? 0.41 : i === 24 ? null : 1 });
}
render(h('div', { className: 'max-w-2xl' }, h(S.UptimeBar, { label: 'api', days: days })))`,
    },
    {
        name: 'Banner',
        module: 'Banner',
        exports: ['Banner'],
        group: 'Feedback',
        height: 184,
        shows: 'A banner in each tone, each saying a state that holds until it changes.',
        preview: `
render(h('div', { className: 'grid gap-3' },
    h(S.Banner, { tone: 'critical' }, 'The api is not answering. Runs wait until it is back.'),
    h(S.Banner, { tone: 'warning' }, 'The worker restarts at 22:00 for an upgrade.'),
    h(S.Banner, { tone: 'info' }, 'Read-only: this instance mirrors harbor.'),
    h(S.Banner, { tone: 'good' }, 'Every job ran last night.')))`,
    },
    {
        name: 'Callout',
        module: 'Callout',
        exports: ['Callout'],
        group: 'Feedback',
        height: 208,
        shows: 'A note in the info tone with a title, and a warning beside a form.',
        preview: `
render(h('div', { className: 'grid max-w-xl gap-3' },
    h(S.Callout, { tone: 'info', title: 'Runs keep 30 days of logs' }, 'Export a run before then to keep its log longer.'),
    h(S.Callout, { tone: 'warning', title: 'Changing the schedule' }, 'The next run moves at once; a run under way finishes first.')))`,
    },
    {
        name: 'PageState',
        module: 'PageState',
        exports: ['PageState'],
        group: 'Feedback',
        height: 240,
        shows: 'The three states a read lands in before its content: loading, failed with a retry, and empty.',
        preview: `
render(h('div', { className: 'grid grid-cols-3 gap-4' },
    h('div', { className: 'h-48' }, h(S.PageState, { loading: true }, 'Runs')),
    h('div', { className: 'h-48' }, h(S.PageState, { loading: false, error: 'The api did not answer.', onRetry: function () {} }, 'Runs')),
    h('div', { className: 'h-48' }, h(S.PageState, { loading: false, empty: true, emptyMessage: 'No runs yet.' }, 'Runs'))))`,
    },
    {
        name: 'DepartureBoard',
        module: 'DepartureBoard',
        exports: ['DepartureBoard'],
        group: 'Wall screens',
        height: 264,
        shows: "A station's board in Tidevann: departures on time, one cancelled, one late with its new time, under a head with the clock.",
        preview: `
var lines = { h1: { code: 'H1', hue: 'blue', name: 'Harbor \\u2013 Larkspur' }, h2: { code: 'H2', hue: 'teal', name: 'Harbor \\u2013 Airport' }, j4: { code: 'J4', hue: 'green', name: 'Juniper \\u2013 Old town' }, r10: { code: 'R10', hue: 1, name: 'Larkspur \\u2013 Riverside' } };
render(h(S.DepartureBoard, { clock: '11:55', departures: [
    { id: 'd1', time: '11:59', line: lines.h1, destination: 'Larkspur', track: '3', via: ['North quay', 'Old town', 'Hillcrest'] },
    { id: 'd2', time: '12:00', line: lines.r10, destination: 'Riverside', track: '1', via: ['Juniper', 'Mill bridge'] },
    { id: 'd3', time: '12:05', line: lines.h2, destination: 'Airport', track: '5', status: 'cancelled', note: 'Cancelled between Juniper and the airport' },
    { id: 'd4', time: '12:09', expected: '12:16', status: 'delayed', line: lines.j4, destination: 'Old town', track: '4', via: ['Juniper', 'Market'] },
] }))`,
    },
    {
        name: 'StatusWall',
        module: 'StatusWall',
        exports: ['StatusWall', 'StatusTile'],
        group: 'Wall screens',
        height: 232,
        shows: 'The services as tiles: up with a figure and its trend, degraded, down, and one not measured.',
        preview: `
render(h(S.StatusWall, { label: 'Services' },
    h(S.StatusTile, { name: 'api', status: 'up', value: '42', unit: 'ms', series: [48, 44, 46, 41, 43, 40, 42], seriesLabel: 'Response time' }),
    h(S.StatusTile, { name: 'worker', status: 'degraded', value: '1.2', unit: 's', detail: 'Queue backing up' }),
    h(S.StatusTile, { name: 'scheduler', status: 'down', detail: 'No heartbeat since 02:14' }),
    h(S.StatusTile, { name: 'example.org', status: 'unknown' })))`,
    },
    {
        name: 'AlertTicker',
        module: 'AlertTicker',
        exports: ['AlertTicker'],
        group: 'Wall screens',
        height: 72,
        shows: 'The latest alerts in one strip, held on the first.',
        preview: `
render(h(S.AlertTicker, { label: 'Alerts', paused: true, items: [
    { id: 'a1', tone: 'critical', text: 'rebuild-index failed on the worker', when: '02:14' },
    { id: 'a2', tone: 'warning', text: 'sync-inventory is running slow', when: '01:50' },
    { id: 'a3', tone: 'good', text: 'nightly-export finished', when: '01:12' },
] }))`,
    },
    {
        name: 'Kiosk',
        module: 'Kiosk',
        exports: ['Kiosk'],
        group: 'Wall screens',
        height: 560,
        shows: "A wall view of Tidevann's services: the head with the clock, a row of counters, the wall as the stage, and the alerts along the bottom.",
        preview: `
render(h('div', { className: 'h-[520px]' }, h(S.Kiosk, {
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
