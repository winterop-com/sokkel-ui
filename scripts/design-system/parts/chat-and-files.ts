/** The design system's parts from docs/components.md's Chat and messaging; Files and attachments. */
import type { Part } from '../parts'

/**
 * Tidevann's four people as square portraits, drawn as SVG data URIs: a head and shoulders on a
 * ground of each one's own. Prepended to the previews that show faces.
 */
const PEOPLE = `
function portrait(ground, hair, skin, top) {
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
        '<rect width="64" height="64" fill="' + ground + '"/>' +
        '<circle cx="32" cy="27" r="15" fill="' + hair + '"/>' +
        '<path d="M8 64c0-11 10-16 24-16s24 5 24 16z" fill="' + top + '"/>' +
        '<rect x="27" y="38" width="10" height="11" rx="3" fill="' + skin + '"/>' +
        '<ellipse cx="32" cy="30" rx="10.5" ry="12" fill="' + skin + '"/>' +
        '<path d="M21.5 27c1-7 5-11 10.5-11s9.5 4 10.5 11c-3-3-6.5-4.5-10.5-4.5s-7.5 1.5-10.5 4.5z" fill="' + hair + '"/>' +
        '</svg>';
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}
var ADA = portrait('#9ccad6', '#3b2a21', '#efc19e', '#e0a73a');
var GRACE = portrait('#f3c8a4', '#231814', '#8a5739', '#2a8b82');
var LINUS = portrait('#c9d3a6', '#b9772f', '#f1cfb4', '#44607a');
var MARGARET = portrait('#d6c4e6', '#8d8d8d', '#e8b996', '#8a3b52');
`

/** A harbor at dusk as an SVG data URI, 640 by 400: sky, sun, breakwater, sea and two boats. */
const HARBOR = `
var HARBOR = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400" width="640" height="400">' +
    '<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3c4a78"/><stop offset="1" stop-color="#e59a6b"/></linearGradient></defs>' +
    '<rect width="640" height="250" fill="url(#sky)"/>' +
    '<circle cx="464" cy="199" r="44" fill="#f6c76a"/>' +
    '<rect y="248" width="640" height="152" fill="#2f4d63"/>' +
    '<rect x="266" y="242" width="112" height="24" fill="#3a3a44"/>' +
    '<path d="M96 300h96l-14 26h-68z" fill="#1d2430"/><path d="M142 262v38" stroke="#1d2430" stroke-width="4"/><path d="M146 266l30 30h-30z" fill="#d8d2c4"/>' +
    '<path d="M400 326h112l-16 26h-80z" fill="#1d2430"/><path d="M454 292v34" stroke="#1d2430" stroke-width="4"/><path d="M458 296l26 26h-26z" fill="#d8d2c4"/>' +
    '</svg>');
`

const NOOP = `
function noop() {}
`

