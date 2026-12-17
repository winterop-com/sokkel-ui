/** The design system's parts from docs/components.md's Board; Calendar; Media; Schema. */
import type { Part } from '../parts'

/**
 * The calendar stories' fixed week, set before each calendar preview: today is Thursday 5 November
 * 2026 at 09:30, the shown week runs from Monday 2 November, and the events are Tidevann's.
 */
const CALENDAR = `
var at = function (date, hour, minute) { return new Date(2026, 10, date, hour, minute || 0) };
var NOW = at(5, 9, 30);
var WEEK = [2, 3, 4, 5, 6, 7, 8].map(function (date) { return at(date, 0) });
var EVENTS = [
    { id: 'oncall', title: 'On call: linus', start: at(2, 0), end: at(4, 0), allDay: true, color: 'pink' },
    { id: 'freeze', title: 'harbor change freeze', start: at(5, 0), end: at(5, 0), allDay: true, color: 'violet' },
    { id: 'planning', title: 'Planning', start: at(2, 10), end: at(2, 11), color: 'green', detail: 'Room Fjord' },
    { id: 'export-3', title: 'nightly-export', start: at(3, 8), end: at(3, 8, 20), color: 'blue' },
    { id: 'standup', title: 'Standup', start: at(5, 9, 15), end: at(5, 9, 30), color: 'green' },
    { id: 'review', title: 'Board review', start: at(5, 13), end: at(5, 14), color: 'green', detail: 'Room Fjord' },
    { id: 'one-on-one', title: '1:1 ada and grace', start: at(5, 13), end: at(5, 13, 45), color: 'green' },
    { id: 'deploy', title: 'Deploy juniper 2.1.0', start: at(5, 13, 30), end: at(5, 14, 15), color: 'violet', detail: 'api.example.org' },
    { id: 'sync', title: 'sync-inventory', start: at(4, 14), end: at(4, 14, 45), color: 'blue', muted: true },
    { id: 'retro', title: 'Retro', start: at(5, 16), end: at(5, 17), color: 'green' },
    { id: 'focus', title: 'Focus: export formats', start: at(6, 10), end: at(6, 12), color: 'teal' },
    { id: 'rebuild', title: 'rebuild-index', start: at(8, 3), end: at(8, 4, 30), color: 'blue' },
    { id: 'away', title: 'ada away', start: at(23, 0), end: at(27, 0), allDay: true, color: 'jade' },
    { id: 'deploy-2', title: 'Deploy harbor 1.4.1', start: at(12, 11), end: at(12, 11, 30), color: 'violet' },
];`

/**
 * An empty WAV (a header and no samples) as a data: URI, so a player has a source that fetches
 * nothing; with `preload: 'none'` it is never even read, and the player shows the length it is given.
 */
const SILENT = `
var SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';`

/** A recording's loudness from start to end, the stories' waveformOf: a fade in and out, sections and beats, the same every time. */
const WAVEFORM = `
function waveformOf(seed, length) {
    var out = [];
    for (var index = 0; index < length; index++) {
        var at = index / length;
        var fade = Math.min(1, at * 12) * Math.min(1, (1 - at) * 16);
        var section = 0.7 + 0.3 * Math.sin(at * Math.PI * 5 + seed);
        var beat = 0.45 + 0.55 * Math.abs(Math.sin(index * 1.7 + seed * 3) * Math.cos(index * 0.37 + seed));
        out.push(Math.max(0.08, fade * section * beat));
    }
    return out;
}`

