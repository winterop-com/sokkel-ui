/** The design system's parts from docs/components.md's Data display, MetaLine to VideoFollow. */
import type { Part } from '../parts'

const STATES = ['succeeded', 'failed', 'running', 'queued', 'waiting', 'pending', 'cancelled', 'skipped', 'completed_with_errors']

/** A head and shoulders on a ground of its own, as a data URI: a person's picture with nothing fetched. */
const PORTRAIT = `
function portrait(ground, hair, skin, top) {
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
        '<rect width="64" height="64" fill="' + ground + '"/>' +
        '<path d="M10 64c0-11 9-17 22-17s22 6 22 17z" fill="' + top + '"/>' +
        '<circle cx="32" cy="30" r="12" fill="' + skin + '"/>' +
        '<path d="M19 29c-1-10 5-16 13-16s14 6 13 16c-4-3-8-6-13-6s-9 3-13 6z" fill="' + hair + '"/></svg>';
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}`

/** The street the camera parts are drawn over: two walkers and a vehicle four seconds in, and the finder's boxes on them. */
const STREET = `
var street = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="640" height="360">' +
    '<rect width="640" height="360" fill="#c9d6de"/>' +
    '<path d="M0 60h120v178H0zM140 30h150v208H140zM310 80h110v158H310z" fill="#8d9fab"/>' +
    '<path d="M430 140l160 0 10 88H420z" fill="#6f8796"/>' +
    '<rect y="210" width="640" height="18" fill="#a9b8c1"/>' +
    '<rect y="228" width="640" height="80" fill="#55656f"/>' +
    '<path d="M0 268h60M100 268h60M200 268h60M300 268h60M400 268h60M500 268h60M600 268h40" stroke="#d9e1e6" stroke-width="4"/>' +
    '<rect y="308" width="640" height="52" fill="#a9b8c1"/>' +
    '<g fill="#2f3b43"><circle cx="213" cy="160" r="9"/><rect x="203" y="171" width="20" height="67" rx="8"/><circle cx="452" cy="180" r="8"/><rect x="443" y="190" width="18" height="62" rx="8"/></g>' +
    '<rect x="252" y="240" width="106" height="36" rx="8" fill="#3d6b8f"/><path d="M272 240l12-12h44l14 12z" fill="#3d6b8f"/>' +
    '<g fill="#1f272d"><circle cx="276" cy="278" r="8"/><circle cx="334" cy="278" r="8"/></g></svg>');

// What the finder saw, a sample every quarter second, each box a share of the picture (640 by 360).
function sampled(from, to, box, skip) {
    var samples = [];
    for (var t = from; t <= to; t += 0.25) {
        if (skip !== undefined && skip(t)) continue;
        var b = box(t);
        samples.push({ t: t, x: b.x / 640, y: b.y / 360, w: b.w / 640, h: b.h / 360, confidence: 0.9 });
    }
    return samples;
}
var detections = [
    { id: 'p-17', label: 'person', samples: sampled(0, 11.75, function (t) { return { x: 40 + 40 * t, y: 150, w: 26, h: 88 } }) },
    { id: 'p-23', label: 'person', affiliation: 'unknown', samples: sampled(0, 11.75, function (t) { return { x: 560 - 30 * t, y: 171, w: 24, h: 81 } }, function (t) { return t > 4.6 && t < 5.9 }) },
    { id: 'v-4', label: 'vehicle', affiliation: 'neutral', samples: sampled(1.25, 7, function (t) { return { x: -110 + 90 * t, y: 228, w: 110, h: 56 } }) },
];`