export const parts: Part[] = [
    // ---------------------------------------------------------------- chat and messaging
    {
        name: 'AnswerColumn',
        module: 'AnswerColumn',
        group: 'Chat',
        height: 430,
        shows: "Three models' answers to why nightly-export failed, side by side: one still streaming with its caret, one done with its usage line, and one that failed with what went wrong.",
        preview: `
var partial = 'Last night nightly-export failed in \\u0060validate\\u0060. 37 rows had amounts that were not numbers, because';
var answer = 'nightly-export stopped at the \\u0060validate\\u0060 step: **37 of 2,184 rows** had an \\u0060amount\\u0060 that was not a number, mostly decimal commas like \\u006012,50\\u0060.\\n\\n' +
    '- \\u0060transform\\u0060 now parses amounts with the source\\'s locale.\\n' +
    '- Blank amounts are dropped before \\u0060validate\\u0060.\\n\\n' +
    'The next run is tonight at 02:00. Questions go to ada.';
function noop() {}
render(h(S.TooltipProvider, null, h(S.Columns, { count: 3, min: 'lg', gap: 'inspector' },
    h(S.AnswerColumn, { model: 'tide-7b-instruct', detail: 'Q5_K_M \\u00b7 5.1 GB', state: 'streaming', content: partial,
        usage: { input: 184, output: 21, firstToken: 210, rate: 47.8, latency: 650 }, onStop: noop }),
    h(S.AnswerColumn, { model: 'brine-coder-14b', detail: 'Q4_K_M \\u00b7 8.9 GB', state: 'done', content: answer,
        usage: { input: 184, output: 86, firstToken: 380, rate: 31.2, latency: 3140 }, onRetry: noop, onRemove: noop }),
    h(S.AnswerColumn, { model: 'reef-32b', detail: 'Q3_K_S \\u00b7 14.2 GB', state: 'failed', content: '',
        problem: 'The model needs 15.8 GB and the runner has 9.4 GB free. Unload a model and run it again.', onRetry: noop }))))`,
    },
    {
        name: 'AssistantReply',
        module: 'AssistantReply',
        group: 'Chat',
        height: 690,
        shows: "The assistant's whole answer about a failed run on the card layout: the tools it called and its thinking folded, the answer with a table and a code block, a change it holds for approval, and the reply's actions.",
        icons: ['WavesHorizontal'],
        preview: `
var answer = 'The run failed at **\\u0060validate\\u0060**: 37 rows of \\u0060orders-2026-10.csv\\u0060 carry an \\u0060amount\\u0060 that is not a number.\\n\\n' +
    '| row | order | amount |\\n| --- | --- | --- |\\n| 112 | \\u0060A-20431\\u0060 | \\u0060n/a\\u0060 |\\n| 340 | \\u0060A-20659\\u0060 | \\u006012,50\\u0060 |\\n\\n' +
    'The second one is a decimal comma. Parsing amounts with the locale fixes most of them:\\n\\n' +
    '\\u0060\\u0060\\u0060yaml\\ntransform:\\n  amount: parse_decimal(amount, locale: "nb-NO")\\n\\u0060\\u0060\\u0060\\n\\n' +
    'The rest are blanks, and dropping them before \\u0060validate\\u0060 is safe.';
var reasoning = 'The person asks why **nightly-export** failed. Start with the latest run, then its log at the failing step.\\n\\n' +
    '\\u0060validate\\u0060 rejected 37 rows, all on \\u0060amount\\u0060. If most of them are decimal commas, parsing with the locale in \\u0060transform\\u0060 fixes them without loosening \\u0060validate\\u0060.';
var calls = [
    { id: '1', name: 'runs.get', label: 'Run failed at validate', args: { job: 'nightly-export', run: 'latest' }, result: { state: 'failed', step: 'validate' }, status: 'done', duration: '0.2s' },
    { id: '2', name: 'runs.log', label: '37 rows rejected', args: { run: 'run_01JCF8Q2', step: 'validate' }, result: '37 rows rejected', status: 'done', duration: '0.4s' },
    { id: '3', name: 'files.sample', label: '2 rows sampled', args: { file: 'orders-2026-10.csv', rows: [112, 340] }, result: { rows: 2 }, status: 'done', duration: '0.3s' },
];
function Reply() {
    var held = React.useState('pending'), feedback = React.useState(undefined);
    return h(S.AssistantReply, {
        mark: h(S.Icons.WavesHorizontal, { 'aria-hidden': true }), name: 'Tidevann', time: '09:42', onRetry: function () {},
        layout: 'card', calls: calls, summary: 'Investigation complete \\u00b7 3 tools', reasoning: reasoning, content: answer,
        held: {
            action: 'Add the locale-aware parse to nightly-export and save it', tool: 'jobs.update',
            args: { job: 'nightly-export', step: 'transform', set: { amount: 'parse_decimal' } },
            state: held[0], onApprove: function () { held[1]('approved') }, onDeny: function () { held[1]('denied') },
        },
        feedback: feedback[0], onFeedback: feedback[1], facts: '3 tools, 4.1s',
    });
}
render(h(S.TooltipProvider, null, h('div', { className: 'mx-auto max-w-3xl' }, h(Reply))))`,
    },
    {
        name: 'CallBar',
        module: 'CallBar',
        group: 'Chat',
        height: 120,
        shows: 'The controls of a call at rest: microphone and camera with their device menus, share the screen, reactions, raise a hand, more and leave; a press on any changes the call, said under the bar.',
        icons: ['Captions', 'LayoutGrid'],
        preview: `
var microphones = [{ id: 'mic-built-in', label: 'Built-in microphone' }, { id: 'mic-desk', label: 'Desk microphone (USB)' }, { id: 'mic-headset', label: 'Headset microphone' }];
var speakers = [{ id: 'out-built-in', label: 'Built-in speakers' }, { id: 'out-headset', label: 'Headset' }];
var cameras = [{ id: 'cam-built-in', label: 'Built-in camera' }, { id: 'cam-desk', label: 'Desk camera (USB)' }];
function Call() {
    var muted = React.useState(false), cameraOff = React.useState(false), sharing = React.useState(false), hand = React.useState(false);
    var captions = React.useState(false), grid = React.useState(true), mic = React.useState('mic-built-in'), out = React.useState('out-built-in'), cam = React.useState('cam-built-in');
    var left = React.useState(false);
    var said = left[0] ? 'Left the call' : (muted[0] ? 'Muted' : 'Speaking') + ', camera ' + (cameraOff[0] ? 'off' : 'on');
    return h(S.Stack, { gap: 'sm' },
        h(S.CallBar, {
            muted: muted[0], onMutedChange: muted[1],
            microphones: [
                { id: 'microphones', label: 'Microphone', devices: microphones, selected: mic[0], onSelect: mic[1] },
                { id: 'speakers', label: 'Speaker', devices: speakers, selected: out[0], onSelect: out[1] },
            ],
            cameraOff: cameraOff[0], onCameraOffChange: cameraOff[1],
            cameras: [{ id: 'cameras', label: 'Camera', devices: cameras, selected: cam[0], onSelect: cam[1] }],
            sharing: sharing[0], onSharingChange: sharing[1],
            onReact: function () {},
            handRaised: hand[0], onHandRaisedChange: hand[1],
            more: [
                { id: 'captions', label: 'Captions', icon: h(S.Icons.Captions, { 'aria-hidden': true }), checked: captions[0], onSelect: function () { captions[1](!captions[0]) } },
                { id: 'grid', label: 'Show everyone', icon: h(S.Icons.LayoutGrid, { 'aria-hidden': true }), checked: grid[0], onSelect: function () { grid[1](!grid[0]) } },
            ],
            onLeave: function () { left[1](true) },
        }),
        h('p', { className: 'text-center text-help text-muted-foreground' }, said));
}
render(h(S.TooltipProvider, null, h(Call)))`,
    },
    {
        name: 'CallStage',
        module: 'CallStage',
        group: 'Chat',
        height: 650,
        shows: "Four people on a call as tiles on the call's dark ground, one muted, one with a hand raised and one wearing initials, with the call bar floating over the stage's foot.",
        preview:
            PEOPLE +
            `
render(h(S.TooltipProvider, null, h(S.CallStage, { bar: h(S.CallBar, { muted: false, onMutedChange: function () {}, onLeave: function () {} }) },
    h(S.CallTile, { name: 'Ada Berg', image: ADA }),
    h(S.CallTile, { name: 'Grace Holm', image: GRACE, muted: true }),
    h(S.CallTile, { name: 'Linus Dahl', image: LINUS, handRaised: true }),
    h(S.CallTile, { name: 'Margaret Lund', muted: true }))))`,
    },
    {
        name: 'CallTile',
        module: 'CallTile',
        group: 'Chat',
        height: 170,
        shows: "Four people's tiles: a picture with the ring of the one speaking, a muted microphone, a raised hand, and initials on a ground of the person's own color.",
        preview:
            PEOPLE +
            `
render(h(S.Columns, { count: 4, min: 'xs', gap: 'sm' },
    h(S.CallTile, { name: 'Grace Holm', color: 'violet', image: GRACE, speaking: true }),
    h(S.CallTile, { name: 'Linus Dahl', color: 'green', image: LINUS, muted: true }),
    h(S.CallTile, { name: 'Margaret Lund', color: 'pink', handRaised: true, muted: true }),
    h(S.CallTile, { name: 'Ada Berg', color: 'blue' })))`,
    },
    {
        name: 'ChannelHeader',
        module: 'ChannelHeader',
        group: 'Chat',
        height: 270,
        shows: "A channel's header three ways: a public channel with its topic, members, actions and views; a private one with a lock; and a direct conversation with the person's picture and presence.",
        icons: ['Pin', 'Search', 'Ellipsis', 'MessageSquare', 'FileText'],
        preview:
            PEOPLE +
            NOOP +
            `
var actions = [
    { id: 'pins', label: 'Pinned messages', icon: h(S.Icons.Pin, { 'aria-hidden': true }) },
    { id: 'search', label: 'Search in the channel', icon: h(S.Icons.Search, { 'aria-hidden': true }) },
    { id: 'more', label: 'More actions', icon: h(S.Icons.Ellipsis, { 'aria-hidden': true }) },
];
var tabs = [
    { id: 'messages', label: 'Messages', icon: h(S.Icons.MessageSquare, { 'aria-hidden': true }) },
    { id: 'files', label: 'Files', icon: h(S.Icons.FileText, { 'aria-hidden': true }) },
    { id: 'pins', label: 'Pins', icon: h(S.Icons.Pin, { 'aria-hidden': true }) },
];
var members = [{ name: 'grace', image: GRACE }, { name: 'linus', image: LINUS }, { name: 'margaret', image: MARGARET }, { name: 'ada', image: ADA }];
render(h(S.TooltipProvider, null, h(S.Stack, { gap: '2xl' },
    h(S.ChannelHeader, { name: 'harbor-ops', topic: 'Deploys, runs and incidents for harbor. On call this week: grace.', onDetails: noop,
        members: members, memberCount: 12, onMembers: noop, actions: actions, tabs: tabs }),
    h(S.ChannelHeader, { name: 'on-call-handover', private: true, topic: 'Who holds the pager, and what they hand over.', onDetails: noop,
        members: members.slice(0, 2), memberCount: 2, onMembers: noop, actions: actions }),
    h(S.ChannelHeader, { name: 'grace', kind: 'direct', image: GRACE, presence: 'active', onDetails: noop, actions: actions.slice(1) }))))`,
    },
    {
        name: 'ChannelList',
        module: 'ChannelList',
        group: 'Chat',
        height: 720,
        shows: "A team chat's sidebar at full height: the find field, places, then Starred, Projects, Channels and Direct messages; unread entries in the foreground weight, mentions with a count, a muted channel faint, and harbor-ops open on a wash.",
        icons: ['Star', 'FolderKanban', 'Hash', 'MessagesSquare', 'Bookmark', 'SendHorizontal', 'PenSquare'],
        preview:
            PEOPLE +
            `
function icon(name) { return h(S.Icons[name], { 'aria-hidden': true }) }
var channels = [
    { id: 'harbor-ops', label: 'harbor-ops', kind: 'channel' },
    { id: 'juniper-launch', label: 'juniper-launch', kind: 'channel', unread: true },
    { id: 'deploys', label: 'deploys', kind: 'channel', unread: true, muted: true },
    { id: 'on-call', label: 'on-call', kind: 'private', unread: true, mentions: 2 },
];
var direct = [
    { id: 'dm-ada', label: 'ada (you)', kind: 'direct', person: { name: 'ada', color: 'blue', image: ADA }, presence: 'active' },
    { id: 'dm-grace', label: 'grace', kind: 'direct', person: { color: 'violet', image: GRACE }, presence: 'active', unread: true, mentions: 1 },
    { id: 'dm-linus', label: 'linus', kind: 'direct', person: { color: 'green', image: LINUS }, presence: 'away', unread: true },
    { id: 'dm-margaret', label: 'margaret', kind: 'direct', person: { color: 'pink' }, presence: 'offline' },
];
var sections = [
    { id: 'starred', title: 'Starred', icon: icon('Star'), entries: [{ id: 'star-harbor', label: 'harbor', kind: 'channel', unread: true }] },
    { id: 'projects', title: 'Projects', icon: icon('FolderKanban'), onAdd: function () {}, entries: [
        { id: 'larkspur', label: 'larkspur', kind: 'channel', unread: true, mentions: 4 },
        { id: 'juniper-qa', label: 'juniper-qa', kind: 'channel' },
    ] },
    { id: 'channels', title: 'Channels', icon: icon('Hash'), entries: channels, onAdd: function () {} },
    { id: 'direct', title: 'Direct messages', icon: icon('MessagesSquare'), entries: direct, onAdd: function () {} },
];
var places = [
    { id: 'threads', label: 'Threads', icon: icon('MessagesSquare'), count: 2 },
    { id: 'saved', label: 'Saved', icon: icon('Bookmark') },
    { id: 'drafts', label: 'Drafts and sent', icon: icon('SendHorizontal') },
];
function Sidebar() {
    var active = React.useState('harbor-ops'), query = React.useState('');
    return h(S.ChannelList, {
        className: 'h-full w-64 border-r border-border-strong',
        title: 'Tidevann',
        actions: h(S.IconButton, { label: 'New message', size: 'md' }, icon('PenSquare')),
        find: true, query: query[0], onQueryChange: query[1],
        places: places, sections: sections, active: active[0], onSelect: active[1],
    });
}
render(h(S.TooltipProvider, null, h('div', { className: 'h-[680px]' }, h(Sidebar))))`,
    },
    {
        name: 'ChatMessage',
        module: 'ChatMessage',
        group: 'Chat',
        height: 450,
        shows: "A morning in a team chat under the Today divider: ada's message with a thread under it, a run of linus's messages with a file and an edit, the line where unread messages begin, grace's reply with reactions, and who is typing.",
        icons: ['Check', 'Rocket'],
        preview:
            PEOPLE +
            `
function noop() {}
var menu = [
    h(S.DropdownMenuItem, { key: 'link' }, 'Copy link'),
    h(S.DropdownMenuItem, { key: 'unread' }, 'Mark unread'),
    h(S.DropdownMenuSeparator, { key: 'rule' }),
    h(S.DropdownMenuItem, { key: 'edit' }, 'Edit message'),
];
var bar = { onReaction: noop, onReply: noop, menu: menu };
function message(props, text) { return h(S.ChatMessage, Object.assign({}, bar, props), h(S.Markdown, { content: text })) }
function Messages() {
    var reactions = React.useState([
        { id: 'done', icon: h(S.Icons.Check, { 'aria-hidden': true }), label: 'Done', count: 2, mine: true },
        { id: 'shipped', icon: h(S.Icons.Rocket, { 'aria-hidden': true }), label: 'Shipped', count: 3 },
    ]);
    function react(id) {
        reactions[1](reactions[0].map(function (r) { return r.id === id ? Object.assign({}, r, { mine: !r.mine, count: r.count + (r.mine ? -1 : 1) }) : r }));
    }
    return h(S.ChatDay, { label: 'Today' },
        message({ author: 'ada', image: ADA, time: '09:12', timeTitle: 'Friday, November 6 at 09:12', onOpenThread: noop,
            thread: { count: 3, people: [{ name: 'grace', image: GRACE }, { name: 'linus', image: LINUS }], last: 'today at 09:40' } },
            'Morning. \\u0060nightly-export\\u0060 failed at **validate** again: 37 rows carry an amount that is not a number.'),
        message({ author: 'linus', image: LINUS, time: '09:41', files: [{ id: 'f1', name: 'orders-failed.csv', kind: 'file', detail: 'CSV, 4 KB' }] },
            'Here are the rows that failed, from the run\\'s output.'),
        message({ author: 'linus', time: '09:42', continued: true, editedAt: 'today at 09:44' },
            '**@ada** is \\u006012,50\\u0060 a decimal comma? Then the locale fixes most of them.'),
        h(S.ChatNewDivider),
        message({ author: 'grace', image: GRACE, time: '09:47', reactions: reactions[0], onReact: react },
            'Probably. juniper switched its export to \\u0060nb-NO\\u0060 on Monday. I will parse with the locale in \\u0060transform\\u0060.'),
        h(S.ChatTyping, null, 'ada is typing'));
}
render(h(S.TooltipProvider, null, h(Messages)))`,
    },
    {
        name: 'CommentThread',
        module: 'CommentThread',
        group: 'Chat',
        height: 580,
        shows: 'The field to write a new comment over three comments on a run: the first pinned by its owner, the second with its replies open, and each with likes and a menu.',
        icons: ['Flag', 'Pencil'],
        preview:
            PEOPLE +
            `
var comments = [
    { id: 'c1', author: 'grace', image: GRACE, time: '3 weeks ago', body: 'The rebuild-index run now takes nine minutes instead of forty. The steps that changed are in the run graph.', likes: 128, pinned: true, creator: true },
    { id: 'c2', author: 'ada', image: ADA, time: '2 weeks ago', body: 'The validate step is where most of it went. Does it still check every row?', likes: 34, liked: true, replies: [
        { id: 'c2r1', author: 'grace', image: GRACE, time: '2 weeks ago', body: 'Every row, but in batches of a thousand.', likes: 9, creator: true },
        { id: 'c2r2', author: 'linus', image: LINUS, time: '1 week ago', body: 'Went back to the run graph three times.', likes: 2, edited: true },
    ] },
    { id: 'c3', author: 'margaret', image: MARGARET, time: '10 days ago', body: 'Which worker does it run on now? It looks like worker-2, but the logs still say worker-1.', likes: 5 },
];
function menu(comment) {
    return [
        comment.author === 'ada' ? h(S.DropdownMenuItem, { key: 'edit' }, h(S.Icons.Pencil, { 'aria-hidden': true }), 'Edit') : null,
        h(S.DropdownMenuItem, { key: 'report' }, h(S.Icons.Flag, { 'aria-hidden': true }), 'Report'),
    ];
}
function Thread() {
    var list = React.useState(comments);
    function like(comment) {
        function flip(items) { return items.map(function (one) { return one.id === comment.id ? Object.assign({}, one, { liked: !one.liked }) : Object.assign({}, one, { replies: one.replies && flip(one.replies) }) }) }
        list[1](flip(list[0]));
    }
    return h(S.Stack, { gap: 'lg', className: 'max-w-2xl' },
        h(S.CommentComposer, { author: 'ada', image: ADA }),
        h(S.CommentThread, { comments: list[0], viewer: { name: 'ada', image: ADA }, pinnedBy: 'grace', openReplies: ['c2'],
            onLike: like, onReply: function () {}, menu: menu }));
}
render(h(S.TooltipProvider, null, h(Thread)))`,
    },
    {
        name: 'Composer',
        module: 'Composer',
        group: 'Chat',
        height: 320,
        shows: "The assistant's message composer empty, and holding a two-line question with two files and a picture attached.",
        preview: `
var picture = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="112" height="112"><rect width="112" height="112" fill="#dbe4f0"/><path d="M0 84 L30 54 L52 74 L78 40 L112 76 L112 112 L0 112Z" fill="#7a93b8"/><circle cx="82" cy="26" r="10" fill="#f2c14e"/></svg>');
function Live(props) {
    var value = React.useState(props.initial), files = React.useState(props.files || []), busy = React.useState(false);
    return h(S.Composer, {
        value: value[0], onValueChange: value[1],
        onSend: function () { value[1](''); files[1]([]); busy[1](true) },
        onStop: function () { busy[1](false) }, busy: busy[0],
        attachments: files[0],
        onAttach: function () {},
        onRemove: function (id) { files[1](files[0].filter(function (f) { return f.id !== id })) },
    });
}
render(h(S.TooltipProvider, null, h(S.Stack, { gap: 'xl', className: 'mx-auto w-full max-w-3xl' },
    h(Live, { initial: '' }),
    h(Live, { initial: 'Why did nightly-export fail last night?\\nThe log says validate rejected 37 rows.', files: [
        { id: 'a', name: 'orders-2026-10.csv', kind: 'file', detail: 'CSV, 2.1 MB' },
        { id: 'b', name: 'validate.log', kind: 'file', detail: '14 KB' },
        { id: 'c', name: 'dashboard.png', kind: 'image', url: picture },
    ] }))))`,
    },
    {
        name: 'Conversation',
        module: 'Conversation',
        group: 'Chat',
        height: 680,
        shows: 'A whole channel at a set height: the header with its views, how the channel started, a day of ada, grace and linus talking about nightly-export, who is typing, and the composer at the foot.',
        icons: ['Pin', 'Search', 'Ellipsis', 'MessageSquare', 'FileText', 'Hash', 'Check'],
        preview:
            PEOPLE +
            `
function noop() {}
function icon(name) { return h(S.Icons[name], { 'aria-hidden': true }) }
var bar = { onReaction: noop, onReply: noop };
function message(props, text) { return h(S.ChatMessage, Object.assign({}, bar, props), h(S.Markdown, { content: text })) }
var members = [{ name: 'grace', image: GRACE }, { name: 'linus', image: LINUS }, { name: 'ada', image: ADA }];
function Channel() {
    var tab = React.useState('messages'), draft = React.useState('');
    return h(S.Conversation, {
        header: h(S.ChannelHeader, {
            name: 'harbor-ops', topic: 'Deploys, runs and incidents for harbor. On call this week: grace.', onDetails: noop,
            members: members, memberCount: 12, onMembers: noop,
            actions: [{ id: 'pins', label: 'Pinned messages', icon: icon('Pin') }, { id: 'search', label: 'Search in the channel', icon: icon('Search') }, { id: 'more', label: 'More actions', icon: icon('Ellipsis') }],
            tabs: [{ id: 'messages', label: 'Messages', icon: icon('MessageSquare') }, { id: 'files', label: 'Files', icon: icon('FileText') }, { id: 'pins', label: 'Pins', icon: icon('Pin') }],
            tab: tab[0], onTabChange: tab[1],
        }),
        typing: 'ada is typing',
        composer: h(S.MessageComposer, { value: draft[0], onValueChange: draft[1], onSend: function () { draft[1]('') }, attach: true, onMention: noop,
            defaultFormatting: false, words: { placeholder: 'Message #harbor-ops' } }),
    },
        h(S.ConversationStart, { icon: icon('Hash'), title: 'harbor-ops' }, 'grace created this channel on October 2. It is the start of #harbor-ops.'),
        h(S.ChatDay, { label: 'Yesterday' },
            message({ author: 'grace', image: GRACE, time: '16:02', reactions: [{ id: 'done', icon: icon('Check'), label: 'Done', count: 3, mine: true }], onReact: noop },
                'The deploy of **harbor-api 1.4.0** is done. The rollout took 6 minutes and no run was interrupted.'),
            message({ author: 'linus', image: LINUS, time: '16:05' }, 'Nice. \\u0060nightly-export\\u0060 still writes to the old bucket; I will move it tomorrow.')),
        h(S.ChatDay, { label: 'Today' },
            message({ author: 'ada', image: ADA, time: '09:12', onOpenThread: noop,
                thread: { count: 2, people: [{ name: 'grace', image: GRACE }, { name: 'linus', image: LINUS }], last: 'today at 09:40' } },
                'Morning. \\u0060nightly-export\\u0060 failed at **validate** again: 37 rows carry an amount that is not a number.'),
            h(S.ChatNewDivider),
            message({ author: 'grace', image: GRACE, time: '09:47' }, 'Probably the decimal commas. juniper switched its export to \\u0060nb-NO\\u0060 on Monday.'),
            message({ author: 'linus', image: LINUS, time: '09:52' }, 'I will parse amounts with the locale in \\u0060transform\\u0060 and keep \\u0060validate\\u0060 strict.')));
}
render(h(S.TooltipProvider, null, h('div', { className: 'h-[640px]' }, h(Channel))))`,
    },
    {
        name: 'ConversationHistory',
        module: 'ConversationHistory',
        group: 'Chat',
        height: 500,
        shows: 'The conversations beside a chat, grouped under Pinned, Today and Earlier, newest first in each, with the current one filled; times read against a fixed afternoon.',
        preview: `
var NOW = new Date(2026, 10, 8, 16, 30).getTime();
var HOUR = 3600000, DAY = 24 * HOUR;
var conversations = [
    { id: 'c1', title: 'Why nightly-export failed', time: NOW - 0.4 * HOUR },
    { id: 'c2', title: 'Retry policy for sync-inventory', time: NOW - 3 * HOUR, pinned: true },
    { id: 'c3', title: 'Rebuild the index without downtime', time: NOW - 5 * HOUR },
    { id: 'c4', title: 'A digest for the harbor team', time: NOW - 1.2 * DAY },
    { id: 'c5', title: 'Rules for import-orders validation', time: NOW - 3 * DAY, pinned: true },
    { id: 'c6', title: 'Scheduler time zones', time: NOW - 9 * DAY },
    { id: 'c7', title: 'Moving juniper to the new worker', time: NOW - 40 * DAY },
    { id: 'c8', title: 'Upload step timeouts on example.org', time: NOW - 400 * DAY },
];
function History() {
    var list = React.useState(conversations), current = React.useState('c1');
    function edit(id, change) { list[1](list[0].map(function (one) { return one.id === id ? Object.assign({}, one, change) : one })) }
    return h(S.ConversationHistory, {
        className: 'h-full', conversations: list[0], current: current[0], now: NOW, onSelect: current[1],
        onRename: function (id, title) { edit(id, { title: title }) },
        onPin: function (id, pinned) { edit(id, { pinned: pinned }) },
        onDelete: function (id) { list[1](list[0].filter(function (one) { return one.id !== id })) },
    });
}
render(h('div', { className: 'h-[460px] w-80 max-w-full' }, h(History)))`,
    },
    {
        name: 'EmojiPicker',
        module: 'EmojiPicker',
        group: 'Chat',
        height: 450,
        shows: 'The full emoji list on a card: the search, Recent first, then every group, and a tab per group along the bottom.',
        preview: `
var recent = ['\\u{1F44D}', '\\u2764\\uFE0F', '\\u{1F389}', '\\u{1F680}', '\\u2705', '\\u{1F440}', '\\u{1F64F}', '\\u{1F525}', '\\u{1F602}', '\\u{1F914}'];
function Picker() {
    var list = React.useState(recent), tone = React.useState(0), picked = React.useState(undefined);
    return h(S.Stack, { gap: 'sm', align: 'start' },
        h(S.Surface, { className: 'w-fit max-w-full' }, h(S.EmojiPicker, {
            autoFocus: false, recent: list[0], onRecentChange: list[1], skinTone: tone[0], onSkinToneChange: tone[1],
            onSelect: function (emoji, name) { picked[1](emoji + ' ' + name) },
        })),
        h('p', { className: 'text-sm text-muted-foreground' }, picked[0] === undefined ? 'Nothing picked yet' : 'Picked ' + picked[0]));
}
render(h(S.TooltipProvider, null, h(Picker)))`,
    },
    {
        name: 'Letter',
        module: 'Letter',
        group: 'Chat',
        height: 500,
        shows: 'A thread of three letters about a cutover: the first folded to its first words, the second open, and the latest open with its recipients, a plan and two files.',
        icons: ['FileText', 'FileSpreadsheet'],
        preview:
            PEOPLE +
            `
var grace = { name: 'grace', address: 'grace@example.org', image: GRACE };
var linus = { name: 'linus', address: 'linus@example.org', image: LINUS };
var plan = 'The plan for Saturday:\\n\\n' +
    '1. **06:00** stop the scheduler and run \\u0060sync-inventory\\u0060 once by hand\\n' +
    '2. **08:00** switch the api to \\u0060harbor.example.org\\u0060\\n' +
    '3. **09:00** start the scheduler again\\n\\n' +
    'I have attached the checklist and the cutover plan.';
var files = [
    { id: 'checklist', name: 'harbor-launch-checklist.pdf', detail: 'PDF, 240 KB', icon: h(S.Icons.FileText, { 'aria-hidden': true }) },
    { id: 'plan', name: 'cutover-plan.csv', detail: 'CSV, 12 KB', icon: h(S.Icons.FileSpreadsheet, { 'aria-hidden': true }) },
];
function Thread() {
    var open = React.useState(['second']);
    function fold(id) { return function (next) { open[1](next ? open[0].concat(id) : open[0].filter(function (each) { return each !== id })) } }
    return h('section', { 'aria-label': 'Thread' },
        h(S.Letter, { from: linus, to: ['grace', 'me'], time: 'Yesterday, 17:05', snippet: 'Saturday works. The scheduler has to stop before sync-inventory runs.',
            open: open[0].indexOf('first') !== -1, onOpenChange: fold('first') },
            h('p', { className: 'text-sm' }, 'Saturday works. The scheduler has to stop before sync-inventory runs.')),
        h(S.Letter, { from: grace, to: ['linus', 'me'], time: 'Today, 08:10', snippet: 'Agreed. I will write the plan up this morning.',
            open: open[0].indexOf('second') !== -1, onOpenChange: fold('second') },
            h('p', { className: 'text-sm' }, 'Agreed. I will write the plan up this morning.')),
        h(S.Letter, { from: grace, to: ['me', 'linus', 'margaret'], time: 'Today, 09:42', attached: true, foldable: false },
            h(S.Markdown, { content: plan }),
            h(S.AttachmentList, { files: files })));
}
render(h(Thread))`,
    },
    {
        name: 'MessageComposer',
        module: 'MessageComposer',
        group: 'Chat',
        height: 200,
        shows: "A team chat's composer with the format bar over a draft holding bold, code and a list, Write and Preview at its end, and the row of actions with Send.",
        preview: `
var draft = '**validate** now reads amounts with the \\u0060nb-NO\\u0060 locale. Of the 37 rows it rejected last night:\\n- 35 pass with a decimal comma\\n- 2 still carry \\u0060n/a\\u0060 and need a fix at the source';
function Live() {
    var value = React.useState(draft);
    function noop() {}
    return h(S.MessageComposer, {
        value: value[0], onValueChange: value[1], onSend: function () { value[1]('') },
        onAttach: noop, onEmoji: noop, onMention: noop, onSendLater: noop,
        words: { placeholder: 'Message #harbor-ops' },
    });
}
render(h(S.TooltipProvider, null, h(Live)))`,
    },
    {
        name: 'MessageRow',
        module: 'MessageRow',
        group: 'Chat',
        height: 380,
        shows: 'A mail list column: unread rows in the foreground weight, one checked, one starred, one open, with attachments, thread counts and project labels.',
        preview: `
var harbor = { id: 'harbor', label: 'harbor', color: 'var(--kind-blue)' };
var juniper = { id: 'juniper', label: 'juniper', color: 'var(--kind-green)' };
var rows = [
    { id: 'a', from: 'Grace', subject: 'Harbor launch checklist', snippet: 'Linus is right about the cutover window. I have attached the final checklist.', time: '09:42', unread: true, attachment: true, count: 4, labels: [harbor] },
    { id: 'b', from: 'Tidevann scheduler', subject: 'nightly-export failed at validate', snippet: '37 rows of orders-2026-10.csv were rejected.', time: '08:15', unread: true },
    { id: 'c', from: 'Margaret', subject: 'Re: sync-inventory schedule', snippet: 'Every hour on weekdays works for the warehouse. Weekends can stay at once a day.', time: 'Nov 3', count: 5, labels: [juniper] },
    { id: 'd', from: 'Linus', subject: 'Photos from the harbor site visit', snippet: 'Twelve photos of the loading dock and the new office.', time: 'Nov 3', attachment: true, labels: [harbor] },
];
function toggle(list, id, on) { return on ? list.concat(id) : list.filter(function (each) { return each !== id }) }
function Rows() {
    var checked = React.useState(['b']), starred = React.useState(['a']);
    return h(S.Surface, { className: 'mx-auto w-full max-w-xl' }, rows.map(function (row) {
        return h(S.MessageRow, Object.assign({ key: row.id }, row, {
            open: row.id === 'c',
            checked: checked[0].indexOf(row.id) !== -1, onCheckedChange: function (on) { checked[1](toggle(checked[0], row.id, on)) },
            starred: starred[0].indexOf(row.id) !== -1, onStarredChange: function (on) { starred[1](toggle(starred[0], row.id, on)) },
        }));
    }));
}
render(h(Rows))`,
    },
    {
        name: 'ReactionBar',
        module: 'ReactionBar',
        group: 'Chat',
        height: 160,
        shows: "The quick reactions with the more button that opens the full list, and under a message the reactions given as counts, the reader's own drawn chosen.",
        preview: `
var recent = ['\\u{1F680}', '\\u2705', '\\u{1F440}', '\\u{1F64F}', '\\u{1F525}'];
function Bar() {
    var given = React.useState([]);
    return h(S.ReactionBar, { selected: given[0], picker: { recent: recent }, onReact: function (emoji) {
        given[1](given[0].indexOf(emoji) !== -1 ? given[0].filter(function (e) { return e !== emoji }) : given[0].concat(emoji));
    } });
}
function Counts() {
    var reactions = React.useState([
        { id: '\\u{1F44D}', icon: '\\u{1F44D}', label: 'thumbs up', count: 3, mine: true },
        { id: '\\u{1F389}', icon: '\\u{1F389}', label: 'party popper', count: 1 },
    ]);
    function react(id) {
        reactions[1](reactions[0].map(function (r) { return r.id === id ? Object.assign({}, r, { mine: !r.mine, count: r.count + (r.mine ? -1 : 1) }) : r }));
    }
    return h(S.Stack, { gap: 'sm', className: 'max-w-md' },
        h('p', { className: 'text-sm' }, 'nightly-export finished in 4 minutes, the fastest run this month.'),
        h(S.ReactionChips, { reactions: reactions[0], onReact: react, onReaction: function () {}, bar: { picker: { recent: recent } } }));
}
render(h(S.TooltipProvider, null, h(S.Stack, { gap: 'xl', align: 'start' }, h(Bar), h(Counts))))`,
    },
    {
        name: 'ToolCalls',
        module: 'ToolCall',
        group: 'Chat',
        height: 140,
        shows: 'The tools an assistant called while looking into a failed run, each with its name and state: done, failed, running and waiting.',
        preview: `
var calls = [
    { id: '1', name: 'runs.get', args: { job: 'import-orders', run: 'run_01JCF8Q2' }, result: { state: 'failed', failed_step: 'validate', duration_ms: 4180 }, status: 'done', duration: '0.2s' },
    { id: '2', name: 'runs.log', args: { run: 'run_01JCF8Q2', step: 'validate', tail: 50 }, result: '37 rows failed: amount is not a number', status: 'error', duration: '0.4s' },
    { id: '3', name: 'docs.search', args: { query: 'rows.filter' }, status: 'running' },
    { id: '4', name: 'jobs.diff', args: { job: 'import-orders' }, status: 'pending' },
];
render(h(S.TooltipProvider, null, h('div', { className: 'mx-auto max-w-3xl' }, h(S.ToolCalls, { calls: calls }))))`,
    },
    {
        name: 'UsageLine',
        module: 'UsageLine',
        group: 'Chat',
        height: 400,
        shows: "What an answer cost and how fast it came: under an assistant's reply about a failed run, then a slow answer and one still streaming.",
        icons: ['WavesHorizontal'],
        preview: `
var answer = '\\u0060nightly-export\\u0060 stopped at the \\u0060validate\\u0060 step: **37 of 2,184 rows** had an \\u0060amount\\u0060 that was not a number, mostly decimal commas like \\u006012,50\\u0060.';
render(h(S.TooltipProvider, null, h(S.Stack, { gap: 'xl', className: 'max-w-3xl' },
    h(S.AssistantReply, { mark: h(S.Icons.WavesHorizontal, { 'aria-hidden': true }), name: 'tide-7b-instruct', time: '09:42', content: answer, onRetry: function () {} },
        h(S.UsageLine, { input: 184, output: 86, firstToken: 130, rate: 77.4, latency: 1120 })),
    h(S.Stack, { gap: 'xs' }, h('p', { className: 'text-help text-muted-foreground' }, 'A slow answer'),
        h(S.UsageLine, { input: 2412, output: 1204, firstToken: 1840, rate: 64.2, latency: 18400 })),
    h(S.Stack, { gap: 'xs' }, h('p', { className: 'text-help text-muted-foreground' }, 'Still streaming'),
        h(S.UsageLine, { input: 184, output: 31, firstToken: 240, rate: 48.1, latency: 880, live: true })))))`,
    },

    // ---------------------------------------------------------------- files and attachments
    {
        name: 'AssetGrid',
        module: 'AssetGrid',
        group: 'Files',
        height: 280,
        shows: "A harbor scene's assets as tiles: a scene, materials, clips, scripts and prefabs by their kind's icon, a sky and two textures with a picture, and one chosen.",
        preview: `
function swatch(body) { return 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="128" height="128">' + body + '</svg>') }
var dusk = swatch('<rect width="64" height="64" fill="#e59a6b"/><rect width="64" height="34" fill="#3c4a78"/><circle cx="44" cy="38" r="9" fill="#f6c76a"/><rect y="44" width="64" height="20" fill="#2f4d63"/>');
var cookie = swatch('<rect width="64" height="64" fill="#111"/><circle cx="32" cy="32" r="20" fill="#eee"/><circle cx="32" cy="32" r="9" fill="#888"/>');
var wood = swatch('<rect width="64" height="64" fill="#a8743f"/><path d="M0 12h64M0 26h64M0 40h64M0 54h64" stroke="#7b5129" stroke-width="2"/><path d="M20 0v12M44 12v14M12 26v14M36 40v14M52 54v10" stroke="#7b5129" stroke-width="2"/>');
var assets = [
    { id: 'pier-scene', name: 'Pier scene', kind: 'scene' },
    { id: 'planks', name: 'Planks', kind: 'material' },
    { id: 'water', name: 'Water', kind: 'material' },
    { id: 'foghorn', name: 'foghorn', kind: 'audio' },
    { id: 'gulls', name: 'gulls', kind: 'audio' },
    { id: 'beam', name: 'beam.lua', kind: 'script' },
    { id: 'buoy-bob', name: 'buoy_bob.lua', kind: 'script' },
    { id: 'skiff', name: 'Skiff', kind: 'prefab' },
    { id: 'trawler', name: 'Trawler', kind: 'prefab' },
    { id: 'dusk', name: 'Dusk', kind: 'sky', thumbnail: dusk },
    { id: 'beam-cookie', name: 'beam_cookie', kind: 'image', thumbnail: cookie },
    { id: 'wood-albedo', name: 'wood_albedo', kind: 'image', thumbnail: wood },
];
render(h(S.TooltipProvider, null, h(S.AssetGrid, { label: 'Harbor', items: assets, defaultSelected: ['beam'] })))`,
    },
    {
        name: 'AttachmentList',
        module: 'AttachmentList',
        group: 'Files',
        height: 220,
        shows: "A letter's files as tiles, wrapping when the row runs out of room: a spreadsheet, a config, a schema and a picture; then files on their way up, one with its share done.",
        icons: ['FileSpreadsheet', 'FileJson'],
        preview: `
var shot = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="128" height="128"><rect width="64" height="64" fill="#eef1f5"/><g fill="#c2453b"><rect x="8" y="10" width="48" height="6" rx="2"/><rect x="8" y="22" width="34" height="6" rx="2"/></g><g fill="#9aa5b4"><rect x="8" y="34" width="48" height="6" rx="2"/><rect x="8" y="46" width="40" height="6" rx="2"/></g></svg>');
var files = [
    { id: 'orders', name: 'orders-2026-10.csv', detail: 'CSV, 2.1 MB', icon: h(S.Icons.FileSpreadsheet, { 'aria-hidden': true }) },
    { id: 'config', name: 'nightly-export.yaml', detail: 'YAML, 0.6 KB' },
    { id: 'schema', name: 'import-orders.schema.json', detail: 'JSON, 3.4 KB', icon: h(S.Icons.FileJson, { 'aria-hidden': true }) },
    { id: 'shot', name: 'rejections.png', detail: 'PNG, 184 KB', image: shot },
];
render(h(S.Stack, { gap: 'lg', className: 'max-w-2xl' },
    h(S.AttachmentList, { files: files, onOpen: function () {}, onDownload: function () {} }),
    h(S.AttachmentList, { files: [Object.assign({}, files[1], { uploading: true, progress: 0.42 }), Object.assign({}, files[2], { uploading: true })], onCancel: function () {} })))`,
    },
    {
        name: 'FileList',
        module: 'FileList',
        group: 'Files',
        height: 510,
        shows: 'A folder as rows, newest first: a subfolder, a table, a JSON summary, pictures with thumbnails, a config, a report and an archive, two selected and one open; the headers sort.',
        helpers: { module: 'components/FileList.shared', names: ['sortFiles'] },
        preview: `
function thumb(body) { return 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="96" height="96">' + body + '</svg>') }
var dusk = thumb('<rect width="64" height="64" fill="#e59a6b"/><rect width="64" height="34" fill="#3c4a78"/><circle cx="44" cy="38" r="9" fill="#f6c76a"/><rect y="44" width="64" height="20" fill="#2f4d63"/>');
var coast = thumb('<rect width="64" height="64" fill="#a9c7de"/><path d="M0 46 L20 30 L36 40 L64 24 V64 H0Z" fill="#5d7a5a"/><rect x="40" y="14" width="6" height="16" fill="#f4f1ea"/><rect x="40" y="10" width="6" height="4" fill="#c2453b"/>');
var files = [
    { id: 'exports', name: 'exports', kind: 'folder', modified: 'Nov 4, 02:01', modifiedAt: '2026-11-04T02:01', owner: 'ada' },
    { id: 'orders', name: 'orders-2026-11-04.csv', kind: 'table', size: 48210, modified: 'Nov 4, 02:00', modifiedAt: '2026-11-04T02:00', owner: 'ada' },
    { id: 'summary', name: 'run-summary.json', kind: 'json', size: 1204, modified: 'Nov 4, 02:01', modifiedAt: '2026-11-04T02:01', owner: 'linus' },
    { id: 'dusk', name: 'harbor-at-dusk.png', kind: 'image', size: 2840000, modified: 'Nov 2, 18:44', modifiedAt: '2026-11-02T18:44', owner: 'grace', thumbnail: dusk },
    { id: 'bergen', name: 'site-bergen.jpg', kind: 'image', size: 3120000, modified: 'Nov 2, 11:20', modifiedAt: '2026-11-02T11:20', owner: 'grace', thumbnail: coast },
    { id: 'readme', name: 'README.md', kind: 'text', size: 342, modified: 'Nov 1, 09:15', modifiedAt: '2026-11-01T09:15', owner: 'grace' },
    { id: 'backup', name: 'exports-2026-10.zip', kind: 'archive', size: 31400000, modified: 'Nov 1, 00:30', modifiedAt: '2026-11-01T00:30', owner: 'ada' },
    { id: 'schedule', name: 'sync-inventory.yaml', kind: 'code', size: 228, modified: 'Oct 29, 16:50', modifiedAt: '2026-10-29T16:50', owner: 'linus' },
    { id: 'report', name: 'review-q3.pdf', kind: 'pdf', size: 912000, modified: 'Oct 12, 13:05', modifiedAt: '2026-10-12T13:05', owner: 'margaret' },
];
function Folder() {
    var sort = React.useState({ key: 'modified', direction: 'desc' }), selected = React.useState(['orders', 'summary']);
    return h(S.FileList, { entries: S.sortFiles(files, sort[0]), sort: sort[0], onSortChange: sort[1],
        selected: selected[0], onSelectedChange: selected[1], active: 'dusk', onOpen: function () {}, className: 'min-h-0' });
}
render(h(S.Stack, { gap: 'none', className: 'h-[470px]' }, h(Folder)))`,
    },
    {
        name: 'FilePreview',
        module: 'FilePreview',
        group: 'Files',
        height: 600,
        shows: "A file's contents by its kind: a picture, a CSV as a table, JSON and YAML highlighted, and an archive that has no preview. A PDF needs a real file, so it is left out here.",
        preview:
            HARBOR +
            `
var csv = 'site,visits,orders,revenue\\nOslo,412,388,48210.50\\nBergen,240,201,19820.00\\nLisbon,318,290,30112.75\\nPorto,122,109,9840.10\\nReykjav\\u00edk,64,51,4210.00\\n';
var json = JSON.stringify({ job: 'nightly-export', state: 'succeeded', steps: [{ name: 'fetch', rows: 2184 }, { name: 'validate', rows: 2147, rejected: 37 }] }, null, 4);
var yaml = 'job: sync-inventory\\nschedule: "0 */4 * * *"\\nsteps:\\n  - fetch:\\n      url: https://api.example.org/inventory\\n  - upload:\\n      host: files.example.org\\n';
render(h(S.TooltipProvider, null, h(S.Columns, { count: 3, min: 'xs' },
    h(S.Section, { title: 'Image' }, h(S.FilePreview, { name: 'harbor-at-dusk.png', kind: 'image', src: HARBOR })),
    h(S.Section, { title: 'CSV' }, h(S.FilePreview, { name: 'sites.csv', kind: 'table', text: csv, maxRows: 4 })),
    h(S.Section, { title: 'JSON' }, h(S.FilePreview, { name: 'run-summary.json', kind: 'json', text: json })),
    h(S.Section, { title: 'Code' }, h(S.FilePreview, { name: 'sync-inventory.yaml', kind: 'code', text: yaml })),
    h(S.Section, { title: 'No preview' }, h(S.FilePreview, { name: 'exports-2026-10.zip', kind: 'archive' })))))`,
    },
    {
        name: 'ImageAnnotations',
        module: 'ImageAnnotations',
        group: 'Files',
        height: 400,
        shows: 'A picture of a harbor at dusk with boxes over what was found, each numbered with its label and confidence; the boxes are given in shares of the picture, so they hold at any size.',
        preview:
            HARBOR +
            `
var boxes = [
    { id: 'boat-near', x: 0.14, y: 0.64, w: 0.17, h: 0.18, label: 'boat', confidence: 0.94 },
    { id: 'boat-far', x: 0.615, y: 0.72, w: 0.195, h: 0.165, label: 'boat', confidence: 0.88 },
    { id: 'sun', x: 0.625, y: 0.365, w: 0.2, h: 0.265, label: 'sun', confidence: 0.71 },
    { id: 'breakwater', x: 0.415, y: 0.605, w: 0.175, h: 0.065, label: 'breakwater', confidence: 0.46 },
];
render(h(S.ImageAnnotations, { src: HARBOR, alt: 'A harbor at dusk', boxes: boxes, numbered: true, className: 'max-w-xl' }))`,
    },
    {
        name: 'ImageLightbox',
        module: 'ImageLightbox',
        group: 'Overlays',
        height: 520,
        shows: 'A chart an assistant drew, opened full screen over the page from its thumbnail, on the dim ground with its zoom and close controls.',
        preview: `
var bars = [120, 160, 140, 190, 210, 180, 230, 250, 220, 260, 280, 270].map(function (height, i) {
    return '<rect x="' + (30 + i * 50) + '" y="' + (300 - height) + '" width="34" height="' + height + '" rx="3"/>';
}).join('');
var chart = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="320" viewBox="0 0 640 320">' +
    '<rect width="640" height="320" fill="#f6f7f9"/><g fill="#3b82f6">' + bars + '</g>' +
    '<text x="30" y="30" font-family="sans-serif" font-size="16" fill="#111">Runs per month, 2026</text></svg>');
render(h(S.TooltipProvider, null, h(S.Stack, { gap: 'xl', className: 'mx-auto max-w-3xl' },
    h('p', { className: 'text-sm' }, 'The chart the assistant drew:'),
    h(S.ImageLightbox, { src: chart, alt: 'Runs per month, 2026', className: 'w-80', defaultOpen: true }))))`,
    },
    {
        name: 'SourceSheet',
        module: 'SourceSheet',
        group: 'Code and documents',
        height: 560,
        shows: "A job's stored record opened from View source: a sheet from the right holding the JSON, highlighted, with a copy button.",
        preview: `
var record = {
    code: 'nightly-export', project: 'larkspur', owner: 'ada',
    schedule: { every: 'day', at: '02:00', timezone: 'UTC' },
    last_run: { state: 'failed', started: '2026-11-04T02:00:04Z', duration_ms: 4180, failed_step: 'validate' },
    labels: ['exports', 'orders'], paused: false,
};
function Source() {
    var open = React.useState(true);
    return h(S.Stack, { gap: 'xl' },
        h(S.Row, { gap: 'md' },
            h('span', { className: 'font-mono text-sm' }, 'nightly-export'),
            h(S.Button, { size: 'sm', variant: 'outline', onClick: function () { open[1](true) } }, 'View source')),
        h(S.SourceSheet, { open: open[0], onOpenChange: open[1], title: 'nightly-export', description: 'The job as the server stores it.', value: record }));
}
render(h(S.TooltipProvider, null, h(Source)))`,
    },
    {
        name: 'UploadTray',
        module: 'UploadTray',
        group: 'Files',
        height: 590,
        shows: 'Uploads on their way, two going, one done and one failed with Retry, beside a finished tray; under them, files dragged over a folder, its frame saying where they go.',
        preview: `
var uploads = [
    { id: 'u1', name: 'site-trondheim.jpg', size: 3420000, state: 'uploading', progress: 0.64 },
    { id: 'u2', name: 'orders-2026-11-05.csv', size: 49100, state: 'uploading', progress: 0.18 },
    { id: 'u3', name: 'site-tromso.jpg', size: 2210000, state: 'done' },
    { id: 'u4', name: 'inventory-dump.json', size: 212000000, state: 'failed', error: 'Larger than the 100 MB a file may be' },
];
var entries = [
    { id: 'exports', name: 'exports', kind: 'folder' },
    { id: 'orders', name: 'orders-2026-11-04.csv', kind: 'table', size: 48210 },
    { id: 'summary', name: 'run-summary.json', kind: 'json', size: 1204 },
    { id: 'readme', name: 'README.md', kind: 'text', size: 342 },
    { id: 'schedule', name: 'sync-inventory.yaml', kind: 'code', size: 228 },
];
function noop() {}
render(h(S.TooltipProvider, null, h(S.Stack, { gap: 'xl' },
    h(S.Row, { gap: 'xl', align: 'start', wrap: true },
        h(S.UploadTray, { uploads: uploads, onRetry: noop, onCancel: noop }),
        h(S.UploadTray, { uploads: uploads.filter(function (u) { return u.state !== 'uploading' }), onRetry: noop, onClear: noop })),
    h(S.DropZone, { open: true, onFiles: noop, words: { detail: 'The files go into harbor/shared/review.' } },
        h(S.FileGrid, { entries: entries })))))`,
    },
]
