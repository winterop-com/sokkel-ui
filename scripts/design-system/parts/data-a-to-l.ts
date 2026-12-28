/** The design system's parts from docs/components.md's Data display, ActivityList to ListRow. */
import type { Part } from '../parts'

/**
 * Preview code the camera parts share: `street(t)`, a drawn street at a moment of its twelve seconds
 * (two walkers crossing and a vehicle passing) as a data: URI, so no picture is fetched.
 */
const STREET = `
function walker(b) {
    var r = b.w * 0.38;
    return '<circle cx="' + (b.x + b.w / 2) + '" cy="' + (b.y + r) + '" r="' + r + '" fill="#3b4450"/>' +
        '<rect x="' + b.x + '" y="' + (b.y + 2 * r + 2) + '" width="' + b.w + '" height="' + (b.h - 2 * r - 2) + '" rx="' + (b.w / 2.5) + '" fill="#3b4450"/>';
}
function street(t) {
    var v = { x: -110 + 90 * t, y: 228, w: 110, h: 56 };
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">' +
        '<rect width="640" height="360" fill="#cdd4dc"/>' +
        '<rect x="0" y="40" width="150" height="196" fill="#aab4bf"/><rect x="170" y="86" width="130" height="150" fill="#b8c1ca"/>' +
        '<rect x="320" y="24" width="160" height="212" fill="#a3adb9"/><rect x="500" y="72" width="140" height="164" fill="#b4bdc7"/>' +
        '<rect y="236" width="640" height="22" fill="#9aa3ad"/><rect y="258" width="640" height="102" fill="#5f6873"/>' +
        '<line x1="0" y1="322" x2="640" y2="322" stroke="#d5dbe1" stroke-width="4" stroke-dasharray="36 28"/>' +
        walker({ x: 40 + 40 * t, y: 150, w: 26, h: 88 }) + walker({ x: 560 - 30 * t, y: 171, w: 24, h: 81 });
    if (t >= 1 && t <= 7.5) {
        svg += '<rect x="' + v.x + '" y="' + v.y + '" width="' + v.w + '" height="' + (v.h - 10) + '" rx="10" fill="#4a5561"/>' +
            '<rect x="' + (v.x + 18) + '" y="' + (v.y + 6) + '" width="' + (v.w - 40) + '" height="16" rx="4" fill="#cdd4dc"/>' +
            '<circle cx="' + (v.x + 24) + '" cy="' + (v.y + v.h - 10) + '" r="10" fill="#20262d"/>' +
            '<circle cx="' + (v.x + v.w - 24) + '" cy="' + (v.y + v.h - 10) + '" r="10" fill="#20262d"/>';
    }
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg + '</svg>');
}`

/**
 * Preview code the detection parts share: what a finder saw in the drawn street, sampled four times
 * a second, the second walker lost behind the vehicle for a moment.
 */
const DETECTIONS = `
function sampled(from, to, box, skip) {
    var samples = [];
    for (var t = from; t <= to; t += 0.25) {
        if (skip && skip(t)) continue;
        var b = box(t);
        samples.push({ t: t, x: b.x / 640, y: b.y / 360, w: b.w / 640, h: b.h / 360, confidence: Math.round((0.93 - 0.08 * Math.abs(Math.sin(t * 1.7))) * 100) / 100 });
    }
    return samples;
}
var detections = [
    { id: 'p-17', label: 'person', samples: sampled(0, 11.75, function (t) { return { x: 40 + 40 * t, y: 150, w: 26, h: 88 } }) },
    { id: 'p-23', label: 'person', affiliation: 'unknown', samples: sampled(0, 11.75, function (t) { return { x: 560 - 30 * t, y: 171, w: 24, h: 81 } }, function (t) { return t > 4.6 && t < 5.9 }) },
    { id: 'v-4', label: 'vehicle', affiliation: 'neutral', samples: sampled(1.25, 7, function (t) { return { x: -110 + 90 * t, y: 228, w: 110, h: 56 } }) },
];`