/** The harbor watch's tracks, as the tracking stories hold them, heard from their lag before the watch's now. */
const WATCH = `
var NOW = Date.UTC(2026, 10, 20, 14, 30);
function scene(sky, sea, body) {
    return 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="' + sky + '"/><rect y="180" width="400" height="120" fill="' + sea + '"/>' + body + '</svg>');
}
var LIGHTHOUSE = scene('#bfe0ef', '#3d8fb0', '<path d="M0 160l70-20 60 20v140H0z" fill="#4f6b52"/><rect x="40" y="70" width="18" height="80" fill="#f1f1f1"/><path d="M36 70h26l-13-14z" fill="#c4484f"/>');
var HARBOR_DUSK = scene('#f2a86b', '#355070', '<circle cx="290" cy="150" r="36" fill="#fde4a6"/><path d="M60 230h70l-8 12H68z" fill="#1d2b3d"/><path d="M92 230v-34l22 30z" fill="#e8e1d5"/>');
var TASKED = { label: 'Tasked', tone: 'info' };
var TRACKS = [
    { id: 'pilot-2', name: 'Pilot 2', kind: 'vessel', affiliation: 'friend', heading: 250, speed: 14, lag: 1000 },
    { id: 'patrol-7', name: 'Patrol 7', kind: 'vessel', affiliation: 'friend', heading: 20, speed: 22, lag: 2000, states: [TASKED] },
    { id: 'tug-ada', name: 'Tug Ada', kind: 'vessel', affiliation: 'friend', heading: 300, speed: 8, lag: 12000 },
    { id: 'survey-1', name: 'Survey 1', kind: 'aircraft', affiliation: 'friend', heading: 0, speed: 180, lag: 3000, states: ['Simulated'] },
    { id: 'shore-3', name: 'Shore unit 3', kind: 'vehicle', affiliation: 'friend', heading: 80, speed: 30, lag: 45000 },
    { id: 'radar-harbor', name: 'Harbor radar', kind: 'sensor', affiliation: 'friend', lag: 500, thumbnail: LIGHTHOUSE },
    { id: 'contact-14', name: 'Contact 14', kind: 'vessel', affiliation: 'hostile', heading: 110, speed: 16, lag: 4000, states: [TASKED] },
    { id: 'ferry-juniper', name: 'Ferry Juniper', kind: 'vessel', affiliation: 'neutral', heading: 200, speed: 20, lag: 30000, thumbnail: HARBOR_DUSK },
    { id: 'cargo-larkspur', name: 'Cargo Larkspur', kind: 'vessel', affiliation: 'neutral', heading: 290, speed: 12, lag: 180000 },
    { id: 'flight-312', name: 'Flight 312', kind: 'aircraft', affiliation: 'neutral', heading: 15, speed: 420, lag: 2000 },
    { id: 'contact-9', name: 'Contact 9', kind: 'vessel', affiliation: 'unknown', heading: 140, speed: 10, lag: 540000 },
    { id: 'track-21', name: 'Track 21', kind: 'aircraft', affiliation: 'unknown', heading: 60, speed: 260, lag: 20000, states: ['Simulated'] },
    { id: 'new-33', name: 'New 33', kind: 'vessel', affiliation: 'pending', heading: 330, speed: 9, lag: 6000 },
];
function track(id) { return TRACKS.filter(function (t) { return t.id === id })[0] }
// Speed and heading as one quiet line, such as 16 kn, heading 110.
function motionOf(t) {
    if (t.speed === undefined) return undefined;
    return t.speed + ' kn' + (t.heading === undefined ? '' : ' \\u00b7 ' + String(t.heading).padStart(3, '0') + '\\u00b0');
}`