export const parts: Part[] = [
    // ---------------------------------------------------------------- Board
    {
        name: 'Board',
        module: 'board/Board',
        group: 'Board',
        height: 456,
        shows: 'A board of three columns whose cards drag between them: Backlog empty, Ready with two, and In progress past its limit of two, its count turned to a warning.',
        icons: ['CircleDashed', 'CircleDot', 'Plus'],
        preview: `
var NOW = new Date(2026, 10, 5, 9, 30);
var START = [
    { id: 'LRK-40', column: 'ready', title: "Rename the scheduler's queue metrics" },
    { id: 'HRB-146', column: 'ready', title: 'Retry upload when the bucket times out' },
    { id: 'HRB-142', column: 'progress', title: 'nightly-export fails when the orders feed is empty' },
    { id: 'JNP-86', column: 'progress', title: 'Rebuild the search index without downtime' },
    { id: 'HRB-144', column: 'progress', title: 'Validate amounts before upload' },
];
var COLUMNS = [
    { id: 'backlog', title: 'Backlog', icon: h(S.Icons.CircleDashed, { className: 'size-4 text-faint', 'aria-hidden': true }) },
    { id: 'ready', title: 'Ready', icon: h(S.Icons.CircleDashed, { className: 'size-4 text-muted-foreground', 'aria-hidden': true }) },
    { id: 'progress', title: 'In progress', icon: h(S.Icons.CircleDot, { className: 'size-4 text-status-running', 'aria-hidden': true }), limit: 2 },
];
function Demo() {
    var state = React.useState(START), cards = state[0], setCards = state[1];
    // The board holds no order of its own: a move puts the card in its new place in the app's state.
    function onMove(move) {
        setCards(function (now) {
            var moving = now.find(function (item) { return item.id === move.card });
            if (!moving) return now;
            var rest = now.filter(function (item) { return item.id !== move.card });
            var at = move.before === null ? rest.length : rest.findIndex(function (item) { return item.id === move.before });
            return rest.slice(0, at).concat([Object.assign({}, moving, { column: move.to })], rest.slice(at));
        });
    }
    return h(S.Board, { onMove: onMove, className: 'h-[420px]' }, COLUMNS.map(function (column) {
        var here = cards.filter(function (item) { return item.column === column.id });
        return h(S.BoardColumn, {
            key: column.id, id: column.id, title: column.title, icon: column.icon, count: here.length, limit: column.limit, empty: 'No items',
            foot: h(S.Button, { size: 'sm', variant: 'ghost', className: 'w-full justify-start text-muted-foreground' }, h(S.Icons.Plus, { 'aria-hidden': true }), 'Add item'),
        }, here.map(function (item) { return h(S.BoardCard, { key: item.id, id: item.id, code: item.id, title: item.title, now: NOW }) }));
    }));
}
render(h(Demo))`,
    },
    {
        name: 'BoardCard',
        module: 'board/BoardCard',
        group: 'Board',
        height: 416,
        shows: 'Cards from bare to full: a title alone; a code, labels and an assignee; one overdue with comments, a checklist and a menu; one due today; one finished; and the chosen one.',
        preview: `
var NOW = new Date(2026, 10, 5, 9, 30);
var day = function (date) { return new Date(2026, 10, date) };
render(h('div', { className: 'grid max-w-2xl grid-cols-2 items-start gap-3' },
    h('div', { className: 'flex flex-col gap-3' },
        h(S.BoardCard, { id: 'a', title: "Rename the scheduler's queue metrics" }),
        h(S.BoardCard, { id: 'b', code: 'JNP-88', title: "Show the last five runs on a job's page", labels: [{ name: 'feature' }, { name: 'design', color: 'violet' }], assignee: { name: 'margaret' }, comments: 4, now: NOW }),
        h(S.BoardCard, { id: 'c', code: 'HRB-142', title: 'nightly-export fails when the orders feed is empty', labels: [{ name: 'bug', color: 'pink' }], assignee: { name: 'ada' }, due: day(3), now: NOW, comments: 7, checklist: { done: 3, total: 5 }, onSelect: function () {}, menu: h(S.DropdownMenuItem, null, 'Move to Review') })),
    h('div', { className: 'flex flex-col gap-3' },
        h(S.BoardCard, { id: 'd', code: 'JNP-86', title: 'Rebuild the search index without downtime', labels: [{ name: 'feature', color: 'blue' }], assignee: { name: 'linus' }, due: day(5), now: NOW, checklist: { done: 2, total: 6 } }),
        h(S.BoardCard, { id: 'e', code: 'JNP-84', title: 'Upgrade the worker base image', labels: [{ name: 'chore', color: 'teal' }], assignee: { name: 'grace' }, due: day(2), now: NOW, done: true, checklist: { done: 3, total: 3 } }),
        h(S.BoardCard, { id: 'f', code: 'LRK-31', title: 'A dark palette for the run graph', assignee: { name: 'margaret' }, selected: true, onSelect: function () {} }))))`,
    },
    {
        name: 'BoardColumn',
        module: 'board/BoardColumn',
        group: 'Board',
        height: 456,
        shows: 'One column on its board: In progress with its icon, three cards and its count past the limit of two, and an Add item button at its foot.',
        icons: ['CircleDot', 'Plus'],
        preview: `
var NOW = new Date(2026, 10, 5, 9, 30);
var cards = [
    { id: 'HRB-142', title: 'nightly-export fails when the orders feed is empty' },
    { id: 'JNP-86', title: 'Rebuild the search index without downtime' },
    { id: 'HRB-144', title: 'Validate amounts before upload' },
];
render(h(S.Board, { className: 'h-[420px]' },
    h(S.BoardColumn, {
        id: 'progress', title: 'In progress', count: cards.length, limit: 2, empty: 'No items',
        icon: h(S.Icons.CircleDot, { className: 'size-4 text-status-running', 'aria-hidden': true }),
        foot: h(S.Button, { size: 'sm', variant: 'ghost', className: 'w-full justify-start text-muted-foreground' }, h(S.Icons.Plus, { 'aria-hidden': true }), 'Add item'),
    }, cards.map(function (item) { return h(S.BoardCard, { key: item.id, id: item.id, code: item.id, title: item.title, now: NOW }) }))))`,
    },
    {
        name: 'BoardItemPanel',
        module: 'board/BoardItemPanel',
        group: 'Board',
        height: 792,
        shows: 'HRB-142 in a side panel: its code over its title, its column and labels, the description, fields, a checklist two of four done that ticks, and its activity.',
        icons: ['CircleDot'],
        preview: `
var STEPS = [
    { text: 'Reproduce with the 1 November feed', done: true },
    { text: 'Guard transform against an empty feed', done: true },
    { text: 'Add a validate rule for zero rows', done: false },
    { text: 'Run nightly-export by hand', done: false },
];
function Demo() {
    var state = React.useState(STEPS), steps = state[0], setSteps = state[1];
    function tick(index, done) { setSteps(steps.map(function (step, at) { return at === index ? Object.assign({}, step, { done: done }) : step })) }
    return h('div', { className: 'flex h-[760px] justify-end' }, h(S.SidePanel, { width: '24rem', tabs: [{ id: 'item', label: 'Item', content: h(S.BoardItemPanel, {
        code: 'HRB-142',
        title: 'nightly-export fails when the orders feed is empty',
        state: { icon: h(S.Icons.CircleDot, { 'aria-hidden': true }), label: 'In progress' },
        labels: h(React.Fragment, null, h(S.BoardLabel, { name: 'bug', color: 'pink' }), h(S.BoardLabel, { name: 'export', color: 'teal' })),
        description: "With no orders in a day's feed, transform divides by zero and the run fails at validate.",
        fields: [
            { term: 'Project', value: 'harbor', code: true },
            { term: 'Assignee', value: 'ada' },
            { term: 'Reporter', value: 'margaret' },
            { term: 'Created', value: '28 October' },
        ],
        checklist: steps,
        onChecklistChange: tick,
        activity: [
            { id: 'made', title: 'margaret opened it', at: '28 Oct' },
            { id: 'given', title: 'grace assigned it to ada', at: '30 Oct' },
            { id: 'run', title: 'nightly-export failed at validate', at: '04:00', tone: 'failed' },
        ],
    }) }] }));
}
render(h(Demo))`,
    },

    // ---------------------------------------------------------------- Calendar
    {
        name: 'Agenda',
        module: 'calendar/Agenda',
        group: 'Calendar',
        height: 480,
        shows: 'Two weeks from Monday 2 November as one list, today fixed at Thursday 5 November 09:30: each day with events under a head that stays at the top, Today and Tomorrow said beside their dates.',
        preview:
            CALENDAR +
            `
var DAYS = [];
for (var i = 0; i < 14; i++) DAYS.push(at(2 + i, 0));
render(h('div', { className: 'h-[448px] max-w-xl' }, h(S.Agenda, { days: DAYS, events: EVENTS, now: NOW, className: 'h-full overflow-y-auto' })))`,
    },
    {
        name: 'DayAgenda',
        module: 'calendar/DayAgenda',
        group: 'Calendar',
        height: 376,
        shows: "Thursday 5 November's events as a list, with the line at now, fixed at 09:30, between the past and the rest.",
        preview:
            CALENDAR +
            `
render(h('div', { className: 'w-96 max-w-full' }, h(S.DayAgenda, { day: at(5, 0), events: EVENTS, now: NOW })))`,
    },
    {
        name: 'DayStrip',
        module: 'calendar/DayStrip',
        group: 'Calendar',
        height: 104,
        shows: 'The week of 2 November as days to choose from, as a phone shows above its agenda: today (Thursday 5 November, fixed) in the accent, the chosen day filled.',
        preview:
            CALENDAR +
            `
function Demo() {
    var state = React.useState(at(5, 0)), chosen = state[0], setChosen = state[1];
    return h('div', { className: 'max-w-md' }, h(S.DayStrip, { days: WEEK, value: chosen, today: NOW, onValueChange: setChosen }));
}
render(h(Demo))`,
    },
    {
        name: 'EventDetails',
        module: 'calendar/EventDetails',
        group: 'Calendar',
        height: 300,
        shows: 'A meeting as a popover or dialog shows it: its time, calendar, room, people and notes, with Edit at its foot.',
        icons: ['CalendarDays'],
        preview: `
var REVIEW = { id: 'review', title: 'Board review', start: new Date(2026, 10, 5, 13), end: new Date(2026, 10, 5, 14), color: 'green', detail: 'Room Fjord' };
render(h(S.Surface, { className: 'w-80 max-w-full p-3.5' }, h(S.EventDetails, {
    event: REVIEW,
    facts: [{ id: 'calendar', icon: h(S.Icons.CalendarDays), content: 'Team' }],
    location: 'Room Fjord',
    people: [{ name: 'ada' }, { name: 'grace' }, { name: 'linus' }, { name: 'margaret' }],
    notes: 'Walk the board from Review back to Ready. In progress is over its limit of four.',
    actions: h(S.Button, { size: 'sm', variant: 'outline' }, 'Edit'),
})))`,
    },
    {
        name: 'EventPopover',
        module: 'calendar/EventPopover',
        group: 'Calendar',
        height: 480,
        shows: "The control a calendar view draws each event as, here in the agenda with Board review's details open under it; today is fixed at Thursday 5 November 09:30.",
        icons: ['CalendarDays'],
        preview:
            CALENDAR +
            `
function detail(event) {
    return h(S.EventDetails, {
        event: event,
        facts: [{ id: 'calendar', icon: h(S.Icons.CalendarDays), content: 'Team' }],
        location: event.detail,
        people: [{ name: 'ada' }, { name: 'grace' }, { name: 'linus' }, { name: 'margaret' }],
        actions: h(S.Button, { size: 'sm', variant: 'outline' }, 'Edit'),
    });
}
function Demo() {
    var state = React.useState('review'), open = state[0], setOpen = state[1];
    return h('div', { className: 'h-[448px] max-w-sm' }, h(S.Agenda, {
        days: [at(5, 0), at(6, 0)], events: EVENTS, now: NOW, renderDetail: detail, openEvent: open, onOpenEventChange: setOpen, className: 'h-full overflow-y-auto',
    }));
}
render(h(Demo))`,
    },
    {
        name: 'MiniMonth',
        module: 'calendar/MiniMonth',
        group: 'Calendar',
        height: 272,
        shows: 'November 2026 for a sidebar: today (5 November, fixed) in the accent, the week in view washed, and dots on the days with events.',
        preview:
            CALENDAR +
            `
function Demo() {
    var month = React.useState(NOW), chosen = React.useState(at(5, 0));
    return h('div', { className: 'w-64' }, h(S.MiniMonth, {
        month: month[0], onMonthChange: month[1], value: chosen[0], onValueChange: chosen[1], now: NOW,
        range: { start: WEEK[0], end: WEEK[6] },
        marked: EVENTS.map(function (event) { return event.start }),
    }));
}
render(h(Demo))`,
    },
    {
        name: 'MonthGrid',
        module: 'calendar/MonthGrid',
        group: 'Calendar',
        height: 560,
        shows: 'November 2026 as a grid, today fixed at the 5th, two events a day before a day says how many more it holds.',
        preview:
            CALENDAR +
            `
render(h('div', { className: 'h-[528px]' }, h(S.MonthGrid, { month: NOW, events: EVENTS, now: NOW, max: 2, className: 'h-full' })))`,
    },
    {
        name: 'RepeatField',
        module: 'calendar/RepeatField',
        group: 'Calendar',
        height: 350,
        shows: 'How an event that first starts on Thursday 3 December 2026 repeats, as its form asks it: a custom rule, every two weeks on Monday and Thursday ten times, said in a line under it.',
        preview: `
var FIRST = new Date(2026, 11, 3, 10);
function Demo() {
    var state = React.useState({ frequency: 'weekly', interval: 2, weekdays: [1, 4], count: 10 }), rule = state[0], setRule = state[1];
    return h('div', { className: 'max-w-md' }, h(S.RepeatField, { id: 'repeat', value: rule, onValueChange: setRule, first: FIRST, today: '2026-12-01' }));
}
render(h(Demo))`,
    },
    {
        name: 'SeriesScopeDialog',
        module: 'calendar/SeriesScopeDialog',
        group: 'Calendar',
        height: 380,
        shows: 'The question a change to a repeating event asks, open: Planning moved, this event chosen of this one, this and the following ones, or all of them, and Save to make the change.',
        preview: `
function Demo() {
    var state = React.useState(true), open = state[0], setOpen = state[1];
    return h(S.SeriesScopeDialog, { open: open, onOpenChange: setOpen, action: 'change', event: 'Planning', onSelect: function () { setOpen(false) } });
}
render(h(Demo))`,
    },
    {
        name: 'WeekGrid',
        module: 'calendar/WeekGrid',
        group: 'Calendar',
        height: 600,
        shows: 'The week of 2 November from 07:00, today fixed at Thursday 5 November 09:30 with its now line, all-day bars above, and three overlapping events on Thursday split three ways.',
        preview:
            CALENDAR +
            `
render(h('div', { className: 'h-[568px]' }, h(S.WeekGrid, { days: WEEK, events: EVENTS, now: NOW, className: 'h-full' })))`,
    },

    // ---------------------------------------------------------------- Media
    {
        name: 'AudioPlayer',
        module: 'media/AudioPlayer',
        group: 'Media',
        height: 176,
        shows: 'Players at rest, plain with the media slider, with a waveform, and in a card; each is given an empty recording as a data: URI and its length, so nothing loads and pressing play plays nothing.',
        preview:
            SILENT +
            WAVEFORM +
            `
render(h('div', { className: 'flex max-w-sm flex-col gap-4' },
    h(S.AudioPlayer, { src: SILENT, preload: 'none', duration: 8, label: 'nightly-export.wav' }),
    h(S.AudioPlayer, { src: SILENT, preload: 'none', duration: 8, waveform: waveformOf(3, 64), label: 'voice-note.wav' }),
    h(S.AudioPlayer, { src: SILENT, preload: 'none', duration: 8, waveform: waveformOf(5, 64), label: 'voice-note.wav', variant: 'card' })))`,
    },
    {
        name: 'MediaSlider',
        module: 'media/MediaSlider',
        group: 'Media',
        height: 96,
        shows: 'A position slider a third of the way through, with the loaded stretch drawn past it, and a volume slider at three quarters, each holding its value.',
        preview: `
function time(seconds) { var m = Math.floor(seconds / 60), s = Math.floor(seconds % 60); return m + ':' + (s < 10 ? '0' : '') + s }
function Demo() {
    var position = React.useState(32), volume = React.useState(0.75);
    return h('div', { className: 'flex max-w-md flex-col gap-6' },
        h(S.MediaSlider, { label: 'Seek', value: position[0], max: 96, onValueChange: position[1], buffered: [{ start: 0, end: 58 }], valueText: function (v) { return time(v) + ' / 1:36' } }),
        h(S.MediaSlider, { label: 'Volume', value: volume[0], max: 1, step: 0.05, onValueChange: volume[1] }));
}
render(h(Demo))`,
    },
    {
        name: 'PlayButton',
        module: 'media/MediaControls',
        group: 'Media',
        height: 104,
        shows: 'The media controls in a transport row, playing nothing: skip back, play, skip forward, the position with its times, the speed menu and the volume; and the Live mark that stands in for the position on a live stream.',
        preview: `
var WORDS = { play: 'Play', pause: 'Pause' };
var VOLUME = { mute: 'Mute', unmute: 'Unmute', volume: 'Volume' };
function Demo() {
    var playing = React.useState(false), at = React.useState(32), scrub = React.useState(null), rate = React.useState(1), level = React.useState(0.75), muted = React.useState(false);
    return h('div', { className: 'flex max-w-2xl flex-col gap-4' },
        h('div', { className: 'flex items-center gap-1' },
            h(S.TransportButton, { label: 'Back 10 seconds', onClick: function () { at[1](Math.max(0, at[0] - 10)) } }, h(S.SkipGlyph, { seconds: 10, back: true })),
            h(S.PlayButton, { playing: playing[0], onToggle: function () { playing[1](!playing[0]) }, words: WORDS }),
            h(S.TransportButton, { label: 'Forward 10 seconds', onClick: function () { at[1](Math.min(96, at[0] + 10)) } }, h(S.SkipGlyph, { seconds: 10, back: false })),
            h(S.Position, { at: scrub[0] === null ? at[0] : scrub[0], duration: 96, label: 'Seek', onSeek: at[1], onScrub: scrub[1], className: 'min-w-0 flex-1' }),
            h(S.RateMenu, { rate: rate[0], onRateChange: rate[1], label: 'Playback speed' }),
            h(S.VolumeControl, { level: muted[0] ? 0 : level[0], muted: muted[0], onMutedChange: muted[1], onVolumeChange: level[1], words: VOLUME })),
        h('div', { className: 'flex items-center gap-3' },
            h(S.LiveMark, { label: 'Live' }),
            h('span', { className: 'flex items-center gap-1 text-muted-foreground' }, h(S.VolumeGlyph, { level: 0, className: 'size-4' }), h(S.VolumeGlyph, { level: 0.3, className: 'size-4' }), h(S.VolumeGlyph, { level: 0.8, className: 'size-4' }))));
}
render(h(Demo))`,
    },
    {
        name: 'SoundVisualizer',
        module: 'media/SoundVisualizer',
        group: 'Media',
        height: 440,
        shows: 'Each kind drawing one still frame of levels and samples handed in, with no audio playing: a spectrum, an area, a wave and a ring.',
        preview: `
var hump = function (at, middle, width) { return Math.exp(-Math.pow(at - middle, 2) / width) };
var levels = [], samples = [];
for (var i = 0; i < 64; i++) {
    var at = i / 63;
    var body = 0.56 * hump(at, 0.07, 0.006) + 0.42 * hump(at, 0.34, 0.018) + 0.32 * hump(at, 0.62, 0.02) + 0.2 * hump(at, 0.86, 0.01);
    var detail = 0.12 * Math.sin(i * 1.9) * Math.cos(i * 0.37) + 0.06 * Math.sin(i * 5.3);
    levels.push(Math.min(1, Math.max(0, 0.06 + 0.2 * (1 - at) + body + detail)));
}
for (var j = 0; j < 640; j++) {
    var turn = (2 * Math.PI * j) / 160;
    samples.push(0.52 * Math.sin(turn) + 0.2 * Math.sin(2 * turn + 0.6) + 0.12 * Math.sin(5 * turn + 1.1) + 0.05 * Math.sin(11 * turn + 0.3));
}
// A still frame: the levels low to high and the waveform's samples, as a live source would hand them each frame.
var FRAME = { levels: levels, samples: samples };
render(h('div', { className: 'grid grid-cols-2 gap-4' }, ['spectrum', 'area', 'wave', 'ring'].map(function (kind) {
    return h(S.Section, { key: kind, title: kind.charAt(0).toUpperCase() + kind.slice(1), flush: true }, h('div', { className: 'h-36' }, h(S.SoundVisualizer, { kind: kind, frame: FRAME })));
})))`,
    },
    {
        name: 'SpeakButton',
        module: 'media/SpeakButton',
        group: 'Media',
        height: 108,
        shows: 'Each state as an icon and with its words: waiting, loading, playing and failed, set as each one starts; its load never answers here, so a press only spins, and no speech is made.',
        preview: `
// The app's fetch of the audio, called on the first press; in this still it never answers.
function load() { return new Promise(function () {}) }
render(h(S.TooltipProvider, null, h('div', { className: 'flex flex-col gap-4' }, ['icon', 'labeled'].map(function (variant) {
    return h('div', { key: variant, className: 'flex flex-wrap items-center gap-3' }, ['idle', 'loading', 'playing', 'error'].map(function (state) {
        return h(S.SpeakButton, { key: state, load: load, variant: variant, defaultState: state });
    }));
}))))`,
    },
    {
        name: 'VideoPictureProvider',
        module: 'media/video-picture',
        group: 'Media',
        height: 412,
        shows: "What a VideoPlayer draws over its picture through its picture layer: a finder's detections at four seconds over a drawn street poster; there is no video, so the layer covers the poster whole.",
        preview: `
var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="640" height="360">' +
    '<rect width="640" height="360" fill="#8fa3b5"/><rect y="200" width="640" height="160" fill="#4b5563"/>' +
    '<rect y="196" width="640" height="8" fill="#9ca3af"/><rect x="0" y="60" width="160" height="136" fill="#6b7f92"/>' +
    '<rect x="470" y="40" width="170" height="156" fill="#6b7f92"/><rect x="200" y="150" width="26" height="88" rx="10" fill="#1f2937"/>' +
    '<rect x="440" y="171" width="24" height="81" rx="10" fill="#374151"/><rect x="250" y="228" width="110" height="56" rx="8" fill="#e5e7eb"/></svg>';
var POSTER = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
// Each detection sampled around four seconds, in shares of the picture from its top left corner.
var box = function (x, y, w, h) { return [3.75, 4, 4.25].map(function (t) { return { t: t, x: x / 640, y: y / 360, w: w / 640, h: h / 360, confidence: 0.91 } }) };
var DETECTIONS = [
    { id: 'p-17', label: 'person', samples: box(200, 150, 26, 88) },
    { id: 'p-23', label: 'person', affiliation: 'unknown', samples: box(440, 171, 24, 81) },
    { id: 'v-4', label: 'vehicle', affiliation: 'neutral', samples: box(250, 228, 110, 56) },
];
render(h('div', { className: 'max-w-2xl' }, h(S.VideoPlayer, {
    poster: POSTER, preload: 'none', title: 'Street',
    picture: h(S.DetectionOverlay, { detections: DETECTIONS, time: 4, look: 'box', ids: true }),
})))`,
    },
    {
        name: 'VideoPlayer',
        module: 'media/VideoPlayer',
        group: 'Media',
        height: 412,
        shows: 'The player at rest with its controls shown over a drawn poster, given as a data: URI; there is no video source, so nothing plays.',
        preview: `
var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="640" height="360">' +
    '<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4c58a"/><stop offset="1" stop-color="#d98b6a"/></linearGradient></defs>' +
    '<rect width="640" height="360" fill="url(#sky)"/><circle cx="420" cy="210" r="46" fill="#fbe3b5"/>' +
    '<path d="M0 230 L120 170 L220 215 L330 150 L460 225 L640 180 L640 360 L0 360 Z" fill="#4a5a6e"/>' +
    '<rect y="270" width="640" height="90" fill="#2f4a63"/><path d="M0 290 H640" stroke="#5f7d99" stroke-width="2"/></svg>';
var POSTER = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
render(h('div', { className: 'max-w-2xl' }, h(S.VideoPlayer, { poster: POSTER, preload: 'none', defaultControlsVisible: true, title: 'Coastline, morning to evening' })))`,
    },

    // ---------------------------------------------------------------- Schema
    {
        name: 'IOCard',
        module: 'schema/IOCard',
        group: 'Data',
        height: 740,
        shows: "A job step's input and output as JSON Schemas, with a filled-in example on each side, its state and a menu; and a step that takes nothing and only gives.",
        preview: `
var VALIDATE_IN = {
    type: 'object', required: ['rows'],
    properties: {
        rows: { type: 'array', description: 'The rows read by the step before.', items: { $ref: '#/$defs/Order' } },
        strict: { type: 'boolean', default: false, description: 'Fail on the first bad row instead of collecting them.' },
    },
    $defs: { Order: { type: 'object', required: ['sku', 'amount'], properties: { sku: { type: 'string' }, amount: { type: 'string', pattern: '^[0-9]+[.][0-9]{2}$' } } } },
};
var VALIDATE_OUT = {
    type: 'object', required: ['accepted', 'rejected'],
    properties: {
        accepted: { type: 'integer', minimum: 0, description: 'Rows that passed.' },
        rejected: { type: 'array', description: 'Rows that failed, with why.', items: { type: 'object', required: ['row', 'field', 'problem'], properties: { row: { type: 'integer' }, field: { type: 'string' }, problem: { type: 'string' } } } },
    },
};
render(h('div', { className: 'flex flex-col gap-6' },
    h(S.IOCard, {
        title: 'Validate orders', code: 'validate',
        description: 'Checks each order row against the rules and splits them into accepted and rejected.',
        status: h(S.StatusChip, { status: 'failed', label: 'failed in the last run' }),
        menu: h(React.Fragment, null, h(S.DropdownMenuItem, null, 'Open the step'), h(S.DropdownMenuItem, null, 'Copy the schemas')),
        input: { schema: VALIDATE_IN, example: { rows: [{ sku: 'A-20431', amount: '12.50' }], strict: false } },
        output: { schema: VALIDATE_OUT, example: { accepted: 2147, rejected: [{ row: 112, field: 'amount', problem: 'not a number' }] } },
    }),
    h(S.IOCard, {
        code: 'send-digest', description: 'Takes nothing and sends the weekly digest.',
        output: { schema: { type: 'object', properties: { sent: { type: 'integer', description: 'How many emails went out.' } } } },
    })))`,
    },
    {
        name: 'SchemaForm',
        module: 'schema/SchemaForm',
        group: 'Forms',
        height: 880,
        shows: 'An empty New job form in its dialog, each field drawn from a JSON Schema: text, a code in mono, a number, a choice left at its default and a switch, with the issue count beside Create.',
        helpers: { module: 'components/schema/SchemaForm', names: ['useSchemaForm'] },
        preview: `
var JOB = {
    type: 'object',
    required: ['code', 'name', 'endpoint', 'schedule', 'timeout'],
    properties: {
        code: { type: 'string', title: 'Code', pattern: '^[a-z][a-z0-9-]*$', maxLength: 40, description: 'Lowercase, as in nightly-export.' },
        name: { type: 'string', title: 'Name', maxLength: 64 },
        endpoint: { type: 'string', title: 'Endpoint', format: 'uri', description: 'Called with POST on each run.' },
        schedule: { type: 'string', title: 'Schedule', pattern: '^(\\\\S+\\\\s){4}\\\\S+$', maxLength: 64, description: 'Five cron fields, in UTC.' },
        timeout: { type: 'integer', title: 'Timeout', minimum: 1, maximum: 3600, description: 'Seconds.' },
        priority: { type: 'string', title: 'Priority', enum: ['low', 'normal', 'high'], default: 'normal' },
        paused: { type: 'boolean', title: 'Paused', description: 'A paused job keeps its schedule and does not run.' },
    },
};
function NewJob() {
    // useSchemaForm holds the value and its issues; the form and the count read them from it.
    var form = S.useSchemaForm(JOB, {});
    var state = React.useState(false), created = state[0], setCreated = state[1];
    return h(S.DialogShell, {
        open: true, onOpenChange: function () {},
        title: 'New job', description: 'Calls the endpoint on its schedule, in the larkspur project.',
        count: h(S.SchemaIssueCount, { form: form }),
        confirm: { label: created ? 'Created' : 'Create', onConfirm: function () { setCreated(form.submit()) } },
    }, h(S.SchemaForm, { form: form }));
}
render(h(NewJob))`,
    },
    {
        name: 'SchemaView',
        module: 'schema/SchemaView',
        group: 'Data',
        height: 584,
        shows: "A job's settings read from its JSON Schema as a list of fields: each name in the code face, its type, description, default and rules, one deprecated.",
        preview: `
var JOB = {
    type: 'object', required: ['code', 'schedule'], additionalProperties: false,
    properties: {
        code: { type: 'string', description: 'How the job is addressed.', pattern: '^[a-z][a-z0-9-]*$', maxLength: 64 },
        schedule: { type: 'string', description: 'When it runs, as a cron expression.', examples: ['0 2 * * *'] },
        timeout: { type: 'integer', description: 'Seconds before a run is stopped.', minimum: 1, maximum: 3600, default: 300 },
        retries: { type: 'integer', minimum: 0, maximum: 5, default: 2 },
        notify: { type: 'string', description: 'Who hears about a failure.', enum: ['owner', 'project', 'nobody'], default: 'owner' },
        endpoint: { type: ['string', 'null'], format: 'uri', description: 'Where the results are sent.' },
        legacy_mode: { type: 'boolean', deprecated: true, description: 'Kept for old jobs; use the new runner.' },
    },
};
render(h(S.Section, { title: 'Job settings', flush: true }, h('div', { className: 'px-3' }, h(S.SchemaView, { schema: JOB }))))`,
    },
]