export const parts: Part[] = [
    {
        name: 'Chip',
        module: 'Chip',
        group: 'Status',
        height: 72,
        shows: 'Every tone, each with a value it would carry.',
        preview: `
var tones = [['neutral', 'draft'], ['good', 'healthy'], ['critical', 'blocked'], ['warning', 'slow'], ['info', 'new'], ['outline', 'nightly'], ['absent', 'none']];
render(h('div', { className: 'flex flex-wrap items-center gap-2' }, tones.map(function (t) { return h(S.Chip, { key: t[0], tone: t[0] }, t[1]) })))`,
    },
    {
        name: 'DescriptionList',
        module: 'DescriptionList',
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
        group: 'Data',
        height: 344,
        shows: 'A short listing of runs: the job in the code face, its state, who started it and how long it took, with a foot that counts the rows; and the same list in a narrow box, stacked as cards, the job the title with its state at the end of the title line and the rest as named lines under it.',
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
    { id: 'state', header: 'State', width: '9rem', stack: 'end', cell: function (r) { return h(S.StatusChip, { status: r.state }) } },
    { id: 'by', header: 'Started by', width: '8rem', cell: function (r) { return h('span', { className: 'text-muted-foreground' }, r.by) } },
    { id: 'took', header: 'Took', width: '6rem', align: 'end', cell: function (r) { return h('span', { className: 'tabular-nums' }, r.took) } },
];
render(h('div', { className: 'flex items-start gap-6' },
    h('div', { className: 'min-w-0 flex-1' }, h(S.DataTable, { variant: 'list', columns: columns, rows: runs, rowKey: function (r) { return r.id }, foot: '5 of 248' })),
    h('div', { className: 'w-72 shrink-0' }, h(S.DataTable, { variant: 'list', columns: columns, rows: runs.slice(0, 3), rowKey: function (r) { return r.id }, foot: '3 of 248' }))))`,
    },
    {
        name: 'DepartureBoard',
        module: 'DepartureBoard',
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
        name: 'AlertTicker',
        module: 'AlertTicker',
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
        name: 'ActivityList',
        module: 'ActivityList',
        group: 'Feedback',
        height: 600,
        shows: 'The bell open as a top bar carries it: three unread items today, each with its tone and a way to act, and three read ones from yesterday.',
        icons: ['CircleAlert', 'AtSign', 'TriangleAlert', 'Trash2', 'Play', 'CircleCheck'],
        preview: `
var I = S.Icons;
function job(code) { return h('span', { className: 'font-mono' }, code) }
var start = [
    { id: 'failed', group: 'Today', icon: h(I.CircleAlert), tone: 'critical', text: h(React.Fragment, null, job('nightly-export'), ' failed 3 runs in a row'), when: '2 hours ago', unread: true, action: { label: 'Open', href: '#' } },
    { id: 'mention', group: 'Today', icon: h(I.AtSign), tone: 'info', text: h(React.Fragment, null, 'grace mentioned you on ', job('sync-inventory')), when: '12 minutes ago', unread: true, action: { label: 'Reply', onClick: function () {} } },
    { id: 'slow', group: 'Today', icon: h(I.TriangleAlert), tone: 'warning', text: h(React.Fragment, null, job('import-orders'), ' took 3 times its usual 1m 12s'), when: '4 hours ago', unread: true },
    { id: 'deleted', group: 'Yesterday', icon: h(I.Trash2), tone: 'quiet', text: h(React.Fragment, null, 'You deleted ', job('send-digest')), when: 'Yesterday, 16:40', action: { label: 'Restore', onClick: function () {} } },
    { id: 'resumed', group: 'Yesterday', icon: h(I.Play), tone: 'quiet', text: h(React.Fragment, null, 'ada resumed ', job('rebuild-index')), when: 'Yesterday, 09:12' },
    { id: 'deploy', group: 'Yesterday', icon: h(I.CircleCheck), tone: 'good', text: 'linus deployed harbor 1.4.0', when: 'Yesterday, 08:30' },
];
function Activity() {
    var held = React.useState(start), items = held[0], setItems = held[1];
    return h('div', { className: 'flex justify-end' }, h(S.ActivityMenu, {
        items: items,
        defaultOpen: true,
        onRead: function (id) { setItems(items.map(function (item) { return item.id === id ? Object.assign({}, item, { unread: false }) : item })) },
        onReadAll: function () { setItems(items.map(function (item) { return Object.assign({}, item, { unread: false }) })) },
    }));
}
render(h(Activity))`,
    },
    {
        name: 'ApiLink',
        module: 'ApiLink',
        group: 'Data',
        height: 160,
        shows: 'The request behind a screen as a copyable chip, in each method: reads quiet, writes in the warning ink, a delete in the critical.',
        preview: `
render(h('div', { className: 'flex flex-col items-start gap-2' },
    h(S.ApiLink, { path: '/api/jobs' }),
    h(S.ApiLink, { method: 'POST', path: '/api/jobs/nightly-export/runs' }),
    h(S.ApiLink, { method: 'PATCH', path: '/api/jobs/sync-inventory' }),
    h(S.ApiLink, { method: 'DELETE', path: '/api/jobs/rebuild-index' })))`,
    },
    {
        name: 'BarList',
        module: 'BarList',
        group: 'Data',
        height: 176,
        shows: 'Where a failure most likely came from: labeled bars as shares, the likeliest in the accent, each written as a percent.',
        preview: `
render(h('div', { className: 'max-w-sm' }, h(S.BarList, { label: 'Likely cause', items: [
    { label: 'upload', value: 0.62, chosen: true },
    { label: 'validate', value: 0.21 },
    { label: 'transform', value: 0.09 },
    { label: 'fetch', value: 0.05 },
    { label: 'notify', value: 0.024 },
] })))`,
    },
    {
        name: 'CameraControl',
        module: 'CameraControl',
        group: 'Video and cameras',
        height: 200,
        shows: 'The controls of a camera that turns and zooms: the pad of eight directions, home, zoom in and out, and four presets with the camera at the gate.',
        preview: `
function noop() {}
render(h(S.CameraControl, { onMove: noop, onZoom: noop, onHome: noop, preset: 'gate', onPreset: noop, presets: [
    { id: 'gate', name: 'Gate' },
    { id: 'quay', name: 'Quay' },
    { id: 'road', name: 'Road' },
    { id: 'yard', name: 'Yard' },
] }))`,
    },
    {
        name: 'CameraWall',
        module: 'CameraWall',
        group: 'Video and cameras',
        height: 300,
        shows: 'Six cameras in every state (recording, one ringed for a look, live, connecting, offline), each feed a drawn still in place of the video a wall plays.',
        preview:
            STREET +
            `
render(h(S.CameraWall, { playing: false, min: 'md', cameras: [
    { id: 'harbor-gate', name: 'Harbor gate', state: 'recording', poster: street(4), detections: 3, alert: true },
    { id: 'harbor-quay', name: 'Harbor quay', state: 'live', poster: street(6) },
    { id: 'juniper-yard', name: 'Juniper yard', state: 'live', poster: street(9), detections: 1 },
    { id: 'juniper-dock', name: 'Juniper dock', state: 'connecting' },
    { id: 'larkspur-road', name: 'Larkspur road', state: 'offline' },
    { id: 'larkspur-lot', name: 'Larkspur lot', state: 'recording', poster: street(2) },
] }))`,
    },
    {
        name: 'CheckList',
        module: 'CheckList',
        group: 'Feedback',
        height: 450,
        shows: "A workspace's health checks: passing, a warning with its hint, workers nested under their group, and a failing scheduler with what to do.",
        preview: `
render(h('div', { className: 'max-w-xl' }, h(S.CheckList, { checks: [
    { name: 'Database', status: 'ok', detail: 'sqlite, 48 MB, schema current' },
    { name: 'Storage', status: 'ok', detail: 'bucket harbor-exports, 2.1 GB used' },
    { name: 'Workers', status: 'warn', detail: '3 running' },
    { name: 'worker-1', status: 'ok', detail: '1.4.0', group: 'Workers' },
    { name: 'worker-2', status: 'warn', detail: '1.3.0', hint: 'One version behind the api; redeploy it to update it.', group: 'Workers' },
    { name: 'worker-3', status: 'ok', detail: '1.4.0', group: 'Workers' },
    { name: 'Scheduler', status: 'fail', detail: 'last tick 14 minutes ago', hint: 'Restart the scheduler to resume schedules.' },
] })))`,
    },
    {
        name: 'ClipTimeline',
        module: 'ClipTimeline',
        group: 'Video and cameras',
        height: 300,
        shows: "A video editor's timeline: titles, video, an interview and ambience as tracks, clips in their colors with waveforms under the sound, and the playhead.",
        preview: `
function peaks(count, seed) {
    var out = [];
    for (var i = 0; i < count; i++) {
        var slow = 0.5 + 0.3 * Math.sin(i / (7 + seed) + seed), quick = 0.2 * Math.abs(Math.sin(i * (1.7 + seed / 10)));
        out.push(Math.min(Math.max(slow + quick - 0.1, 0.05), 1));
    }
    return out;
}
var tracks = [
    { id: 'titles', name: 'Titles', kind: 'title' },
    { id: 'video', name: 'Video', kind: 'video' },
    { id: 'voice', name: 'Interview', kind: 'audio' },
    { id: 'ambience', name: 'Ambience', kind: 'audio' },
];
var clips = [
    { id: 'opening', track: 'titles', start: 0, duration: 4, label: 'Opening title' },
    { id: 'lower-third', track: 'titles', start: 12, duration: 5, label: 'Lower third ada' },
    { id: 'harbor-wide', track: 'video', start: 0, duration: 8, inPoint: 2, sourceDuration: 20, label: 'harbor-wide' },
    { id: 'interview-ada', track: 'video', start: 8, duration: 18, inPoint: 5, sourceDuration: 40, label: 'interview-ada', color: 'teal' },
    { id: 'juniper-pier', track: 'video', start: 26, duration: 8, sourceDuration: 12, label: 'juniper-pier' },
    { id: 'larkspur-aerial', track: 'video', start: 36, duration: 14, sourceDuration: 30, label: 'larkspur-aerial', color: 'pink' },
    { id: 'interview-ada-sound', track: 'voice', start: 8, duration: 18, inPoint: 5, sourceDuration: 40, label: 'interview-ada', color: 'teal', waveform: peaks(400, 3) },
    { id: 'ambience', track: 'ambience', start: 0, duration: 50, sourceDuration: 120, label: 'ambience', waveform: peaks(600, 1) },
];
function Timeline() {
    var held = React.useState(14), playhead = held[0], setPlayhead = held[1];
    return h(S.ClipTimeline, { tracks: tracks, clips: clips, duration: 60, playhead: playhead, onPlayheadChange: setPlayhead });
}
render(h(Timeline))`,
    },
    {
        name: 'CodeReadout',
        module: 'CodeReadout',
        group: 'Data',
        height: 272,
        shows: 'A pairing code to read out or type by hand, large and spaced in the code face with its copy button, and a desk code on a tile of its own.',
        preview: `
render(h('div', { className: 'flex max-w-md flex-col gap-6' },
    h(S.CodeReadout, { label: 'Pairing code', value: '481226', group: 3, note: 'Type it on the sensor at site 4 to pair it with harbor.' }),
    h(S.CodeReadout, { variant: 'tile', label: 'Desk code', value: 'H4RB7Q', group: 3, note: 'It works until 18:00.' })))`,
    },
    {
        name: 'QrCode',
        module: 'QrCode',
        group: 'Data',
        height: 272,
        shows: 'A link as a QR code for the camera of a phone, dark on light in each theme, with a line under it.',
        preview: `
render(h(S.QrCode, { value: 'https://tidevann.example.org/pair/481226', label: 'Code that pairs this screen', note: 'Scan it with your phone to pair this screen.' }))`,
    },
    {
        name: 'ConsequenceList',
        module: 'ConsequenceList',
        group: 'Overlays',
        height: 540,
        shows: 'A delete confirm whose body lists what goes with the job: its runs, schedules and alerts, each with its count.',
        icons: ['History', 'CalendarClock', 'Bell'],
        preview: `
var I = S.Icons;
function noop() {}
render(h(S.ConfirmDialog, {
    open: true,
    onOpenChange: noop,
    question: 'Delete import-orders?',
    detail: 'The job is deleted with everything that belongs to it.',
    confirm: { label: 'Delete job and 17 more', destructive: true, onConfirm: noop },
}, h(S.ConsequenceList, { items: [
    { label: 'Runs', count: 12, detail: 'With their logs and outputs.', icon: h(I.History) },
    { label: 'Schedules', count: 3, detail: 'Nightly, hourly on weekdays, and the month-end run.', icon: h(I.CalendarClock) },
    { label: 'Alerts', count: 2, detail: 'margaret and the harbor channel stop hearing about it.', icon: h(I.Bell) },
] })))`,
    },
    {
        name: 'Count',
        module: 'Count',
        group: 'Status',
        height: 80,
        shows: 'Counts alone, over an icon button, past their limit, small and round, and quiet as a group count.',
        icons: ['Bell', 'Inbox'],
        preview: `
var I = S.Icons;
render(h('div', { className: 'flex flex-wrap items-center gap-8' },
    h(S.Count, { value: 3 }),
    h(S.Count, { value: 12 }),
    h(S.Count, { value: 240 }),
    h(S.Button, { variant: 'ghost', size: 'lg', square: true, 'aria-label': 'Activity, 3 unread', className: 'relative' }, h(I.Bell, { 'aria-hidden': true }), h(S.Count, { value: 3, className: 'absolute -top-1 -right-1' })),
    h(S.Button, { variant: 'ghost', size: 'lg', square: true, 'aria-label': 'Inbox, 128 unread', className: 'relative' }, h(I.Inbox, { 'aria-hidden': true }), h(S.Count, { value: 128, className: 'absolute -top-1 -right-1' })),
    h(S.Count, { value: 42, size: 'sm', shape: 'round' }),
    h(S.Count, { value: 5, tone: 'quiet' })))`,
    },
    {
        name: 'Countdown',
        module: 'Countdown',
        group: 'Status',
        height: 172,
        shows: 'Two minutes to confirm a run with 82 seconds left as a bar, and the small ring in its three states: time left, the last seconds and ended.',
        preview: `
var start = '2026-11-02T09:00:00Z', end = '2026-11-02T09:02:00Z';
render(h('div', { className: 'flex max-w-md flex-col gap-4' },
    h(S.Countdown, { label: 'Confirm the run within', start: start, end: end, now: '2026-11-02T09:00:38Z' }),
    h('div', { className: 'flex flex-col gap-2' },
        h(S.Countdown, { shape: 'ring', label: 'Pairing code', start: start, end: end, now: '2026-11-02T09:00:38Z' }),
        h(S.Countdown, { shape: 'ring', label: 'Pairing code', start: start, end: end, now: '2026-11-02T09:01:53Z' }),
        h(S.Countdown, { shape: 'ring', label: 'Pairing code', start: start, end: end, now: '2026-11-02T09:02:30Z' }))))`,
    },
    {
        name: 'DetectionGallery',
        module: 'DetectionGallery',
        group: 'Video and cameras',
        height: 390,
        shows: "Each sighting on the drawn street at four moments, cropped from that moment's frame around what was found, with its confidence, place and time; the unknown walker's ringed as alerts.",
        preview:
            STREET +
            DETECTIONS +
            `
var places = ['Harbor gate', 'Juniper yard'];
var sightings = [];
[2, 4, 6, 9].forEach(function (t, index) {
    detections.forEach(function (detection) {
        var sample = detection.samples.find(function (one) { return one.t === t });
        if (!sample) return;
        sightings.push({ id: detection.id + '@' + t, label: detection.label, affiliation: detection.affiliation, place: places[index % 2], when: '14:02:0' + t, image: street(t), box: sample, confidence: sample.confidence, alert: detection.affiliation === 'unknown' });
    });
});
render(h(S.DetectionGallery, { sightings: sightings }))`,
    },
    {
        name: 'DetectionOverlay',
        module: 'DetectionOverlay',
        group: 'Video and cameras',
        height: 230,
        shows: 'The three looks over the same frame of a drawn street, four seconds in: the whole box, its corners, and a dot; each tag says what it is and how sure the finder was.',
        preview:
            STREET +
            DETECTIONS +
            `
render(h('div', { className: 'grid grid-cols-3 gap-4' }, ['box', 'brackets', 'marker'].map(function (look) {
    return h('div', { key: look, className: 'flex flex-col gap-2' },
        h('div', { className: 'relative aspect-video' },
            h('img', { src: street(4), alt: '', className: 'size-full' }),
            h(S.DetectionOverlay, { detections: detections, time: 4, look: look })),
        h('p', { className: 'text-xs text-muted-foreground' }, look));
})))`,
    },
    {
        name: 'DetectionTimeline',
        module: 'DetectionTimeline',
        group: 'Video and cameras',
        height: 130,
        shows: 'Twelve seconds of a street as a playback bar: the alert lane, then people and vehicles, the walker lost behind the vehicle as two stretches, the playhead four seconds in.',
        preview: `
var spans = [
    { id: 'p-17', label: 'person', start: 0, end: 12.25 },
    { id: 'p-23', label: 'person', affiliation: 'unknown', start: 0, end: 5, alert: true },
    { id: 'v-4', label: 'vehicle', affiliation: 'neutral', start: 1.25, end: 7.5 },
    { id: 'p-23', label: 'person', affiliation: 'unknown', start: 6, end: 12.25, alert: true },
];
render(h(S.DetectionTimeline, { spans: spans, duration: 12, time: 4 }))`,
    },
    {
        name: 'Dot',
        module: 'Dot',
        group: 'Status',
        height: 188,
        shows: "A job's last run as a status dot in every state, the three sizes, a hollow one for a state not known yet, and dots that say their word beside jobs.",
        preview: `
var states = ['succeeded', 'failed', 'running', 'queued', 'cancelled', 'skipped'];
render(h('div', { className: 'flex flex-col gap-4 text-sm' },
    h('div', { className: 'flex items-center gap-3' }, states.map(function (s) { return h(S.Dot, { key: s, status: s, size: 'md', label: s, tip: 'Last run ' + s, focusable: true }) })),
    h('div', { className: 'flex items-center gap-3' },
        h(S.Dot, { status: 'failed', size: 'sm', label: 'failed' }),
        h(S.Dot, { status: 'failed', size: 'md', label: 'failed' }),
        h(S.Dot, { status: 'failed', size: 'lg', label: 'failed' }),
        h(S.Dot, { status: 'queued', size: 'md', outline: true, label: 'unknown' }),
        ['blue', 'violet', 'green', 'pink', 'teal', 'jade'].map(function (k) { return h(S.Dot, { key: k, kind: k }) })),
    h('div', { className: 'flex flex-col gap-1' },
        h('div', { className: 'flex items-center gap-2' }, h('span', { className: 'font-mono' }, 'nightly-export'), h(S.Dot, { status: 'succeeded', size: 'md', label: 'succeeded' })),
        h('div', { className: 'flex items-center gap-2' }, h('span', { className: 'font-mono' }, 'sync-inventory'), h(S.Dot, { status: 'failed', size: 'md', say: true })),
        h('div', { className: 'flex items-center gap-2' }, h('span', { className: 'font-mono' }, 'rebuild-index'), h(S.Dot, { status: 'running', size: 'md', say: 'running, step 3 of 5' })))))`,
    },
    {
        name: 'DueText',
        module: 'DueText',
        group: 'Status',
        height: 140,
        shows: 'Due dates against a fixed today: passed in critical, today in warning, later quiet, and an expiry with its year.',
        preview: `
var now = new Date(2026, 10, 5, 9, 30);
render(h('div', { className: 'flex flex-col gap-1 text-sm' },
    h(S.DueText, { date: new Date(2026, 10, 3), now: now }),
    h(S.DueText, { date: new Date(2026, 10, 5), now: now }),
    h(S.DueText, { date: new Date(2026, 10, 12), now: now }),
    h(S.DueText, { kind: 'expiry', date: new Date(2026, 10, 9), now: now, nearDays: 7, alert: true })))`,
    },
    {
        name: 'Freshness',
        module: 'Freshness',
        group: 'Status',
        height: 210,
        shows: 'How old the last word from a feed is against a fixed now: live, seconds, stale, lost in the warning tone, hours, and never.',
        preview: `
var now = Date.parse('2026-11-20T14:30:00Z'), second = 1000, minute = 60 * second;
render(h('div', { className: 'max-w-sm' }, h(S.DescriptionList, { items: [
    { term: 'Just in', value: h(S.Freshness, { at: now - second, now: now }) },
    { term: 'Seconds', value: h(S.Freshness, { at: now - 12 * second, now: now }) },
    { term: 'Stale', value: h(S.Freshness, { at: now - 2 * minute, now: now }) },
    { term: 'Lost', value: h(S.Freshness, { at: now - 9 * minute, now: now }) },
    { term: 'Hours', value: h(S.Freshness, { at: now - 180 * minute, now: now }) },
    { term: 'Never', value: h(S.Freshness, { at: null, now: now }) },
] })))`,
    },
    {
        name: 'Highlight',
        module: 'Highlight',
        group: 'Data',
        height: 130,
        shows: 'A run note with the phrases that matter marked by their offsets, one across a line end, and a marked word in a line of code.',
        preview: `
var note = 'The worker fetched 1,204 orders, transformed them, and stopped in validate: 3 orders had no site, and 1 had a price below zero. Upload and notify were skipped, so nothing reached the harbor project.';
render(h('div', { className: 'flex max-w-md flex-col gap-4' },
    h(S.Highlight, { className: 'text-sm', text: note, ranges: [{ start: 66, end: 74 }, { start: 76, end: 96 }, { start: 102, end: 126 }, { start: 128, end: 158 }] }),
    h(S.Highlight, { className: 'font-mono text-xs text-muted-foreground', text: 'run_8f3a02 import-orders validate', start: 25, end: 33 })))`,
    },
    {
        name: 'IssueMark',
        module: 'IssueMark',
        group: 'Forms',
        height: 330,
        shows: "A field whose value is refused, its issue mark open with what is wrong, and the form's bar counting its issues beside the verbs.",
        preview: `
function noop() {}
render(h('div', { className: 'flex max-w-md flex-col gap-4' },
    h(S.TextField, { id: 'job-name', label: 'Name', defaultValue: 'Send digest' }),
    h(S.TextField, { id: 'job-retries', label: 'Retries', hint: 'times', defaultValue: 'three', error: 'Enter the retries as a whole number.', issueOpen: true, onIssueOpenChange: noop }),
    h('div', { className: 'h-16' }),
    h(S.FormBar, { note: 'Draft saved at 09:52' },
        h(S.IssueCount, { critical: 1, list: [{ label: 'Retries', issue: { tone: 'critical', text: 'Enter the retries as a whole number.' }, onGo: noop }] }),
        h(S.Button, { size: 'sm', variant: 'ghost' }, 'Cancel'),
        h(S.Button, { size: 'sm', disabled: true }, 'Save'))))`,
    },
    {
        name: 'IssueMarks',
        module: 'IssueMarks',
        group: 'Forms',
        height: 340,
        shows: "A long form in a scroll area with a strip along its right edge marking where each issue's field sits, an error and a warning further down.",
        preview: `
function noop() {}
var fields = [
    ['f-name', 'Name', 'Nightly export'], ['f-code', 'Code', 'nightly-export'], ['f-project', 'Project', 'harbor'],
    ['f-schedule', 'Schedule', '0 2 * * *'], ['f-host', 'Host', 'worker.example.org'], ['f-retries', 'Retries', 'three'],
    ['f-timeout', 'Timeout', '90 minutes'], ['f-notify', 'Notify', 'grace'], ['f-owner', 'Owner', 'ada'],
];
var list = [
    { label: 'Retries', target: 'f-retries', issue: { tone: 'critical', text: 'Enter the retries as a whole number.' }, onGo: noop },
    { label: 'Timeout', target: 'f-timeout', issue: { tone: 'warning', text: 'Longer than the hour between runs.' }, onGo: noop },
];
render(h('div', { className: 'h-[300px] max-w-md overflow-y-auto' },
    h('div', { className: 'flex flex-col gap-4 pr-5' },
        h(S.IssueMarks, { list: list }),
        fields.map(function (f) {
            var found = list.find(function (entry) { return entry.target === f[0] });
            return h(S.TextField, { key: f[0], id: f[0], label: f[1], defaultValue: f[2], issues: found ? [found.issue] : undefined });
        }))))`,
    },
    {
        name: 'ItemCard',
        module: 'ItemCard',
        group: 'Data',
        height: 250,
        shows: 'Projects as cards: the name with its code, a line of description, a status, facts at the foot and a menu; one with no name shows its code as the title.',
        preview: `
var menu = h(React.Fragment, null, h(S.DropdownMenuItem, null, 'Rename'), h(S.DropdownMenuItem, null, 'Archive'));
render(h(S.Columns, { count: 'fill', min: 'lg', gap: 'lg' },
    h(S.ItemCard, { title: 'Larkspur', code: 'larkspur', description: 'Exports, imports and the nightly digest for the finance team.', status: h(S.StatusChip, { status: 'failed', label: '1 failing' }), facts: [{ label: 'Jobs', value: '7' }, { label: 'Runs today', value: '312' }, { label: 'Owner', value: 'ada' }], menu: menu }),
    h(S.ItemCard, { title: 'Harbor', code: 'harbor', description: 'Inventory sync with the three warehouses.', status: h(S.StatusChip, { status: 'succeeded', label: 'all passing' }), facts: [{ label: 'Jobs', value: '4' }, { label: 'Runs today', value: '96' }, { label: 'Owner', value: 'grace' }], menu: menu }),
    h(S.ItemCard, { code: 'juniper', description: 'A project with no name of its own shows its code as the title.', facts: [{ label: 'Jobs', value: '0' }] })))`,
    },
    {
        name: 'ItemHeading',
        module: 'ItemHeading',
        group: 'Data',
        height: 284,
        shows: "A job's name with its code under it, one with no name whose code is its heading, and a heading with a glyph, a status chip and a line of description.",
        icons: ['CalendarClock', 'Server'],
        preview: `
var I = S.Icons;
render(h('div', { className: 'flex max-w-2xl flex-col gap-6' },
    h(S.ItemHeading, { name: 'Nightly export', code: 'nightly-export' }),
    h(S.ItemHeading, { code: 'sync-inventory' }),
    h(S.ItemHeading, { name: 'Nightly export', code: 'nightly-export', glyph: h(I.CalendarClock), chips: h(S.StatusChip, { status: 'failed' }), description: "Exports the day's orders at 02:00 and uploads them, then tells grace when a run fails." }),
    h(S.ItemHeading, { name: 'Worker', code: 'worker', variant: 'inline', glyph: h(I.Server), chips: h(S.StatusChip, { status: 'running' }), description: 'Runs each step of a job as the scheduler hands it over.' })))`,
    },
    {
        name: 'JsonTree',
        module: 'JsonTree',
        group: 'Data',
        height: 930,
        shows: 'A run of nightly-export on worker-2.example.org as JSON: the run, its five steps open with their states and durations, and the deeper problems and output folded to their counts.',
        preview: `
var run = {
    run: 'run_01JCF8Q2',
    job: 'nightly-export',
    project: 'harbor',
    state: 'completed_with_errors',
    host: 'worker-2.example.org',
    started_at: '2026-11-20T02:00:04Z',
    duration_ms: 246710,
    retried: false,
    error: null,
    steps: [
        { name: 'fetch', state: 'succeeded', duration_ms: 41210, rows: 2184 },
        { name: 'transform', state: 'succeeded', duration_ms: 88530 },
        { name: 'validate', state: 'completed_with_errors', duration_ms: 12090, problems: [
            { row: 412, field: 'amount', message: 'must be a number' },
            { row: 1377, field: 'site', message: 'is missing' },
        ] },
        { name: 'upload', state: 'succeeded', duration_ms: 104880, output: { host: 'files.example.org', path: '/harbor/exports/2026-11-20.csv', bytes: 1843022 } },
        { name: 'notify', state: 'skipped', duration_ms: 0 },
    ],
};
render(h('div', { className: 'max-w-xl' }, h(S.Section, { title: 'Payload' }, h(S.JsonTree, { value: run, open: 3 }))))`,
    },
    {
        name: 'LineBadge',
        module: 'LineBadge',
        group: 'Data',
        height: 112,
        shows: "Transit lines' codes in their hues, one with none in the foreground, and the three sizes.",
        preview: `
var lines = [
    { code: 'H1', hue: 'blue', name: 'Harbor \\u2013 Larkspur' },
    { code: 'H2', hue: 'teal', name: 'Harbor \\u2013 Airport' },
    { code: 'J4', hue: 'green', name: 'Juniper \\u2013 Old town' },
    { code: 'R10', hue: 1, name: 'Larkspur \\u2013 Riverside' },
    { code: 'X1', hue: 'violet', name: 'Airport express' },
];
render(h('div', { className: 'flex flex-col gap-4' },
    h('div', { className: 'flex flex-wrap items-center gap-2' }, lines.map(function (l) { return h(S.LineBadge, Object.assign({ key: l.code }, l)) }), h(S.LineBadge, { code: 'N9', name: 'Night bus' })),
    h('div', { className: 'flex flex-wrap items-center gap-2' }, ['sm', 'md', 'lg'].map(function (size) { return h(S.LineBadge, Object.assign({ key: size, size: size }, lines[0])) }))))`,
    },
    {
        name: 'LineItems',
        module: 'LineItems',
        group: 'Data',
        height: 404,
        shows: "A month's bill for harbor in a card: lines with details, a credit in the good ink with the minus sign, the total in the strong weight and a note on tax.",
        preview: `
render(h(S.Card, { className: 'max-w-md' },
    h(S.CardHeader, null, h(S.CardTitle, null, 'harbor'), h(S.CardDescription, null, 'November 2026')),
    h(S.CardContent, null, h(S.LineItems, { label: 'November 2026', currency: 'USD', note: 'Includes $14.25 in tax.', items: [
        { id: 'hours', label: 'Worker hours', detail: '42 hours at $1.20', amount: 5040 },
        { id: 'scheduler', label: 'Scheduler', detail: 'Hourly runs for nightly-export and sync-inventory', amount: 1500 },
        { id: 'storage', label: 'Storage', detail: '120 GB at $0.10', amount: 1200 },
        { id: 'transfer', label: 'Data transfer', amount: 385 },
        { id: 'credit', label: 'Credit', detail: 'For the api outage on November 4', amount: -1000 },
    ] }))))`,
    },
    {
        name: 'ListingBar',
        module: 'ListingBar',
        group: 'Data',
        height: 330,
        shows: 'The bar over a listing of runs: the search and the count on the first line, a state filter with one value picked under it, and the table it narrows.',
        preview: `
var options = ['succeeded', 'failed', 'running', 'queued', 'cancelled', 'skipped'].map(function (s) { return { value: s, row: h(S.StatusChip, { status: s }) } });
var runs = [
    { id: 'run_8f3a02', job: 'import-orders', state: 'failed', by: 'ada' },
    { id: 'run_8f2c11', job: 'rebuild-index', state: 'failed', by: 'linus' },
    { id: 'run_8e9b40', job: 'nightly-export', state: 'failed', by: 'grace' },
];
var columns = [
    { id: 'id', header: 'Run', width: '8.5rem', cell: function (r) { return h('span', { className: 'font-mono' }, r.id) } },
    { id: 'job', header: 'Job', width: 'minmax(10rem,1fr)', cell: function (r) { return h('span', { className: 'font-mono' }, r.job) } },
    { id: 'state', header: 'State', width: '7.5rem', cell: function (r) { return h(S.StatusChip, { status: r.state }) } },
    { id: 'by', header: 'Started by', width: '7rem', cell: function (r) { return r.by } },
];
function Listing() {
    var q = React.useState(''), picked = React.useState(['failed']);
    return h('div', { className: 'flex flex-col gap-4' },
        h(S.ListingBar, {
            search: h(S.SearchField, { value: q[0], onValueChange: q[1], placeholder: 'Search' }),
            toolbar: h(S.FilterChip, { facet: 'State', options: options, multiple: true, selected: picked[0], onSelectedChange: picked[1] }),
            count: '3 runs',
        }),
        h(S.DataTable, { columns: columns, rows: runs, rowKey: function (r) { return r.id }, bar: false }));
}
render(h(Listing))`,
    },
]