export const parts: Part[] = [
    {
        name: 'MetaLine',
        module: 'MetaLine',
        group: 'Data',
        height: 168,
        shows: 'Facts under a title, small and quiet and joined by a middle dot, and the same line at the text size and strong.',
        preview: `
render(h('div', { className: 'grid max-w-sm gap-4' },
    h('div', { className: 'grid gap-1' },
        h('p', { className: 'text-sm font-medium' }, 'Coastline, morning to evening'),
        h(S.MetaLine, { items: ['margaret', '1:36', '2.4k views'] })),
    h(S.MetaLine, { size: 'sm', items: ['harbor', 'nightly-export', '14 runs'] }),
    h(S.MetaLine, { size: 'sm', tone: 'strong', items: ['18,402 views', '3 days ago'] })))`,
    },
    {
        name: 'Money',
        module: 'Money',
        group: 'Data',
        height: 304,
        shows: 'A sum, a negative one and a change with its sign, then plans whose lowered price strikes through the one it replaces.',
        preview: `
render(h('div', { className: 'grid max-w-sm gap-4' },
    h('div', { className: 'grid gap-2' },
        h(S.Money, { value: 124950, currency: 'USD' }),
        h(S.Money, { value: -2500, currency: 'USD' }),
        h(S.Money, { value: 400, currency: 'USD', sign: 'always' })),
    h('div', null,
        h(S.ListRow, { title: 'Starter', detail: 'One project, nightly runs', aside: h(S.Money, { value: 1900, currency: 'USD' }) }),
        h(S.ListRow, { title: 'Team', detail: 'Five projects, hourly runs', aside: h(S.Money, { value: 7200, was: 9000, currency: 'USD' }) }),
        h(S.ListRow, { title: 'Workspace', detail: 'Every project, runs on demand', aside: h(S.Money, { value: 21000, was: 24000, currency: 'USD', trim: true }) }))))`,
    },
    {
        name: 'PersonAvatar',
        module: 'PersonAvatar',
        group: 'Status',
        height: 112,
        shows: 'Four people in their colors at growing sizes, three with their presence.',
        preview: `
render(h('div', { className: 'flex flex-wrap items-center gap-4' },
    h(S.PersonAvatar, { name: 'ada', color: 'blue', size: 'sm', presence: 'active' }),
    h(S.PersonAvatar, { name: 'grace', color: 'violet', size: 'md', presence: 'away' }),
    h(S.PersonAvatar, { name: 'linus', color: 'green', size: 'lg', presence: 'offline' }),
    h(S.PersonAvatar, { name: 'margaret', color: 'teal', size: 'xl', shape: 'square' })))`,
    },
    {
        name: 'PersonRow',
        module: 'PersonRow',
        group: 'Data',
        height: 192,
        shows: 'People by their username and email with their role at the end, two with a picture and one with their initial.',
        preview: `${PORTRAIT}
render(h('div', { className: 'grid max-w-md gap-4' },
    h(S.PersonRow, { name: 'ada', note: '(you)', image: portrait('#9ccad6', '#3b2a21', '#efc19e', '#e0a73a'), detail: 'ada@example.org', aside: 'Owner' }),
    h(S.PersonRow, { name: 'grace', image: portrait('#f3c8a4', '#231814', '#8a5739', '#2a8b82'), detail: 'grace@example.org', aside: 'Admin' }),
    h(S.PersonRow, { name: 'margaret', detail: 'margaret@example.org' })))`,
    },
    {
        name: 'PhoneNumber',
        module: 'PhoneNumber',
        group: 'Data',
        height: 152,
        shows: 'Numbers written as their countries write them, each a link that calls it, and one drawn plain.',
        preview: `
render(h('div', { className: 'grid justify-items-start gap-2' },
    h(S.PhoneNumber, { value: '+47 22 33 44 55' }),
    h(S.PhoneNumber, { value: '+1 (555) 010-0199' }),
    h(S.PhoneNumber, { value: '020 7946 0018' }),
    h(S.PhoneNumber, { value: '+47 22 33 44 55', plain: true })))`,
    },
    {
        name: 'PictureZones',
        module: 'PictureZones',
        group: 'Video and cameras',
        height: 432,
        shows: "A road, a gate line and a quay over a street camera's picture, with the finder's boxes; the picture is a drawn still, as a static page plays no video.",
        preview: `${STREET}
var zones = [
    { id: 'road', name: 'Road', kind: 'region', tone: 'warning', points: [[0, 0.63], [1, 0.63], [1, 0.85], [0, 0.85]] },
    { id: 'gate', name: 'Gate line', kind: 'line', tone: 'critical', points: [[0.5, 0.3], [0.5, 0.75]] },
    { id: 'quay', name: 'Quay', kind: 'region', points: [[0.68, 0.38], [0.9, 0.4], [0.92, 0.6], [0.7, 0.62]] },
];
render(h('div', { className: 'max-w-2xl' }, h(S.VideoPlayer, {
    poster: street,
    title: 'Street',
    picture: h(React.Fragment, null,
        h(S.PictureZones, { zones: zones }),
        h(S.DetectionOverlay, { detections: detections, time: 4 })),
})))`,
    },
    {
        name: 'PlaybackTimeline',
        module: 'PlaybackTimeline',
        group: 'Video and cameras',
        height: 160,
        shows: "The harbor watch's last six hours, live: the playhead at the live edge over a strip of how busy each ten minutes was.",
        preview: `
var NOW = Date.UTC(2026, 10, 20, 14, 30);
var HOUR = 3600000;
var activity = [];
for (var i = 0; i < 36; i += 1) activity.push(Math.round(14 + 9 * Math.sin(i / 3.2) + 6 * Math.sin(i / 1.3 + 1) + (i > 28 ? 8 : 0)));
function Watch() {
    var held = React.useState(null);
    return h(S.PlaybackTimeline, { label: 'Harbor watch', from: NOW - 6 * HOUR, to: NOW, value: held[0], onValueChange: held[1], activity: activity, timeZone: 'UTC' });
}
render(h(Watch))`,
    },
    {
        name: 'ProfileRow',
        module: 'ProfileRow',
        group: 'Data',
        height: 200,
        shows: 'People with their role under their name, linked to their own page, and a dot at the picture for whether each is around.',
        preview: `${PORTRAIT}
render(h('div', { className: 'grid gap-5' },
    h(S.ProfileRow, { name: 'Grace Holm', detail: 'Platform lead, harbor', image: portrait('#f3c8a4', '#231814', '#8a5739', '#2a8b82'), presence: 'active', href: '#' }),
    h(S.ProfileRow, { name: 'Linus Dahl', detail: 'Data engineer, juniper', color: 'green', presence: 'away', href: '#' }),
    h(S.ProfileRow, { name: 'Margaret Lund', detail: 'Product manager, larkspur', image: portrait('#c9c3e6', '#b8732e', '#f1c6a8', '#4b4f8a'), presence: 'offline', href: '#' })))`,
    },
    {
        name: 'RelativeTime',
        module: 'RelativeTime',
        group: 'Data',
        height: 320,
        shows: 'Times from under a minute to over a year ago, and two ahead, each in its largest whole unit, against a fixed now.',
        preview: `
var NOW = new Date('2026-11-04T14:02:00Z');
var MINUTE = 60000, HOUR = 60 * MINUTE, DAY = 24 * HOUR;
var distances = [20000, 3 * MINUTE, 2 * HOUR, DAY, 4 * DAY, 15 * DAY, 70 * DAY, 400 * DAY, -45 * MINUTE, -2 * DAY];
render(h('div', { className: 'grid justify-items-start gap-2' }, distances.map(function (ms) {
    return h(S.RelativeTime, { key: ms, date: new Date(NOW.getTime() - ms), now: NOW, timeZone: 'UTC' });
})))`,
    },
    {
        name: 'RunTimeline',
        module: 'RunTimeline',
        group: 'Data',
        height: 400,
        shows: "Four jobs' runs over thirty days around today, each a mark in its state's color, the ones to come hollow, and a line at now.",
        preview: `
var HOUR = 3600000, DAY = 24 * HOUR;
var NOW = Date.UTC(2026, 10, 14, 12, 0);
var from = NOW - 16 * DAY, to = NOW + 14 * DAY;
// A run each interval from the first to the last, failed or skipped at the indexes given, and scheduled once past now.
function runs(prefix, first, last, every, failed, skipped) {
    var made = [];
    for (var at = first, i = 0; at <= last; at += every, i += 1) {
        if (at < from - DAY) continue;
        made.push({ id: prefix + '-' + i, at: at, status: at > NOW ? undefined : failed.indexOf(i) >= 0 ? 'failed' : skipped.indexOf(i) >= 0 ? 'skipped' : 'succeeded' });
    }
    return made;
}
var lanes = [
    { id: 'nightly-export', name: 'nightly-export', detail: 'Every day at 02:00', runs: runs('export', Date.UTC(2026, 9, 1, 2), to, DAY, [20, 39], [31]) },
    { id: 'sync-inventory', name: 'sync-inventory', detail: 'Every 6 hours', runs: runs('sync', Date.UTC(2026, 9, 1, 0), to, 6 * HOUR, [150, 151, 170], [140]) },
    { id: 'rebuild-index', name: 'rebuild-index', detail: 'Paused', runs: runs('index', Date.UTC(2026, 9, 1, 4), NOW - 3 * DAY, 2 * DAY, [18], []) },
    { id: 'send-digest', name: 'send-digest', detail: 'Mondays at 08:00', runs: runs('digest', Date.UTC(2026, 9, 5, 8), to, 7 * DAY, [], []) },
    { id: 'running', name: 'Concurrency', detail: 'at most 2 at once', total: true, runs: [] },
];
render(h(S.RunTimeline, { lanes: lanes, from: from, to: to, now: NOW, timeZone: 'UTC' }))`,
    },
    {
        name: 'SelectionBar',
        module: 'SelectionBar',
        group: 'Data',
        height: 80,
        shows: "A list head's count of what is selected and its Clear button, then actions on the selection, the last of them pushed to the end.",
        icons: ['Download', 'FolderInput', 'Archive', 'Tag'],
        preview: `
function clear() {}
render(h('div', { className: 'flex min-h-8 max-w-xl items-center' }, h(S.SelectionBar, { count: 12, onClear: clear },
    h(S.Button, { variant: 'ghost', size: 'xs' }, h(S.Icons.Download, { 'aria-hidden': true }), 'Download'),
    h(S.Button, { variant: 'ghost', size: 'xs' }, h(S.Icons.FolderInput, { 'aria-hidden': true }), 'Move'),
    h('div', { className: 'ml-auto flex items-center gap-0.5' },
        h(S.IconButton, { label: 'Archive' }, h(S.Icons.Archive, { 'aria-hidden': true })),
        h(S.IconButton, { label: 'Label' }, h(S.Icons.Tag, { 'aria-hidden': true }))))))`,
    },
    {
        name: 'ServiceNotice',
        module: 'ServiceNotice',
        group: 'Status',
        height: 352,
        shows: 'Planned work between harbor and juniper, unfolded: what happens, the lines and stations it touches, and the links out.',
        preview: `
render(h('div', { className: 'max-w-2xl' }, h(S.ServiceNotice, {
    title: 'Harbor \\u2013 Juniper',
    kind: 'planned',
    from: '06.12 00:30',
    to: '08.12 05:00',
    updated: '28.11 14:02',
    lines: [{ code: 'H1', hue: 'blue', name: 'Harbor \\u2013 Larkspur' }, { code: 'J4', hue: 'green', name: 'Juniper \\u2013 Old town' }],
    stations: ['Harbor', 'North quay', 'Old town', 'Juniper'],
    links: [{ label: 'Tidevann trains', href: 'https://example.org/trains' }, { label: 'Tidevann buses', href: 'https://example.org/buses' }],
    defaultOpen: true,
}, 'The line between harbor and juniper is closed while the tracks are renewed. Buses run in its place.')))`,
    },
    {
        name: 'Stat',
        module: 'Stat',
        group: 'Data',
        height: 184,
        shows: 'Three figures as tiles: a count that rose, a rate that fell for the better, and a duration with its trend.',
        preview: `
render(h('div', { className: 'grid max-w-3xl grid-cols-3 gap-3' },
    h(S.Stat, { variant: 'tile', label: 'Runs today', value: '248', change: '+12%', good: true, note: 'vs yesterday' }),
    h(S.Stat, { variant: 'tile', label: 'Failure rate', value: '1.6', unit: '%', change: '-0.4%', good: true }),
    h(S.Stat, { variant: 'tile', label: 'Median duration', value: '42', unit: 's', trend: h(S.Sparkline, { values: [48, 46, 47, 44, 45, 43, 42], label: 'Median duration over seven days' }) })))`,
    },
    {
        name: 'StatusChip',
        module: 'StatusChip',
        group: 'Status',
        height: 72,
        shows: 'Every run state the library knows without being told.',
        preview: `
render(h('div', { className: 'flex flex-wrap items-center gap-2' }, ${JSON.stringify(STATES)}.map(function (s) { return h(S.StatusChip, { key: s, status: s }) })))`,
    },
    {
        name: 'StatusProvider',
        module: 'StatusProvider',
        group: 'Status',
        height: 136,
        shows: "An app's own service states, given once by a provider: the chips and the worker's ninety days drawn in them, a night of maintenance in its own color.",
        preview: `
var states = { operational: { color: 'good' }, degraded: { color: 'warning' }, outage: { color: 'critical' }, maintenance: { color: 'info' } };
var days = [];
for (var i = 0; i < 90; i += 1) {
    var offset = 89 - i;
    var date = new Date(Date.UTC(2026, 10, 8 - offset)).toISOString().slice(0, 10);
    days.push(offset === 40 ? { date: date, uptime: 0.9958, status: 'degraded', note: 'Jobs queued behind a stuck worker' }
        : offset === 15 ? { date: date, uptime: 1, status: 'maintenance', note: 'Planned maintenance of the worker' }
        : { date: date, uptime: 1, status: 'operational' });
}
render(h(S.StatusProvider, { statuses: states }, h('div', { className: 'grid max-w-2xl gap-3' },
    h('div', { className: 'flex flex-wrap gap-2' }, Object.keys(states).map(function (s) { return h(S.StatusChip, { key: s, status: s }) })),
    h(S.UptimeBar, { label: 'worker, the last 90 days', days: days }))))`,
    },
    {
        name: 'StatusWall',
        module: 'StatusWall',
        group: 'Wall screens',
        height: 280,
        shows: 'The services as tiles: up with a figure and its trend, degraded, down, and one not measured.',
        preview: `
render(h(S.StatusWall, { label: 'Services' },
    h(S.StatusTile, { name: 'api', status: 'up', value: '42', unit: 'ms', series: [48, 44, 46, 41, 43, 40, 42], seriesLabel: 'Response time' }),
    h(S.StatusTile, { name: 'worker', status: 'degraded', value: '1.2', unit: 's', detail: 'Queue backing up' }),
    h(S.StatusTile, { name: 'scheduler', status: 'down', detail: 'No heartbeat since 02:14' }),
    h(S.StatusTile, { name: 'example.org', status: 'unknown' })))`,
    },
    {
        name: 'StepIndicator',
        module: 'StepIndicator',
        group: 'Forms',
        height: 520,
        shows: "A new job's wizard open on its last step: the step indicator under the title with four steps done, the review, and Back and Create job in the footer.",
        preview: `
var steps = [
    { id: 'basics', label: 'Basics', description: 'A code and a name' },
    { id: 'source', label: 'Source', description: 'Where the rows come from' },
    { id: 'schedule', label: 'Schedule', description: 'When it runs' },
    { id: 'notify', label: 'Notify', description: 'Who hears of a run' },
    { id: 'review', label: 'Review', description: 'Everything chosen' },
];
function NewJob() {
    var current = React.useState(4);
    var open = React.useState(true);
    return h(S.WizardDialog, {
        open: open[0],
        onOpenChange: open[1],
        title: 'New job in harbor',
        steps: steps,
        current: current[0],
        onCurrentChange: current[1],
        finish: { label: 'Create job', onFinish: function () { open[1](false) } },
    }, h(S.DescriptionList, { items: [
        { term: 'Code', value: 'sync-inventory', code: true },
        { term: 'Name', value: 'Sync inventory' },
        { term: 'Source', value: 'Fetch over HTTP' },
        { term: 'Address', value: 'https://api.example.org/stock', code: true },
        { term: 'Schedule', value: '0 */4 * * *', code: true },
        { term: 'Notify', value: 'on failure' },
    ] }));
}
render(h(NewJob))`,
    },
    {
        name: 'TagChips',
        module: 'TagChips',
        group: 'Status',
        height: 104,
        shows: 'The same tags in a wide room and in a narrow one, where a +N chip stands for the rest.',
        preview: `
var tags = ['nightly', 'export', 'harbor', 'orders', 'critical-path'];
render(h('div', { className: 'grid gap-3' },
    h('div', { className: 'max-w-md' }, h(S.TagChips, { tags: tags })),
    h('div', { className: 'max-w-40' }, h(S.TagChips, { tags: tags }))))`,
    },
    {
        name: 'TaskCard',
        module: 'TaskCard',
        group: 'Tracking',
        height: 192,
        shows: 'A task under way: Patrol 7 following Contact 14 for eighteen minutes, its facts, and Edit, Complete and Cancel at its foot.',
        icons: ['Pencil', 'Check', 'X'],
        preview: `${WATCH}
function end(id) {
    var t = track(id);
    return { name: t.name, glyph: h(S.TrackGlyph, { kind: t.kind, affiliation: t.affiliation, heading: t.heading }) };
}
function Task() {
    var state = React.useState('executing');
    var open = state[0] === 'executing';
    return h(S.TaskCard, {
        title: 'Follow',
        code: 'task-41',
        state: state[0],
        startedAt: NOW - 18 * 60000,
        now: NOW,
        from: end('patrol-7'),
        to: end('contact-14'),
        facts: [{ term: 'Priority', value: 'High' }, { term: 'Set by', value: 'ada' }],
        actions: open ? [
            { label: 'Edit', icon: h(S.Icons.Pencil), onSelect: function () {} },
            { label: 'Complete', icon: h(S.Icons.Check), primary: true, onSelect: function () { state[1]('done') } },
            { label: 'Cancel', icon: h(S.Icons.X), destructive: true, confirm: { question: 'Cancel Follow task-41?', detail: 'The task stops and is marked failed.' }, onSelect: function () { state[1]('failed') } },
        ] : undefined,
    });
}
render(h('div', { className: 'max-w-md' }, h(Task)))`,
    },
    {
        name: 'TextLink',
        module: 'TextLink',
        group: 'Navigation',
        height: 240,
        shows: 'Links inside running text, underlined in the body ink, then the five variants side by side.',
        preview: `
render(h('div', { className: 'grid max-w-md gap-4 text-sm' },
    h('p', null,
        'The last run of nightly-export failed at the upload step. ',
        h(S.TextLink, { href: '#', variant: 'inline' }, 'Read its log'),
        ', or ',
        h(S.TextLink, { href: '#', variant: 'inline' }, 'open the job'),
        ' to change where it uploads.'),
    h('div', { className: 'grid gap-2' },
        h('span', null, 'Default: ', h(S.TextLink, { href: '#' }, 'sync-inventory')),
        h('span', null, 'Inline: ', h(S.TextLink, { href: '#', variant: 'inline' }, 'sync-inventory')),
        h('span', null, 'Data: ', h(S.TextLink, { href: '#', variant: 'data' }, 'sync-inventory')),
        h('span', null, 'Aside: ', h(S.TextLink, { href: '#', variant: 'aside' }, 'All jobs')),
        h('span', null, 'Quiet: ', h(S.TextLink, { href: '#', variant: 'quiet' }, 'sync-inventory')))))`,
    },
    {
        name: 'Timeline',
        module: 'Timeline',
        group: 'Data',
        height: 312,
        shows: "A run's steps on a rail, each dot in its state: two succeeded, validate failed, upload skipped and notify running.",
        preview: `
function step(name) { return h('span', { className: 'font-mono' }, name) }
render(h('div', { className: 'max-w-md' }, h(S.Timeline, { events: [
    { id: '1', title: step('fetch'), at: '14:02:11', detail: '2,184 rows from orders-2026-10.csv', tone: 'succeeded' },
    { id: '2', title: step('transform'), at: '14:02:12', detail: '2,184 rows mapped', tone: 'succeeded' },
    { id: '3', title: step('validate'), at: '14:02:13', detail: 'amount is not a number in 37 rows', tone: 'failed' },
    { id: '4', title: step('upload'), detail: 'skipped after a failure', tone: 'skipped' },
    { id: '5', title: step('notify'), at: 'now', detail: 'posting to #orders', tone: 'running' },
] })))`,
    },
    {
        name: 'TrackCard',
        module: 'TrackCard',
        group: 'Tracking',
        height: 120,
        shows: 'One contact: its glyph turned to its heading in the hostile color, its name and id, how fresh it is, its affiliation, state and motion.',
        preview: `${WATCH}
var contact = track('contact-14');
render(h('div', { className: 'max-w-sm' }, h(S.TrackCard, {
    name: contact.name,
    code: contact.id,
    kind: contact.kind,
    affiliation: contact.affiliation,
    heading: contact.heading,
    states: contact.states,
    detail: motionOf(contact),
    updatedAt: NOW - contact.lag,
    now: NOW,
})))`,
    },
    {
        name: 'TrackGlyph',
        module: 'TrackGlyph',
        group: 'Tracking',
        height: 216,
        shows: "Every kind's glyph in every affiliation's color, as a map draws them, each with its label.",
        helpers: { module: 'lib/tracks', names: ['TRACK_AFFILIATIONS', 'TRACK_KINDS'] },
        preview: `
render(h('div', { className: 'grid gap-4' }, S.TRACK_AFFILIATIONS.map(function (affiliation) {
    return h('div', { key: affiliation, className: 'flex flex-wrap items-center gap-6' }, S.TRACK_KINDS.map(function (kind) {
        return h(S.TrackGlyph, { key: kind, kind: kind, affiliation: affiliation, size: 'lg', heading: kind === 'aircraft' ? 45 : undefined, label: true });
    }));
})))`,
    },
    {
        name: 'TrackRoster',
        module: 'TrackRoster',
        group: 'Tracking',
        height: 648,
        shows: "The harbor watch's tracks under their affiliations, each head with its count folding its group, and a search, filters and a sort menu in the bar.",
        preview: `${WATCH}
var tracks = TRACKS.map(function (t) {
    return { id: t.id, name: t.name, kind: t.kind, affiliation: t.affiliation, heading: t.heading, thumbnail: t.thumbnail, states: t.states, detail: motionOf(t), updatedAt: NOW - t.lag };
});
function Roster() {
    var selected = React.useState(null);
    return h(S.TrackRoster, { className: 'h-full', tracks: tracks, now: NOW, selected: selected[0], onSelect: selected[1] });
}
render(h('div', { className: 'h-[600px] max-w-sm' }, h(Roster)))`,
    },
    {
        name: 'Tree',
        module: 'Tree',
        group: 'Data',
        height: 384,
        shows: "Tidevann's projects and their jobs: harbor and juniper open, larkspur closed, sync-inventory in harbor chosen, and a menu on each row.",
        icons: ['Folder', 'FolderOpen', 'Workflow', 'Pencil', 'Trash2'],
        preview: `
function project(id, jobs) {
    return { id: id, label: id, meta: String(jobs.length), icon: S.Icons.Folder, openIcon: S.Icons.FolderOpen, children: jobs.map(function (job) {
        return { id: id + '/' + job, label: job, icon: S.Icons.Workflow };
    }) };
}
var projects = [
    project('harbor', ['nightly-export', 'rebuild-index', 'sync-inventory']),
    project('juniper', ['import-orders', 'nightly-export', 'send-digest']),
    project('larkspur', ['rebuild-index', 'sync-inventory']),
];
function Projects() {
    var chosen = React.useState(['harbor/sync-inventory']);
    return h(S.Section, { title: 'Projects', meta: '8 jobs', flush: true, className: 'max-w-sm' },
        h('div', { className: 'p-1' }, h(S.Tree, {
            label: 'Projects',
            nodes: projects,
            selected: chosen[0],
            onSelectedChange: chosen[1],
            defaultExpanded: ['harbor', 'juniper'],
            openOnChoose: true,
            actions: function () { return [
                { id: 'rename', label: 'Rename', icon: h(S.Icons.Pencil), onSelect: function () {} },
                { id: 'line', separator: true },
                { id: 'delete', label: 'Delete', icon: h(S.Icons.Trash2), destructive: true, onSelect: function () {} },
            ] },
        })));
}
render(h(Projects))`,
    },
    {
        name: 'UptimeBar',
        module: 'UptimeBar',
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
        name: 'VideoFollow',
        module: 'VideoFollow',
        group: 'Video and cameras',
        height: 432,
        shows: "A street camera's view kept on one walker four seconds in, its banner saying what is followed with a button to let it go; the picture is a drawn still, as a static page plays no video.",
        preview: `${STREET}
function Follow() {
    var followed = React.useState('p-23');
    var detection = detections.filter(function (d) { return d.id === followed[0] })[0];
    return h(S.VideoPlayer, {
        poster: street,
        title: 'Street',
        picture: h(S.DetectionOverlay, { detections: detections, time: 4, ids: true, selected: followed[0], onSelect: followed[1] }),
        overlay: detection === undefined ? undefined : h(S.VideoFollow, { detection: detection, time: 4, onRelease: function () { followed[1](undefined) } }),
    });
}
render(h('div', { className: 'max-w-2xl' }, h(Follow)))`,
    },
]
