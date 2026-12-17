/** The design system's parts from docs/components.md's Page layout. */
import type { Part } from '../parts'

export const parts: Part[] = [
    {
        name: 'PageHeader',
        module: 'PageHeader',
        group: 'Layout',
        height: 176,
        shows: "A list page's title with its count and actions, and a job's page with its name in the code face under the title.",
        preview: `
render(h('div', { className: 'grid gap-6' },
    h(S.PageHeader, { title: 'Runs', count: '248', actions: [h(S.Button, { key: 'e', variant: 'outline' }, 'Export'), h(S.Button, { key: 'r' }, 'Run now')] }),
    h(S.PageHeader, { title: 'Nightly export', code: 'nightly-export', description: 'Exports the day\\u2019s orders from harbor.' })))`,
    },
    {
        name: 'Stack',
        module: 'Layout',
        group: 'Layout',
        height: 288,
        shows: "A job's page body from the layout parts: four stats in Columns, then a Split of the recent runs (a Stack of Rows) beside the job's details.",
        preview: `
var runs = [
    { job: 'nightly-export', status: 'failed', when: '02:00' },
    { job: 'sync-inventory', status: 'succeeded', when: '02:15' },
    { job: 'rebuild-index', status: 'running', when: '02:30' },
    { job: 'send-digest', status: 'queued', when: '03:00' },
];
function RunLine(run) {
    return h(S.Row, { gap: 'md', justify: 'between' },
        h('span', { className: 'truncate font-mono text-sm' }, run.job),
        h(S.Row, { gap: 'md' },
            h('span', { className: 'text-xs text-muted-foreground tabular-nums' }, run.when),
            h(S.StatusChip, { status: run.status })))
}
render(h(S.Stack, { gap: 'xl' },
    h(S.Columns, { count: 4, min: 'sm', gap: 'lg' },
        h(S.Stat, { label: 'Runs today', value: '128', change: '+12%', good: true }),
        h(S.Stat, { label: 'Failed', value: '3', change: '+2', good: false }),
        h(S.Stat, { label: 'Median duration', value: '4.2', unit: 'min' }),
        h(S.Stat, { label: 'Queued', value: '7' })),
    h(S.Split, { aside: h(S.Section, { title: 'Details' }, h(S.DescriptionList, { items: [
        { term: 'Project', value: 'harbor' },
        { term: 'Service', value: 'scheduler' },
        { term: 'Owner', value: 'grace' },
        { term: 'Schedule', value: 'Every night at 02:00' },
    ] })) },
        h(S.Section, { title: 'Recent runs' },
            h(S.Stack, { gap: 'sm' }, runs.map(function (run) { return h(RunLine, Object.assign({ key: run.job }, run)) }))))))`,
    },
    {
        name: 'Section',
        module: 'Section',
        group: 'Layout',
        height: 496,
        shows: "A job's overview divided two ways: flat sections (headings over a rule on the page's ground) above, boxed panels (each a bordered surface with a head bar) below.",
        preview: `
var runs = [
    { id: '01a1a5c6', status: 'succeeded', at: '2 min ago', took: '1.4s' },
    { id: '01a1a5c2', status: 'failed', at: '6 min ago', took: '0.3s' },
    { id: '01a1a5b1', status: 'succeeded', at: '12 min ago', took: '8.2s' },
];
var columns = [
    { id: 'id', header: 'Run', width: '7rem', cell: function (r) { return h('span', { className: 'font-mono text-xs text-muted-foreground' }, r.id) } },
    { id: 'status', header: 'Status', width: '8rem', cell: function (r) { return h(S.StatusChip, { status: r.status }) } },
    { id: 'at', header: 'Started', width: 'minmax(0,1fr)', cell: function (r) { return h('span', { className: 'text-xs text-muted-foreground' }, r.at) } },
    { id: 'took', header: 'Took', width: '4rem', align: 'end', cell: function (r) { return h('span', { className: 'font-mono text-xs' }, r.took) } },
];
var facts = [
    { term: 'Schedule', value: 'every day at 02:00 (UTC)' },
    { term: 'Webhook', value: 'orders-inbox', code: true },
    { term: 'Services', value: 'api, worker', code: true },
];
function tools() {
    return [h(S.Button, { key: 'r', variant: 'ghost', size: 'sm' }, 'Retry failed'), h(S.Button, { key: 'a', variant: 'ghost', size: 'sm' }, 'All runs')]
}
function Overview(props) {
    var variant = props.variant;
    return h(S.Split, { align: 'stretch', width: 'third', gap: 'page', aside: h(S.Section, { variant: variant, title: 'Details' }, h(S.DescriptionList, { items: facts })) },
        h(S.Section, { variant: variant, title: 'Recent runs', meta: '3', actions: tools() },
            h(S.DataTable, { variant: 'list', columns: columns, rows: runs, rowKey: function (r) { return r.id } })))
}
render(h(S.Stack, { gap: 'page' }, h(Overview, { variant: 'flat' }), h(Overview, { variant: 'boxed' })))`,
    },
    {
        name: 'Group',
        module: 'Group',
        group: 'Layout',
        height: 312,
        shows: 'Groups with counts beside their titles: a quiet count of five steps, and two failed checks counted in the critical tone.',
        preview: `
render(h('div', { className: 'max-w-md' }, h(S.Stack, { gap: 'xl' },
    h(S.Group, { title: 'Steps', count: 5 }, h(S.DescriptionList, { items: [
        { term: 'fetch', value: h(S.StatusChip, { status: 'succeeded' }) },
        { term: 'transform', value: h(S.StatusChip, { status: 'succeeded' }) },
        { term: 'validate', value: h(S.StatusChip, { status: 'failed' }) },
        { term: 'upload', value: h(S.StatusChip, { status: 'skipped' }) },
        { term: 'notify', value: h(S.StatusChip, { status: 'skipped' }) },
    ] })),
    h(S.Group, { title: 'Failed checks', count: 2, countTone: 'critical', countLabel: function (count) { return count + ' failed' } }, h(S.DescriptionList, { items: [
        { term: 'orders.total', value: 'is negative on 3 rows' },
        { term: 'orders.site', value: 'names a site that does not exist' },
    ] })))))`,
    },
    {
        name: 'GroupLabel',
        module: 'GroupLabel',
        group: 'Layout',
        height: 394,
        shows: "Labels over a rail's groups of entries: Operate, Build and Reference, each over two entries with their icons.",
        icons: ['LayoutDashboard', 'Play', 'Workflow', 'FolderTree', 'BookOpen', 'Settings'],
        preview: `
var groups = [
    { label: 'Operate', entries: [{ label: 'Overview', icon: S.Icons.LayoutDashboard }, { label: 'Runs', icon: S.Icons.Play }] },
    { label: 'Build', entries: [{ label: 'Pipelines', icon: S.Icons.Workflow }, { label: 'Files', icon: S.Icons.FolderTree }] },
    { label: 'Reference', entries: [{ label: 'Docs', icon: S.Icons.BookOpen }, { label: 'Settings', icon: S.Icons.Settings }] },
];
render(h('div', { className: 'max-w-64' }, h(S.Stack, { gap: 'lg' }, groups.map(function (group) {
    return h(S.Stack, { key: group.label, gap: '2xs' },
        h(S.GroupLabel, { as: 'h3' }, group.label),
        h(S.ItemGroup, null, group.entries.map(function (entry) {
            return h(S.Item, { key: entry.label, size: 'xs' },
                h(S.ItemMedia, { variant: 'icon' }, h(entry.icon)),
                h(S.ItemContent, null, h(S.ItemTitle, null, entry.label)))
        })))
}))))`,
    },
    {
        name: 'PaneHeader',
        module: 'PaneHeader',
        group: 'Layout',
        height: 492,
        shows: "Three pane heads: a plain title with its count and an add button, a boxed section's head on the panel ground, and one thing's detail with its code over a larger title and its chips.",
        icons: ['Plus'],
        preview: `
var steps = [{ term: 'fetch', value: '12s' }, { term: 'transform', value: '41s' }, { term: 'validate', value: '8s' }];
render(h(S.TooltipProvider, null, h('div', { className: 'grid max-w-md gap-4' },
    h(S.Surface, null,
        h(S.PaneHeader, { title: 'Steps', meta: '3', actions: h(S.IconButton, { label: 'Add a step' }, h(S.Icons.Plus, { 'aria-hidden': true })) }),
        h(S.PanelSection, { title: 'Took' }, h(S.DescriptionList, { items: steps }))),
    h(S.Surface, null,
        h(S.PaneHeader, { variant: 'panel', title: 'Latest run', meta: '#4812', actions: h(S.Button, { variant: 'ghost', size: 'sm' }, 'Open') }),
        h(S.PanelSection, { title: 'Run' }, h(S.DescriptionList, { items: [{ term: 'State', value: h(S.StatusChip, { status: 'succeeded' }) }, { term: 'Took', value: '1m 01s', numeric: true }] }))),
    h(S.Surface, null,
        h(S.PaneHeader, { size: 'lg', code: 'HAR-118', title: 'Retry the upload step when the bucket answers slowly' },
            h(S.StatusChip, { status: 'running' }),
            h(S.Badge, { variant: 'secondary' }, 'worker'),
            h(S.Badge, { variant: 'secondary' }, 'harbor'))))))`,
    },
    {
        name: 'Toolbar',
        module: 'Toolbar',
        group: 'Actions',
        height: 128,
        shows: "A page's tools over its list (the search, two filters, Sort, a count and the view), and a calendar's tools with the month as the toolbar's title.",
        icons: ['ArrowUpDown', 'ChevronLeft', 'ChevronRight'],
        preview: `
function Tools() {
    var query = React.useState('');
    var view = React.useState('list');
    var span = React.useState('month');
    return h(S.TooltipProvider, null, h(S.Stack, { gap: 'xl' },
        h(S.Toolbar, {
            search: h(S.SearchField, { value: query[0], onValueChange: query[1], placeholder: 'Search' }),
            end: [
                h('span', { key: 'n', className: 'text-xs text-muted-foreground tabular-nums' }, '48 jobs'),
                h(S.Segmented, { key: 'v', label: 'View', value: view[0], onValueChange: view[1], options: [{ value: 'list', label: 'List' }, { value: 'grid', label: 'Grid' }] }),
            ],
        },
            h(S.FilterChip, { facet: 'State', value: 'failed', onClear: function () {} }),
            h(S.FilterChip, { facet: 'Project' }),
            h(S.Button, { variant: 'ghost', size: 'sm' }, h(S.Icons.ArrowUpDown, { 'aria-hidden': true }), 'Sort')),
        h(S.Toolbar, { end: h(S.Segmented, { label: 'View', value: span[0], onValueChange: span[1], options: [{ value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }] }) },
            h(S.Button, { size: 'sm', variant: 'outline' }, 'Today'),
            h(S.Row, { gap: 'none' },
                h(S.IconButton, { label: 'Previous month' }, h(S.Icons.ChevronLeft, { 'aria-hidden': true })),
                h(S.IconButton, { label: 'Next month' }, h(S.Icons.ChevronRight, { 'aria-hidden': true }))),
            h(S.ToolbarTitle, null, 'November 2026'))))
}
render(h(Tools))`,
    },
    {
        name: 'Unfoldable',
        module: 'Unfoldable',
        group: 'Layout',
        height: 324,
        shows: 'Sections that unfold, Inputs open from the start, each with a note beside its heading, and one held open while a filter is typed.',
        preview: `
render(h(S.Stack, { gap: 'lg', className: 'max-w-3xl' },
    h(S.Unfoldable, { heading: 'Inputs', aside: '3 bindings', defaultOpen: true }, h(S.DescriptionList, { items: [
        { term: 'source', value: 'orders-2026-10.csv', code: true },
        { term: 'month', value: '2026-10', code: true },
        { term: 'project', value: 'larkspur', code: true },
    ] })),
    h(S.Unfoldable, { heading: 'Outputs', aside: '1 table' }, h('p', { className: 'text-sm' }, 'orders.parquet')),
    h(S.Unfoldable, { heading: 'Retry policy' }, h('p', { className: 'text-sm' }, 'Three tries, 30s apart.')),
    h(S.Unfoldable, { heading: 'Held open while a filter is typed', forced: true },
        h('p', { className: 'text-sm text-muted-foreground' }, 'This one ignores the reader\\u2019s clicks until the filter clears.'))))`,
    },
    {
        name: 'SplitPane',
        module: 'SplitPane',
        group: 'Layout',
        height: 472,
        shows: "A job's file beside the log of its last run, each half of the room, with the edge between them that drags to share it.",
        preview: `
var config = [
    'job: import-orders',
    'project: harbor',
    'schedule: "0 2 * * *"',
    'steps:',
    '  fetch:',
    '    uses: http.get',
    '    with: { url: https://files.example.org/orders-2026-10.csv }',
    '  transform:',
    '    uses: rows.map',
    '    with: { script: orders.jq }',
    '  validate:',
    '    uses: rows.check',
    '    with: { rules: orders, on_invalid: fail }',
    '  upload:',
    '    uses: store.put',
    '    with: { bucket: harbor-orders }',
    '',
].join('\\n');
var lines = [
    { at: '02:00:00.112', level: 'info', source: 'scheduler', text: 'started import-orders for harbor' },
    { at: '02:00:00.480', level: 'info', source: 'fetch', text: 'GET https://files.example.org/orders-2026-10.csv' },
    { at: '02:00:01.204', level: 'info', source: 'fetch', text: 'read 2,184 rows in 0.7s' },
    { at: '02:00:01.310', level: 'debug', source: 'transform', text: 'map: amount = try_cast(amount as double)' },
    { at: '02:00:01.415', level: 'warning', source: 'transform', text: '37 rows carry an amount that does not parse' },
    { at: '02:00:02.720', level: 'error', source: 'validate', text: 'rules orders: field amount must be a number (37 rows)' },
    { at: '02:00:02.721', level: 'info', source: 'notify', text: 'posted to #harbor' },
    { at: '02:00:02.722', level: 'info', source: 'scheduler', text: 'failed after 2.6s' },
];
function Pane(props) {
    return h(S.Stack, { gap: 'none', className: 'h-full min-h-0' },
        h(S.PaneHeader, { title: props.title, meta: props.meta }),
        h(S.Fill, null, props.children))
}
render(h(S.Stack, { gap: 'none', className: 'h-[440px] rounded-surface border border-border' },
    h(S.SplitPane, {
        first: h(Pane, { title: 'import-orders.yaml', meta: 'harbor' }, h(S.CodeEditor, { label: 'Job', language: 'yaml', variant: 'pane', size: 'sm', value: config, readOnly: true })),
        second: h(Pane, { title: 'Run 4181', meta: 'failed after 2.6s' }, h(S.LogView, { lines: lines, framed: false, className: 'h-full' })),
    })))`,
    },
    {
        name: 'FoldingRail',
        module: 'FoldingRail',
        group: 'Layout',
        height: 472,
        shows: 'A query editor with a rail of runnable examples open beside it, in tabs per language; the rail resizes from its inner edge and folds to a strip with its name.',
        icons: ['Play'],
        preview: `
var tabs = [
    { id: 'jq', label: 'jq', groups: [
        { title: 'Runs', note: 'Over the last run of every job.', examples: [
            { id: 'jq-failed', label: 'Failed runs', code: '.runs[] | select(.state == "failed")' },
            { id: 'jq-slow', label: 'Slowest first', code: '.runs | sort_by(-.seconds) | .[:5]' },
            { id: 'jq-by-job', label: 'Count by job', code: '.runs | group_by(.job) | map({job: .[0].job, runs: length})' },
        ] },
        { title: 'Steps', examples: [
            { id: 'jq-steps', label: 'Steps that failed', code: '.runs[].steps[] | select(.state == "failed") | .name', description: 'Fetch, transform, validate, upload or notify, wherever a run stopped.' },
            { id: 'jq-skipped', label: 'Skipped steps', code: '[.runs[].steps[] | select(.state == "skipped")] | length' },
        ] },
    ] },
    { id: 'sql', label: 'SQL', groups: [
        { title: 'Runs', examples: [
            { id: 'sql-failed', label: 'Failed today', code: "select job, started from runs where state = 'failed'" },
            { id: 'sql-queued', label: 'Waiting the longest', code: "select job, queued from runs where state = 'queued' order by queued" },
        ] },
    ] },
];
function Queries() {
    var language = React.useState('jq');
    var chosen = React.useState('jq-failed');
    var source = React.useState(tabs[0].groups[0].examples[0].code);
    return h(S.FoldingRail, {
        title: 'Examples',
        className: 'min-h-0 flex-1',
        rail: h(S.ExampleList, {
            tabs: tabs,
            tab: language[0],
            onTabChange: function (tab) { language[1](tab === 'sql' ? 'sql' : 'jq') },
            chosen: chosen[0],
            onSelect: function (example, tab) {
                chosen[1](example.id);
                source[1](example.code || '');
                if (tab) language[1](tab.id === 'sql' ? 'sql' : 'jq');
            },
        }),
    },
        h(S.Section, {
            title: 'Query', meta: language[0] === 'sql' ? 'SQL' : 'jq', variant: 'boxed', flush: true, fill: true, className: 'min-h-0 flex-1',
            actions: h(S.Button, { size: 'sm' }, h(S.Icons.Play, { 'aria-hidden': true }), 'Run'),
        }, h(S.CodeEditor, { label: 'Query', value: source[0], onValueChange: source[1], language: language[0], variant: 'pane', className: 'h-full' })))
}
render(h(S.Stack, { gap: 'none', className: 'h-[440px]' }, h(Queries)))`,
    },
    {
        name: 'ExampleList',
        module: 'ExampleList',
        group: 'Code and documents',
        height: 488,
        shows: 'Runnable jq queries under the headings Runs and Steps in a boxed section, each with its source in the code face, the one in use marked.',
        preview: `
var groups = [
    { title: 'Runs', note: 'Over the last run of every job.', examples: [
        { id: 'jq-failed', label: 'Failed runs', code: '.runs[] | select(.state == "failed")' },
        { id: 'jq-slow', label: 'Slowest first', code: '.runs | sort_by(-.seconds) | .[:5]' },
        { id: 'jq-by-job', label: 'Count by job', code: '.runs | group_by(.job) | map({job: .[0].job, runs: length})' },
    ] },
    { title: 'Steps', examples: [
        { id: 'jq-steps', label: 'Steps that failed', code: '.runs[].steps[] | select(.state == "failed") | .name', description: 'Fetch, transform, validate, upload or notify, wherever a run stopped.' },
        { id: 'jq-skipped', label: 'Skipped steps', code: '[.runs[].steps[] | select(.state == "skipped")] | length' },
    ] },
];
function List() {
    var chosen = React.useState('jq-failed');
    return h(S.Section, { title: 'Examples', variant: 'boxed', flush: true, className: 'w-72' },
        h(S.ExampleList, { groups: groups, chosen: chosen[0], onSelect: function (example) { chosen[1](example.id) } }))
}
render(h(List))`,
    },
    {
        name: 'DetailPane',
        module: 'DetailPane',
        group: 'Layout',
        height: 552,
        shows: "A failed run's detail in the side panel at a page's right edge: its facts, its steps as a timeline, and Run again and Edit the job at the end.",
        icons: ['Pencil'],
        preview: `
var pane = h(S.DetailPane, {
    sections: [
        { id: 'run', title: 'Run', facts: [
            { term: 'Job', value: 'nightly-export', code: true },
            { term: 'State', value: h(S.StatusChip, { status: 'failed' }) },
            { term: 'Started by', value: 'scheduler' },
            { term: 'Started', value: 'Today, 02:00' },
        ] },
        { id: 'steps', title: 'Steps', content: h(S.Timeline, { events: [
            { id: 'fetch', title: 'fetch', at: '02:00:05', tone: 'succeeded' },
            { id: 'transform', title: 'transform', at: '02:00:06', tone: 'succeeded' },
            { id: 'validate', title: 'validate', at: '02:00:08', detail: '37 rows rejected', tone: 'failed' },
            { id: 'upload', title: 'upload', detail: 'skipped', tone: 'skipped' },
        ] }) },
    ],
    actions: [
        h(S.Button, { key: 'again', size: 'sm' }, 'Run again'),
        h(S.Button, { key: 'edit', variant: 'ghost', size: 'sm' }, h(S.Icons.Pencil, { 'aria-hidden': true }), 'Edit the job'),
    ],
});
render(h(S.Row, { gap: 'none', align: 'stretch', justify: 'end', className: 'h-[520px] rounded-surface border border-border' },
    h(S.SidePanel, { tabs: [{ id: 'details', label: 'Details', content: pane }] })))`,
    },
    {
        name: 'Inspector',
        module: 'Inspector',
        group: 'Scene editor',
        height: 752,
        shows: "The lighthouse's inspector beside a scene: its transform as vectors, the beam light's type, color, intensity, range and cookie texture, the audio source and beam sweep folded, Add component, and the environment's skybox picked by picture.",
        icons: ['Move3d', 'Lightbulb', 'AudioLines', 'FileCode', 'Cloud', 'Plus', 'RotateCcw', 'Copy', 'Trash2'],
        preview: `
function noop() {}
var menu = [
    { id: 'reset', label: 'Reset', icon: h(S.Icons.RotateCcw, { 'aria-hidden': true }), onSelect: noop },
    { id: 'copy', label: 'Copy values', icon: h(S.Icons.Copy, { 'aria-hidden': true }), onSelect: noop },
    { id: 'line', separator: true },
    { id: 'remove', label: 'Remove', icon: h(S.Icons.Trash2, { 'aria-hidden': true }), destructive: true, onSelect: noop },
];
function sky(stops) {
    var marks = stops.map(function (color, at) { return '<stop offset="' + at / (stops.length - 1) + '" stop-color="' + color + '"/>' }).join('');
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120" width="320" height="240"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1">' + marks + '</linearGradient></defs><rect width="160" height="120" fill="url(#s)"/></svg>';
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}
var skies = [
    { value: 'dusk', label: 'Dusk', image: sky(['#2b3a67', '#c96f53', '#f2b36b']) },
    { value: 'clear', label: 'Clear', image: sky(['#5ea7e0', '#cfe8f7']) },
    { value: 'overcast', label: 'Overcast', image: sky(['#7d8790', '#c3c9ce']) },
    { value: 'night', label: 'Night', image: sky(['#060b16', '#1b2a44']) },
];
var references = [
    { id: 'beam_cookie', label: 'beam_cookie', kind: 'texture' },
    { id: 'ripple', label: 'ripple', kind: 'texture' },
    { id: 'foghorn', label: 'foghorn', kind: 'audio' },
    { id: 'gulls', label: 'gulls', kind: 'audio' },
    { id: 'beam.lua', label: 'beam.lua', kind: 'script' },
    { id: 'buoy_bob.lua', label: 'buoy_bob.lua', kind: 'script' },
];
var fileKinds = { texture: 'image', audio: 'audio', script: 'script' };
function referenceIcon(reference) { return h(S.FileTypeIcon, { kind: fileKinds[reference.kind] || 'other' }) }
function known(id) { return references.filter(function (r) { return r.id === id })[0] || null }
function ReferenceRow(props) {
    return h(S.PropertyRow, { label: props.label, htmlFor: props.id },
        h(S.ReferenceField, { id: props.id, label: props.label, accept: [props.accept], options: references, defaultValue: known(props.start), renderIcon: referenceIcon }))
}
function AddComponent() {
    var open = React.useState(false);
    return h(S.Popover, { open: open[0], onOpenChange: open[1] },
        h(S.PopoverTrigger, { render: h(S.Button, { variant: 'outline', size: 'xs' }, h(S.Icons.Plus, { 'aria-hidden': true }), 'Add component') }),
        h(S.PopoverContent, { align: 'start', className: 'w-auto p-0' },
            h(S.CapabilityPicker, {
                items: [
                    { code: 'light', name: 'Light', group: 'Rendering', capabilities: ['visible'] },
                    { code: 'audio-source', name: 'Audio source', group: 'Audio', capabilities: ['audible'] },
                    { code: 'collider', name: 'Collider', group: 'Physics', capabilities: ['physical'] },
                ],
                capabilities: [{ id: 'visible', label: 'Visible' }, { id: 'audible', label: 'Audible' }, { id: 'physical', label: 'Physical' }],
                onSelect: function () { open[1](false) },
            })))
}
function Lighthouse() {
    var type = React.useState('spot');
    var intensity = React.useState(2.4);
    var fog = React.useState(0.24);
    return h(S.Inspector, { title: 'Lighthouse', code: 'lighthouse', resizable: false },
        h(S.ComponentSection, { title: 'Transform', icon: h(S.Icons.Move3d, { 'aria-hidden': true }), menu: menu },
            h(S.PropertyGroup, null,
                h(S.PropertyRow, { label: 'Position', htmlFor: 'hand-position' }, h(S.VectorField, { id: 'hand-position', label: 'Position', size: 'sm', defaultValue: [12.4, 0, -3.75] })),
                h(S.PropertyRow, { label: 'Rotation', htmlFor: 'hand-rotation' }, h(S.VectorField, { id: 'hand-rotation', label: 'Rotation', size: 'sm', step: 1, defaultValue: [0, 35, 0] })),
                h(S.PropertyRow, { label: 'Scale', htmlFor: 'hand-scale' }, h(S.VectorField, { id: 'hand-scale', label: 'Scale', size: 'sm', defaultValue: [1, 1, 1] })))),
        h(S.ComponentSection, { title: 'Beam light', icon: h(S.Icons.Lightbulb, { 'aria-hidden': true }), defaultEnabled: true, menu: menu },
            h(S.PropertyGroup, null,
                h(S.PropertyRow, { label: 'Type', htmlFor: 'hand-type' },
                    h(S.NativeSelect, { id: 'hand-type', size: 'sm', value: type[0], onChange: function (event) { type[1](event.target.value) } },
                        h(S.NativeSelectOption, { value: 'spot' }, 'Spot'),
                        h(S.NativeSelectOption, { value: 'point' }, 'Point'),
                        h(S.NativeSelectOption, { value: 'directional' }, 'Directional'))),
                h(S.PropertyRow, { label: 'Color', htmlFor: 'hand-color' }, h(S.ColorField, { id: 'hand-color', label: 'Color', bare: true, alpha: true, size: 'sm', required: true, defaultValue: '#ffd166ff' })),
                h(S.PropertyRow, { label: 'Intensity', htmlFor: 'hand-intensity-value' },
                    h(S.SliderField, { id: 'hand-intensity', label: 'Intensity', inline: true, editable: true, size: 'sm', max: 8, step: 0.1, value: intensity[0], onValueChange: intensity[1] })),
                h(S.PropertyRow, { label: 'Range', htmlFor: 'hand-range' }, h(S.NumberField, { id: 'hand-range', label: 'Range', bare: true, scrub: true, size: 'sm', min: 0, max: 500, suffix: 'm', defaultValue: 140 })),
                h(ReferenceRow, { id: 'hand-cookie', label: 'Cookie', accept: 'texture', start: 'beam_cookie' }))),
        h(S.ComponentSection, { title: 'Audio source', icon: h(S.Icons.AudioLines, { 'aria-hidden': true }), defaultOpen: false, defaultEnabled: true, menu: menu },
            h(S.PropertyGroup, null, h(ReferenceRow, { id: 'hand-clip', label: 'Clip', accept: 'audio', start: 'foghorn' }))),
        h(S.ComponentSection, { title: 'Beam sweep', icon: h(S.Icons.FileCode, { 'aria-hidden': true }), defaultOpen: false, defaultEnabled: false, menu: menu },
            h(S.PropertyGroup, null, h(ReferenceRow, { id: 'hand-script', label: 'Script', accept: 'script', start: 'beam.lua' }))),
        h(AddComponent),
        h(S.ComponentSection, { title: 'Environment', icon: h(S.Icons.Cloud, { 'aria-hidden': true }) },
            h(S.PropertyGroup, null,
                h(S.PropertyRow, { label: 'Skybox' }, h(S.SwatchPicker, { label: 'Skybox', size: 'sm', defaultValue: 'dusk', options: skies })),
                h(S.PropertyRow, { label: 'Ambient', htmlFor: 'hand-ambient' }, h(S.ColorField, { id: 'hand-ambient', label: 'Ambient', bare: true, alpha: true, size: 'sm', required: true, defaultValue: '#385978ff' })),
                h(S.PropertyRow, { label: 'Fog', htmlFor: 'hand-fog-value' },
                    h(S.SliderField, { id: 'hand-fog', label: 'Fog', inline: true, editable: true, size: 'sm', max: 1, step: 0.01, value: fog[0], onValueChange: fog[1] })),
                h(S.PropertyRow, { label: 'Gravity', htmlFor: 'hand-gravity' }, h(S.VectorField, { id: 'hand-gravity', label: 'Gravity', size: 'sm', defaultValue: [0, -9.81, 0] })))))
}
render(h('div', { className: 'flex h-[720px]' }, h(Lighthouse)))`,
    },
    {
        name: 'WindowedPane',
        module: 'WindowedPane',
        group: 'Layout',
        height: 508,
        shows: "A job's file in a pane, closed, its expand button (WindowedPaneButton) set beside the code's copy button in a head row over the code.",
        preview: `
var config = [
    'job: import-orders',
    'schedule: "0 2 * * *"',
    'steps:',
    '  fetch:',
    '    uses: http.get',
    '    with: { url: https://files.example.org/orders-2026-10.csv }',
    '  transform:',
    '    uses: rows.map',
    '    with: { script: orders.jq }',
    '  validate:',
    '    uses: rows.check',
    '    with: { rules: orders, on_invalid: fail }',
    '  upload:',
    '    uses: store.put',
    '    with: { bucket: harbor-orders }',
    '  notify:',
    '    uses: chat.post',
    '    with: { channel: "#harbor", on: [failed] }',
    '',
].join('\\n');
render(h(S.TooltipProvider, null, h(S.WindowedPane, { title: 'fetch output', button: 'none' },
    h(S.Code, { language: 'yaml', value: config, header: true, actions: h(S.WindowedPaneButton) }))))`,
    },
    {
        name: 'DetailSheet',
        module: 'DetailSheet',
        group: 'Overlays',
        height: 680,
        shows: "A failed run's sheet open from the right over its list: its code over its title, its kind, state and project as chips beside Open the full page and the request, its facts and steps, and Run again at the foot.",
        icons: ['ArrowUpRight', 'RotateCcw'],
        preview: `
var steps = [
    { step: 'fetch', state: 'succeeded', duration: '0.8s', records: '12,480' },
    { step: 'transform', state: 'succeeded', duration: '2.1s', records: '12,480' },
    { step: 'validate', state: 'succeeded', duration: '0.4s', records: '12,471' },
    { step: 'upload', state: 'failed', duration: '0.3s', records: '0' },
    { step: 'notify', state: 'skipped', duration: '', records: '' },
];
var columns = [
    { id: 'step', header: 'Step', width: 'minmax(8rem,1fr)', cell: function (r) { return h('span', { className: 'font-mono' }, r.step) } },
    { id: 'state', header: 'State', width: '7rem', cell: function (r) { return h(S.StatusChip, { status: r.state }) } },
    { id: 'duration', header: 'Took', width: '5rem', align: 'end', cell: function (r) { return r.duration } },
    { id: 'records', header: 'Records', width: '6rem', align: 'end', cell: function (r) { return r.records } },
];
function RunSheet() {
    var open = React.useState(true);
    return h(S.TooltipProvider, null,
        h(S.Button, { variant: 'outline', onClick: function () { open[1](true) } }, 'Open the run'),
        h(S.DetailSheet, {
            open: open[0],
            onOpenChange: open[1],
            code: '01a1a5c6',
            title: 'nightly-export',
            chips: [
                h(S.Badge, { key: 'k', kind: 'teal' }, 'Scheduled'),
                h(S.StatusChip, { key: 's', status: 'failed' }),
                h(S.Badge, { key: 'p', variant: 'outline' }, 'harbor'),
            ],
            actions: [
                h(S.Button, { key: 'page', size: 'sm', variant: 'outline', render: h('a', { href: '#' }) }, 'Open the full page', h(S.Icons.ArrowUpRight, { 'data-icon': 'inline-end', 'aria-hidden': true })),
                h(S.ApiLink, { key: 'api', path: '/api/runs/01a1a5c6' }),
            ],
            foot: h(S.Button, { size: 'sm' }, h(S.Icons.RotateCcw, { 'aria-hidden': true }), 'Run again'),
        },
            h(S.Section, { title: 'Run', description: 'What the scheduler started and how far it came before upload was refused.' },
                h(S.DescriptionList, { layout: 'stacked', columns: 2, items: [
                    { term: 'Started', value: 'Nov 4, 02:00:04' },
                    { term: 'Took', value: '3.6s' },
                    { term: 'Started by', value: 'schedule' },
                    { term: 'Worker', value: 'worker-3', code: true },
                ] })),
            h(S.Section, { variant: 'flat', title: 'Steps', meta: '5' },
                h(S.DataTable, { variant: 'list', columns: columns, rows: steps, rowKey: function (r) { return r.step } }))))
}
render(h(RunSheet))`,
    },
]
