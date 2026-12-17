/** The design system's parts from docs/components.md's Code, text and documents; Drag and drop; Dashboard frame. */
import type { Part } from '../parts'

export const parts: Part[] = [
    // ---------------------------------------------------------------- code and documents
    {
        name: 'AnsiText',
        module: 'AnsiText',
        group: 'Code and documents',
        height: 264,
        shows: "A run's output as the program printed it, its ANSI colors drawn in the theme's inks, and a line of output inside a sentence.",
        preview: `
var E = '\\u001b[';
var RUN = [
    E + '1mtidevann run nightly-export' + E + '0m ' + E + '2m(project harbor, worker 3)' + E + '0m',
    E + '32m\\u2713' + E + '0m fetch      ' + E + '2m1.2s' + E + '0m   4,812 rows from ' + E + '4mapi.example.org' + E + '24m',
    E + '32m\\u2713' + E + '0m transform  ' + E + '2m0.8s' + E + '0m   4,790 rows, 22 dropped',
    E + '33m!' + E + '0m validate   ' + E + '2m0.3s' + E + '0m   ' + E + '33m3 warnings' + E + '0m: missing ' + E + '3mcountry' + E + '23m on rows 17, 204, 381',
    E + '31m\\u2717' + E + '0m upload     ' + E + '2m4.1s' + E + '0m   ' + E + '1;31mconnection reset' + E + '0m by ' + E + '36mstorage.example.org' + E + '0m',
    E + '90m-' + E + '0m notify     ' + E + '9mskipped' + E + '29m after a failure',
    '',
    E + '1;31mfailed' + E + '0m in 6.4s \\u00b7 retry with ' + E + '1mtidevann runs retry 4812 --from upload' + E + '0m',
].join('\\n');
render(h('div', { className: 'flex max-w-3xl flex-col gap-4' },
    h(S.AnsiText, { block: true, text: RUN }),
    h('p', { className: 'text-body' },
        'The last line was ', h(S.AnsiText, { text: E + '1;31mfailed' + E + '0m in 6.4s at ' + E + '36mupload' + E + '0m' }), ', so the notify step was skipped.')))`,
    },
    {
        name: 'ApiPlayground',
        module: 'ApiPlayground',
        group: 'Code and documents',
        height: 1000,
        shows: "A request to Tidevann's server and its answer: the presets beside the builder, the 200 with its time over the JSON body, and the request in the sent list.",
        preview: `
var JOBS = [
    { name: 'nightly-export', project: 'harbor', state: 'succeeded' },
    { name: 'sync-inventory', project: 'harbor', state: 'failed' },
    { name: 'rebuild-index', project: 'juniper', state: 'running' },
];
// The server's answers stand in a small table here; nothing is sent over the network.
function answerFor(request) {
    if (request.method === 'GET' && request.path === '/jobs') {
        var project = (request.params.find(function (p) { return p.name === 'project' }) || {}).value;
        var items = JOBS.filter(function (job) { return project === undefined || job.project === project });
        return { status: 200, statusText: 'OK', ms: 18, body: JSON.stringify({ total: items.length, items: items }, null, 2) };
    }
    return { status: 404, statusText: 'Not Found', ms: 18, body: JSON.stringify({ error: 'Nothing answers ' + request.method + ' ' + request.path + '.' }, null, 2) };
}
var PRESETS = [
    { title: 'Reads', note: 'A list answers twenty to a page, newest first.', presets: [
        { id: 'jobs', method: 'GET', path: '/jobs', description: 'Every job, with its project and last state.' },
        { id: 'harbor', method: 'GET', path: '/jobs', params: [{ name: 'project', value: 'harbor' }], description: "harbor's jobs alone." },
        { id: 'job', method: 'GET', path: '/jobs/nightly-export', description: 'One job, read by its name.' },
    ] },
    { title: 'Operations', presets: [
        { id: 'run', method: 'POST', path: '/jobs/rebuild-index/runs', body: '{\\n  "reason": "rebuild after the upload"\\n}', description: 'Queues a run of a job now.' },
    ] },
];
var asked = { method: 'GET', path: '/jobs', params: [{ name: 'project', value: 'harbor' }] };
var SENT = { request: asked, answer: answerFor(asked) };
function Playground() {
    var history = React.useState([SENT]);
    return h(S.ApiPlayground, {
        send: function (request) { return Promise.resolve(answerFor(request)) },
        base: 'https://records.example.org/api',
        presets: PRESETS,
        paramHints: function (path) { return path === '/jobs' ? [{ name: 'project', description: 'Only the jobs of one project.' }, { name: 'state', description: 'Only the jobs whose last run ended so.' }] : [] },
        headers: { Accept: 'application/json' },
        note: 'The path is under the server base. Every request carries Accept: application/json.',
        defaultRequest: asked,
        defaultSent: SENT,
        history: history[0],
        onSent: function (one) { history[1]([one].concat(history[0]).slice(0, 20)) },
    });
}
render(h(Playground))`,
    },
    {
        name: 'Code',
        module: 'Code',
        group: 'Code and documents',
        height: 528,
        shows: 'Code highlighted in the code colors: a TypeScript file with its line numbers and one line marked, and a job definition in YAML beside a query in SQL.',
        preview: `
var RETRY = [
    "import { type Run, startRun } from './runs'",
    '',
    '/** Starts a failed run again from the step that failed. */',
    'export async function retry(run: Run, limit = 3): Promise<Run | null> {',
    "    if (run.state !== 'failed' || run.attempt >= limit) return null",
    "    const from = run.steps.find((step) => step.state === 'failed')?.name ?? 'fetch'",
    '    return startRun({ job: run.job, from, attempt: run.attempt + 1 })',
    '}',
].join('\\n');
var JOB = ['job: nightly-export', 'schedule: "0 2 * * *"   # 02:00 UTC', 'steps:', '  - fetch', '  - transform', '  - name: upload', '    retries: 2', '    enabled: true'].join('\\n');
var SLOW = ['SELECT job, count(*) AS runs, avg(seconds) AS mean', 'FROM runs', "WHERE state = 'succeeded'", 'GROUP BY job', 'HAVING avg(seconds) > 120;'].join('\\n');
render(h('div', { className: 'flex flex-col gap-4' },
    h(S.Code, { value: RETRY, language: 'typescript', title: 'retry.ts', lineNumbers: true, highlight: [5] }),
    h('div', { className: 'grid grid-cols-2 gap-4' },
        h(S.Code, { value: JOB, language: 'yaml', title: 'nightly-export.yaml' }),
        h(S.Code, { value: SLOW, language: 'sql', title: 'slow-runs.sql' }))))`,
    },
    {
        name: 'CodeEditor',
        module: 'CodeEditor',
        group: 'Code and documents',
        height: 600,
        shows: "Editors in fields: a job's definition in YAML with a line marked by the check under it, a stored record read only in JSON, and a plain filter with no line numbers.",
        preview: `
var JOB = ['code: nightly-export', 'schedule: every day at 02:00', 'steps:', '  fetch:', '    from: https://api.example.org/orders', '    since: 24h', '  validate:', '    schema: orders', '    on_invalid: fail', '  upload:', '    to: s3://larkspur-exports/orders/', ''].join('\\n');
var RECORD = { code: 'nightly-export', project: 'larkspur', owner: 'ada', schedule: { every: 'day', at: '02:00', timezone: 'UTC' }, labels: ['exports', 'orders'], paused: false };
function Editors() {
    var job = React.useState(JOB);
    var query = React.useState('');
    return h('div', { className: 'flex flex-col gap-6' },
        h(S.Field, { id: 'definition', label: 'Definition', error: 'Line 9 fails the check: on_invalid must be warn or skip.' },
            h(S.CodeEditor, { label: 'Definition', language: 'yaml', value: job[0], onValueChange: job[1], marks: [{ line: 9, tone: 'error' }], className: 'h-72' })),
        h('div', { className: 'grid grid-cols-2 gap-6' },
            h(S.Field, { id: 'record', label: 'Stored record', hint: 'Read only.' },
                h(S.CodeEditor, { label: 'Stored record', language: 'json', value: JSON.stringify(RECORD, null, 2), readOnly: true, className: 'h-48' })),
            h(S.Field, { id: 'query', label: 'Filter', hint: 'Plain text, no line numbers.' },
                h(S.CodeEditor, { label: 'Filter', value: query[0], onValueChange: query[1], lineNumbers: false, placeholder: 'state = failed and project = larkspur', className: 'h-24' }))));
}
render(h(Editors))`,
    },
    {
        name: 'DiffView',
        module: 'DiffView',
        group: 'Code and documents',
        height: 384,
        shows: "Two versions of import-orders' definition as one list of lines, the removed marked - and the added +, with the counts beside the file name.",
        preview: `
var BEFORE = ['code: import-orders', 'schedule: every day at 02:00', 'steps:', '  fetch:', '    uses: http.get', '  validate:', '    uses: rows.check', '    with: { rules: orders, on_invalid: fail }', ''].join('\\n');
var AFTER = ['code: import-orders', 'schedule: every hour', 'steps:', '  fetch:', '    uses: http.get', '  transform:', '    uses: rows.filter', '    with: { where: "try_cast(amount as double) is not null" }', '  validate:', '    uses: rows.check', '    with: { rules: orders, on_invalid: warn }', ''].join('\\n');
render(h(S.DiffView, { title: 'import-orders.yaml', before: BEFORE, after: AFTER }))`,
    },
    {
        name: 'DocumentTabs',
        module: 'DocumentTabs',
        group: 'Code and documents',
        height: 240,
        shows: "Three notes open in a work area, the second with changes not saved yet, over the note shown, with a new note button at the strip's end.",
        icons: ['FileText', 'CalendarDays', 'Plus'],
        preview: `
var NOTES = [
    { id: 'export', label: 'Nightly export', icon: S.Icons.FileText, title: 'Runbooks / Nightly export' },
    { id: 'retry', label: 'Retry a run', icon: S.Icons.FileText, dirty: true, title: 'Runbooks / Retry a run' },
    { id: 'today', label: '2026-11-09', icon: S.Icons.CalendarDays, title: 'Daily / 2026-11-09' },
];
function Tabs() {
    var tabs = React.useState(NOTES);
    var active = React.useState('export');
    var shown = tabs[0].find(function (tab) { return tab.id === active[0] });
    return h(S.TooltipProvider, null, h('div', { className: 'flex h-[208px] flex-col overflow-hidden rounded-surface border border-border' },
        h(S.DocumentTabs, {
            tabs: tabs[0],
            active: active[0],
            onActiveChange: active[1],
            onRemove: function (id) { tabs[1](tabs[0].filter(function (tab) { return tab.id !== id })) },
            end: h(S.IconButton, { label: 'New note', size: 'xs' }, h(S.Icons.Plus)),
        }),
        h('div', { className: 'flex-1 overflow-y-auto p-6' },
            h(S.Markdown, { scale: 'document', content: shown ? '# ' + shown.label + '\\n\\nRuns every day at 02:00 and uploads the orders to the archive.' : 'No note is open.' }))));
}
render(h(Tabs))`,
    },
    {
        name: 'EditPreview',
        module: 'EditPreview',
        group: 'Code and documents',
        height: 480,
        shows: 'Markdown in the editor beside the page it makes, each pane under its title; the preview follows every keystroke.',
        preview: `
var PAGE = [
    '# Send digest',
    '',
    "Every Monday at 09:00 the **send-digest** job mails each project's owner a summary of the week.",
    '',
    '## What it holds',
    '',
    '- The runs of the week, by state: succeeded, failed, cancelled and skipped.',
    '- The slowest step of each job, and how its time moved since last week.',
    '- Who is on call next.',
    '',
    '> [!TIP]',
    '> A project with no runs that week gets no mail.',
    '',
].join('\\n');
function Editor() {
    var value = React.useState(PAGE);
    return h('div', { className: 'flex h-[448px] flex-col' }, h(S.EditPreview, {
        edit: h(S.CodeEditor, { value: value[0], onValueChange: value[1], language: 'markdown', wrap: true, label: 'The page as markdown' }),
        preview: h(S.Markdown, { content: value[0], scale: 'document' }),
        words: { edit: 'Markdown' },
        className: 'flex-1',
    }));
}
render(h(Editor))`,
    },
    {
        name: 'InlineCode',
        module: 'InlineCode',
        group: 'Code and documents',
        height: 136,
        shows: 'Values in the code face inside a sentence, then neutral, muted and each status tone, and bare beside a title.',
        preview: `
render(h('div', { className: 'flex max-w-xl flex-col gap-4' },
    h('p', { className: 'text-sm' }, 'nightly-export uploads to ', h(S.InlineCode, { value: 'files.example.org' }), ' as ', h(S.InlineCode, { value: 'run-4812' }), ' finishes its validate step.'),
    h('div', { className: 'flex flex-wrap items-center gap-3 text-sm' },
        h(S.InlineCode, { value: 'run-4812' }),
        h(S.InlineCode, { value: 'harbor', tone: 'muted' }),
        h(S.InlineCode, { value: 'exit 1', tone: 'critical' }),
        h(S.InlineCode, { value: 'retry 2 of 3', tone: 'warning' }),
        h(S.InlineCode, { value: 'queued', tone: 'info' }),
        h(S.InlineCode, { value: 'exit 0', tone: 'good' })),
    h('div', { className: 'flex items-baseline gap-2' },
        h('span', { className: 'text-base font-semibold' }, 'Sync inventory'),
        h(S.InlineCode, { value: 'sync-inventory', tone: 'muted', bare: true, size: 'xs' }))))`,
    },
    {
        name: 'LogView',
        module: 'LogView',
        group: 'Code and documents',
        height: 344,
        shows: "A failed run's log: times, levels and the step each line came from, a warning and an error in their inks; under it the same log folded at the edge with rows searched.",
        preview: `
var LOG = [
    { at: '14:02:11.204', level: 'info', source: 'fetch', text: 'GET /v1/exports/orders-2026-10.csv?project=larkspur' },
    { at: '14:02:11.902', level: 'info', source: 'fetch', text: 'read 2,184 rows in 0.7s' },
    { at: '14:02:12.010', level: 'debug', source: 'transform', text: 'map: amount = try_cast(amount as double)' },
    { at: '14:02:12.115', level: 'warning', source: 'transform', text: '37 rows carry an amount that does not parse' },
    { at: '14:02:13.420', level: 'error', source: 'validate', text: 'rules orders: field amount must be a number (37 rows), first at row 412: {"order":"ord-10412","month":"2026-10","amount":"n/a"}' },
    { at: '14:02:13.421', level: 'info', source: 'run', text: 'failed after 2.2s' },
];
render(h('div', { className: 'flex flex-col gap-4' },
    h(S.LogView, { lines: LOG, className: 'max-h-72' }),
    h(S.LogView, { lines: LOG, wrap: true, query: 'rows' })))`,
    },
    {
        name: 'Markdown',
        module: 'Markdown',
        group: 'Code and documents',
        height: 600,
        shows: 'A Tidevann runbook in markdown: a heading, a numbered list, a highlighted shell command, a table of who owns each step, and a note callout.',
        preview: `
var FENCE = '\\u0060\\u0060\\u0060';
var RUNBOOK = [
    '# Retry a failed run',
    '',
    'When **nightly-export** fails, the run stops at the failed step and the steps after it are skipped. Most failures clear on a retry from that step.',
    '',
    '## Steps',
    '',
    "1. Open the run in Runs and read the failed step's log.",
    '2. Fix the cause, or wait for the service it needs.',
    '3. Retry from the failed step:',
    '',
    FENCE + 'sh',
    'tidevann runs retry 4812 --from upload',
    FENCE,
    '',
    '## Who to ask',
    '',
    '| Step | Owner | Service |',
    '| --- | --- | --- |',
    '| fetch | ada | api |',
    '| transform | grace | worker |',
    '| upload | linus | worker |',
    '| notify | margaret | scheduler |',
    '',
    '> [!NOTE]',
    '> A run retried three times without success pages the person on call.',
].join('\\n');
render(h('div', { className: 'max-w-3xl' }, h(S.Markdown, { content: RUNBOOK, scale: 'document' })))`,
    },
    {
        name: 'PlainMarkdown',
        module: 'PlainMarkdown',
        group: 'Code and documents',
        height: 272,
        shows: 'Markdown with no math or diagram engine: the formula stays as written and a mermaid fence is drawn as code, under a heading and over a note callout.',
        preview: `
var TICK = '\\u0060';
var PLAIN = [
    '## Retry policy',
    '',
    'A step is tried again up to its ' + TICK + 'retries' + TICK + ', waiting $2^n$ seconds before try $n$.',
    '',
    TICK + TICK + TICK + 'mermaid',
    'flowchart LR',
    '  fetch --> transform --> validate --> upload',
    TICK + TICK + TICK,
    '',
    '> [!NOTE]',
    '> The schedule is in UTC.',
].join('\\n');
render(h('div', { className: 'max-w-2xl' }, h(S.PlainMarkdown, { content: PLAIN })))`,
    },
    {
        name: 'ProseText',
        module: 'ProseText',
        group: 'Code and documents',
        height: 192,
        shows: "A server's words with the parts in backticks drawn as code, an unmatched backtick drawn as written, and a problem said in one line, as an error and as a warning.",
        preview: `
var TICK = '\\u0060';
function code(text) { return text.split('|').join(TICK) }
render(h('div', { className: 'flex max-w-xl flex-col gap-3' },
    h('p', { className: 'text-sm' }, h(S.ProseText, { text: code('Set |base_url| on the service, then run |jobs check| again.') })),
    h('p', { className: 'text-sm text-muted-foreground' }, h(S.ProseText, { text: code('The step |fetch| wrote 0 rows, so |validate| was skipped.') })),
    h('p', { className: 'text-sm' }, h(S.ProseText, { text: code('An unmatched backtick is drawn as written: |oops') })),
    h(S.ProblemLine, null, code('The schedule |0 2 * * 8| has no day 8.')),
    h(S.ProblemLine, { tone: 'warning' }, code('|sync-inventory| has not run for two hours.'))))`,
    },
    {
        name: 'ShowMore',
        module: 'ShowMore',
        group: 'Code and documents',
        height: 296,
        shows: 'A prompt folded to two lines under the settings it ran with, an Edit button at its end and Show more under it; below, the same text opened with Show less.',
        icons: ['Pencil'],
        preview: `
var NOTE = 'Write a short note to the team about why nightly-export failed last night. Say which step failed, how many rows it rejected and why, and what we changed so it does not happen again. Keep it under two hundred words, plain and without blame, and end with the one thing we are still watching.';
render(h('div', { className: 'flex max-w-xl flex-col gap-4' },
    h(S.Surface, { className: 'p-(--density-panel-pad)' },
        h(S.ShowMore, {
            head: h('p', { className: 'font-mono text-xs text-muted-foreground' }, 'failure-note, temperature 0.7, max 1,024 tokens'),
            actions: h(S.Button, { size: 'sm', variant: 'ghost', className: 'text-muted-foreground' }, h(S.Icons.Pencil, { 'aria-hidden': true }), 'Edit'),
        }, NOTE)),
    h(S.ShowMore, { defaultOpen: true }, NOTE)))`,
    },

    // ---------------------------------------------------------------- drag and drop
    {
        name: 'DragDrop',
        module: 'DragDrop',
        group: 'Drag and drop',
        height: 360,
        shows: "Two parts in one drag scope: notes in an inbox, ordered among themselves and dragged into a folder of the runbooks' tree beside it.",
        icons: ['FileText', 'Folder', 'FolderOpen'],
        preview: `
function move(list, from, to) { var next = list.slice(); var item = next.splice(from, 1)[0]; next.splice(to, 0, item); return next }
function folder(id, children) { return { id: id, label: id, icon: S.Icons.Folder, openIcon: S.Icons.FolderOpen, children: children } }
function file(id, label) { return { id: id, label: label, icon: S.Icons.FileText } }
var INBOX = [
    { id: 'n-restart', title: 'Restart the worker after a deploy' },
    { id: 'n-export', title: 'Where the export files land' },
    { id: 'n-digest', title: 'Change the digest time' },
];
var RUNBOOKS = [
    folder('harbor', [file('harbor-export', 'Run the nightly export'), file('harbor-keys', 'Rotate the archive keys')]),
    folder('juniper', [file('juniper-sync', 'Retry a failed sync')]),
    folder('larkspur', []),
    file('oncall', 'On call'),
];
// Puts a node into the folder 'into' (or the top level) at 'index'.
function put(nodes, into, index, node) {
    if (into === null) { var top = nodes.slice(); top.splice(index, 0, node); return top }
    return nodes.map(function (each) {
        if (each.id === into) { var kids = (each.children || []).slice(); kids.splice(index, 0, node); return Object.assign({}, each, { children: kids }) }
        return each;
    });
}
function ListToTree() {
    var inbox = React.useState(INBOX);
    var nodes = React.useState(RUNBOOKS);
    return h(S.DragDrop, null, h('div', { className: 'mx-auto grid max-w-3xl grid-cols-2 gap-6' },
        h(S.Section, { title: 'Inbox', meta: String(inbox[0].length) },
            h(S.SortableList, {
                label: 'Inbox', kind: 'note', items: inbox[0],
                itemKey: function (note) { return note.id },
                itemLabel: function (note) { return note.title },
                onMove: function (from, to) { inbox[1](move(inbox[0], from, to)) },
                renderItem: function (note) { return h(S.ListRow, { title: note.title, icon: h(S.Icons.FileText, { className: 'size-4', 'aria-hidden': true }) }) },
            })),
        h(S.Section, { title: 'Runbooks', flush: true },
            h(S.Tree, {
                label: 'Runbooks', nodes: nodes[0], selectionMode: 'none', defaultExpanded: ['harbor'], className: 'p-1',
                accepts: function (drag) { return drag.kind === 'note' },
                onDrop: function (drag, into, index) {
                    inbox[1](inbox[0].filter(function (each) { return each.id !== drag.value.id }));
                    nodes[1](put(nodes[0], into, index, file(drag.value.id, drag.value.title)));
                },
            }))));
}
render(h(ListToTree))`,
    },
    {
        name: 'DragSource',
        module: 'DragSource',
        group: 'Drag and drop',
        height: 300,
        shows: "Jobs as things that drag to a target elsewhere on the page, each with the grip that picks it up from the keyboard, beside the projects' tree that takes them.",
        icons: ['Folder', 'FolderOpen', 'Workflow'],
        preview: `
var JOBS = ['nightly-export', 'sync-inventory', 'rebuild-index', 'send-digest'];
function job(name) { return { id: name, label: name, icon: S.Icons.Workflow } }
var PROJECTS = [
    { id: 'harbor', label: 'harbor', icon: S.Icons.Folder, openIcon: S.Icons.FolderOpen, children: [job('import-orders')] },
    { id: 'juniper', label: 'juniper', icon: S.Icons.Folder, openIcon: S.Icons.FolderOpen, children: [] },
    { id: 'larkspur', label: 'larkspur', icon: S.Icons.Folder, openIcon: S.Icons.FolderOpen, children: [] },
];
function Job(props) {
    return h(S.DragSource, { drag: { kind: 'job', label: props.name, value: props.name, compact: true } }, function (source) {
        return h('li', Object.assign({ ref: source.ref }, source.press),
            h('div', { className: 'flex items-center gap-1' },
                h(S.DragSourceGrip, { source: source, label: 'Drag ' + props.name, size: 'xs' }),
                h(S.Chip, { tone: 'outline' }, h('span', { className: 'font-mono' }, props.name))));
    });
}
function Jobs() {
    var loose = React.useState(JOBS);
    var nodes = React.useState(PROJECTS);
    return h(S.TooltipProvider, null, h(S.DragDrop, null, h('div', { className: 'mx-auto grid max-w-3xl grid-cols-2 gap-6' },
        h(S.Section, { title: 'Not in a project', meta: String(loose[0].length) },
            h('ul', { className: 'flex flex-col items-start gap-2' }, loose[0].map(function (name) { return h(Job, { key: name, name: name }) }))),
        h(S.Section, { title: 'Projects', flush: true },
            h(S.Tree, {
                label: 'Projects', nodes: nodes[0], selectionMode: 'none', defaultExpanded: ['harbor', 'juniper'], className: 'p-1',
                accepts: function (drag) { return drag.kind === 'job' },
                onDrop: function (drag, into) {
                    if (into === null) return;
                    loose[1](loose[0].filter(function (name) { return name !== drag.value }));
                    nodes[1](nodes[0].map(function (each) { return each.id === into ? Object.assign({}, each, { children: each.children.concat([job(drag.value)]) }) : each }));
                },
            })))));
}
render(h(Jobs))`,
    },
    {
        name: 'RailDrops',
        module: 'RailDrops',
        group: 'Drag and drop',
        height: 512,
        shows: 'A rail inside one drag scope: its dashboards dragged into another order by their rows, and its projects taking the jobs dragged onto them from the page beside it.',
        icons: ['House', 'LayoutDashboard', 'Folder'],
        preview: `
function move(list, from, to) { var next = list.slice(); var item = next.splice(from, 1)[0]; next.splice(to, 0, item); return next }
var BOARDS = [
    { id: 'overview', label: 'Overview', icon: S.Icons.LayoutDashboard, href: '#/d/overview', active: true },
    { id: 'harbor-exports', label: 'harbor exports', icon: S.Icons.LayoutDashboard, href: '#/d/harbor' },
    { id: 'juniper-sync', label: 'juniper sync', icon: S.Icons.LayoutDashboard, href: '#/d/juniper' },
];
var PLACED = { 'nightly-export': 'harbor', 'sync-inventory': 'juniper', 'rebuild-index': null, 'send-digest': null };
function Frame() {
    var boards = React.useState(BOARDS);
    var placed = React.useState(PLACED);
    var names = Object.keys(placed[0]);
    function project(id) {
        var held = names.filter(function (name) { return placed[0][name] === id }).length;
        return {
            id: id, label: id, icon: S.Icons.Folder, href: '#/p/' + id, count: held || undefined,
            drop: {
                accepts: function (drag) { return drag.kind === 'job' },
                onDrop: function (drag) { var next = Object.assign({}, placed[0]); next[drag.value] = id; placed[1](next) },
            },
        };
    }
    var groups = [
        { id: 'home', entries: [{ id: 'home', label: 'Home', icon: S.Icons.House, href: '#/' }] },
        { id: 'boards', title: 'Dashboards', entries: boards[0], onReorder: function (from, to) { boards[1](move(boards[0], from, to)) } },
        { id: 'projects', title: 'Projects', entries: ['harbor', 'juniper', 'larkspur'].map(project) },
    ];
    return h(S.TooltipProvider, null, h(S.RailDrops, null,
        h('div', { className: 'flex h-[480px] overflow-hidden rounded-surface border border-border bg-background' },
            h(S.Rail, { name: 'Tidevann', markHref: '#', groups: groups }),
            h('div', { className: 'flex-1 p-6' },
                h(S.Section, { title: 'Jobs', meta: 'Drag one onto a project' },
                    h(S.ListRows, { label: 'Jobs' }, names.map(function (name) {
                        return h(S.DragSource, { key: name, drag: { kind: 'job', label: name, value: name, compact: true } }, function (source) {
                            return h('div', Object.assign({ ref: source.ref }, source.press),
                                h(S.ListRow, { title: name, mono: true, detail: placed[0][name] || 'No project', aside: h(S.DragSourceGrip, { source: source, label: 'Drag ' + name, size: 'xs' }) }));
                        });
                    })))))));
}
render(h(Frame))`,
    },
    {
        name: 'RepeatedDrag',
        module: 'RepeatedDrag',
        group: 'Drag and drop',
        height: 472,
        shows: "A run's steps as a repeated group inside a drag scope: a grip before each step's number drags it to another place, beside Add, Move and Remove.",
        preview: `
function move(list, from, to) { var next = list.slice(); var item = next.splice(from, 1)[0]; next.splice(to, 0, item); return next }
var STEPS = [
    { key: 's1', code: 'fetch', retries: 3 },
    { key: 's2', code: 'transform', retries: 0 },
    { key: 's3', code: 'upload', retries: 5 },
];
function Steps() {
    var steps = React.useState(STEPS);
    var made = React.useState(4);
    function set(key, change) { steps[1](steps[0].map(function (step) { return step.key === key ? Object.assign({}, step, change) : step })) }
    return h(S.TooltipProvider, null, h(S.RepeatedDrag, null, h('div', { className: 'max-w-xl' },
        h(S.RepeatedGroup, {
            label: 'Steps',
            description: 'Run in order; a failed step is tried again up to its retries.',
            rows: steps[0],
            onAdd: function () { steps[1](steps[0].concat([{ key: 's' + made[0], code: '', retries: 0 }])); made[1](made[0] + 1) },
            onRemove: function (key) { steps[1](steps[0].filter(function (step) { return step.key !== key })) },
            onMove: function (from, to) { steps[1](move(steps[0], from, to)) },
            min: 1,
            max: 8,
            words: { item: function (place) { return 'Step ' + place } },
        }, function (key, index) {
            var step = steps[0][index];
            return h('div', { className: 'grid grid-cols-2 gap-3' },
                h(S.TextField, { id: key + '-code', label: 'Code', mono: true, value: step.code, onValueChange: function (code) { set(key, { code: code }) } }),
                h(S.NumberField, { id: key + '-retries', label: 'Retries', integer: true, min: 0, max: 10, stepper: true, value: step.retries, onValueChange: function (retries) { set(key, { retries: retries }) } }));
        }))));
}
render(h(Steps))`,
    },
    {
        name: 'SortableGroup',
        module: 'Sortable',
        group: 'Drag and drop',
        height: 448,
        shows: "A job's steps in the order they run, each dragged by its grip, and projects as cards put in order across a grid.",
        preview: `
function move(list, from, to) { var next = list.slice(); var item = next.splice(from, 1)[0]; next.splice(to, 0, item); return next }
var STEPS = [
    { id: 'fetch', detail: 'Read the orders from the api' },
    { id: 'transform', detail: 'Shape them into the export format' },
    { id: 'validate', detail: 'Check every row against the schema' },
    { id: 'upload', detail: 'Send the file to the archive' },
    { id: 'notify', detail: 'Tell ada and grace it is done' },
];
var PROJECTS = [
    { id: 'harbor', detail: 'Exports and the nightly reports', status: 'succeeded' },
    { id: 'juniper', detail: 'The inventory sync and its index', status: 'running' },
    { id: 'larkspur', detail: 'Digests sent to the team', status: 'failed' },
];
function Orders() {
    var steps = React.useState(STEPS);
    var projects = React.useState(PROJECTS);
    return h('div', { className: 'flex flex-col gap-6' },
        h('div', { className: 'max-w-md' }, h(S.SortableList, {
            label: 'Steps of nightly-export', items: steps[0],
            itemKey: function (step) { return step.id },
            itemLabel: function (step) { return step.id },
            onMove: function (from, to) { steps[1](move(steps[0], from, to)) },
            renderItem: function (step, at) { return h(S.ListRow, { title: h('span', { className: 'font-mono' }, step.id), detail: step.detail, aside: String(at.index + 1) }) },
        })),
        h(S.SortableGrid, {
            label: 'Projects', items: projects[0], minItemWidth: '14rem',
            itemKey: function (project) { return project.id },
            itemLabel: function (project) { return project.id },
            onMove: function (from, to) { projects[1](move(projects[0], from, to)) },
            renderItem: function (project) { return h(S.ItemCard, { code: project.id, description: project.detail, status: h(S.StatusChip, { status: project.status }) }) },
        }));
}
render(h(Orders))`,
    },

    // ---------------------------------------------------------------- dashboards
    {
        name: 'DashboardArrange',
        module: 'dashboard/DashboardArrange',
        group: 'Dashboards',
        height: 432,
        shows: "The job runs dashboard being arranged: each panel's head holds a grip, its width and a remove, and View draws the plain dashboard.",
        preview: `
var HIGH_IS_GOOD = [{ color: 'critical' }, { value: 95, color: 'warning' }, { value: 99, color: 'good' }];
var QUEUE_STEPS = [{ color: 'good' }, { value: 20, color: 'warning' }, { value: 40, color: 'critical' }];
var LOAD_STEPS = [{ color: 'good' }, { value: 70, color: 'warning' }, { value: 85, color: 'critical' }];
var FAILED_IS_BAD = [{ color: 'good' }, { value: 1, color: 'critical' }];
var RUNS = [118, 124, 131, 140, 152, 149, 161, 170, 166, 178, 184, 190];
var QUEUE = [12, 14, 18, 22, 19, 25, 31, 28, 24, 27, 30, 30];
var NAMES = { success: 'Success rate', runs: 'Runs', queue: 'Queue depth', load: 'Worker load', failures: 'Recent failures', jobs: 'Jobs this week' };
var MEASURES = [
    { key: 'success', label: 'Success', unit: '%', decimals: 1, thresholds: HIGH_IS_GOOD },
    { key: 'failures', label: 'Failures', thresholds: [{ color: 'good' }, { value: 25, color: 'warning' }, { value: 100, color: 'critical' }] },
];
var JOBS = [
    { key: 'nightly-export', label: 'nightly-export', values: { success: 99.4, failures: 4 } },
    { key: 'sync-inventory', label: 'sync-inventory', values: { success: 96.2, failures: 38 } },
    { key: 'rebuild-index', label: 'rebuild-index', values: { success: 88.1, failures: 112 } },
];
function panelOf(item) {
    var title = NAMES[item.id];
    if (item.id === 'success') return h(S.StatPanel, { title: title, value: 99.3, unit: '%', decimals: 1, thresholds: HIGH_IS_GOOD, sparkline: RUNS });
    if (item.id === 'runs') return h(S.StatPanel, { title: title, value: 3526, color: 'chart-2', sparkline: RUNS, delta: '+6%', compared: 'vs yesterday', good: true });
    if (item.id === 'queue') return h(S.StatPanel, { title: title, value: 30, thresholds: QUEUE_STEPS, sparkline: QUEUE });
    if (item.id === 'load') return h(S.StatPanel, { title: title, value: 72, unit: '%', thresholds: LOAD_STEPS, target: 85 });
    if (item.id === 'failures') return h(S.DashboardPanel, { title: title, flush: true },
        h(S.ListRows, { flush: true },
            h(S.ListRow, { title: 'rebuild-index', detail: 'worker-2, 04:12', mono: true, aside: h(S.StatusChip, { status: 'failed' }) }),
            h(S.ListRow, { title: 'send-digest', detail: 'worker-4, 07:00', mono: true, aside: h(S.StatusChip, { status: 'failed' }) })));
    return h(S.DashboardPanel, { title: title, flush: true }, h(S.ScoreTable, { columns: MEASURES, rows: JOBS, framed: false, fill: 'dot', nameHeader: 'Job' }));
}
var LAYOUT = [
    { id: 'success', span: 'quarter' },
    { id: 'runs', span: 'quarter' },
    { id: 'queue', span: 'quarter' },
    { id: 'load', span: 'quarter' },
    { id: 'jobs', span: 'half' },
    { id: 'failures', span: 'half' },
];
function Arranged() {
    var layout = React.useState(LAYOUT);
    var mode = React.useState('arrange');
    return h(S.TooltipProvider, null, h('div', { className: 'flex flex-col gap-3' },
        h('div', { className: 'flex items-center justify-between' },
            h('span', { className: 'text-section-title' }, 'Job runs'),
            h(S.Segmented, { label: 'Mode', value: mode[0], onValueChange: mode[1], options: [{ value: 'view', label: 'View' }, { value: 'arrange', label: 'Arrange' }] })),
        h(S.DashboardArrange, {
            layout: layout[0],
            onLayoutChange: layout[1],
            label: function (item) { return NAMES[item.id] },
            renderPanel: panelOf,
            arranging: mode[0] === 'arrange',
            dense: true,
        })));
}
render(h(Arranged))`,
    },
    {
        name: 'DashboardEditActions',
        module: 'dashboard/DashboardEdit',
        group: 'Dashboards',
        height: 200,
        shows: 'A dashboard in its edit mode: Cancel, Reset and Done in the head, and the panels with their arranging tools; Done keeps the draft, Cancel throws it away.',
        helpers: { module: 'components/dashboard/DashboardEdit', names: ['useDashboardEdit'] },
        preview: `
var HIGH_IS_GOOD = [{ color: 'critical' }, { value: 95, color: 'warning' }, { value: 99, color: 'good' }];
var RUNS = [118, 124, 131, 140, 152, 149, 161, 170, 166, 178, 184, 190];
var NAMES = { success: 'Success rate', runs: 'Runs', failed: 'Failed now' };
var LAYOUT = [{ id: 'success', span: 'third' }, { id: 'runs', span: 'third' }, { id: 'failed', span: 'third' }];
function panelOf(item) {
    if (item.id === 'success') return h(S.StatPanel, { title: NAMES.success, value: 99.3, unit: '%', decimals: 1, thresholds: HIGH_IS_GOOD, sparkline: RUNS });
    if (item.id === 'runs') return h(S.StatPanel, { title: NAMES.runs, value: 3526, color: 'chart-2', sparkline: RUNS, delta: '+6%', compared: 'vs yesterday', good: true });
    return h(S.StatPanel, { title: NAMES.failed, value: 0, thresholds: [{ color: 'good' }, { value: 1, color: 'critical' }], colorMode: 'background' });
}
function Edited() {
    var kept = React.useState(LAYOUT.slice(0, 2));
    // useDashboardEdit holds the draft; the actions below draw its buttons.
    var edit = S.useDashboardEdit({ layout: kept[0], defaultLayout: LAYOUT, onSave: kept[1] });
    // Shown in edit mode, as after a press on Edit.
    React.useEffect(function () { edit.edit() }, []);
    return h(S.TooltipProvider, null, h('div', { className: 'flex flex-col gap-3' },
        h('div', { className: 'flex items-center justify-between' },
            h('span', { className: 'text-section-title' }, 'Job runs'),
            h('div', { className: 'flex items-center gap-2' }, h(S.DashboardEditActions, { edit: edit }))),
        h(S.DashboardArrange, {
            layout: edit.layout,
            onLayoutChange: edit.change,
            label: function (item) { return NAMES[item.id] },
            renderPanel: panelOf,
            arranging: edit.editing,
            dense: true,
        })));
}
render(h(Edited))`,
    },
    {
        name: 'DashboardGrid',
        module: 'dashboard/DashboardGrid',
        group: 'Dashboards',
        height: 496,
        shows: "Key figures across the top, then the grid's panels in each state: figures kept but stale, a failed read with Retry, no data, and a panel of the app's own rows.",
        icons: ['TriangleAlert'],
        preview: `
render(h(S.TooltipProvider, null, h('div', { className: 'flex flex-col gap-3' },
    h(S.KpiRow, { items: [
        { id: 'runs', label: 'Runs today', value: '3,526', change: '+6%', good: true },
        { id: 'success', label: 'Success rate', value: '99.3', unit: '%', change: '+0.4 pts', good: true },
        { id: 'median', label: 'Median run', value: '4.2', unit: 's', change: '+0.3s', good: false },
        { id: 'queue', label: 'Queued', value: '30', note: 'on 4 workers' },
        { id: 'failed', label: 'Failed', value: '2', note: 'nightly-export, sync-inventory' },
    ] }),
    h(S.DashboardGrid, { dense: true },
        h(S.StatPanel, { title: 'Runs today', value: 248, stale: 'Updated 12 min ago', span: 'third' }),
        h(S.StatPanel, { title: 'Failed now', value: null, error: true, onRetry: function () {}, span: 'third' }),
        h(S.DashboardPanel, { title: 'Queue', subtitle: 'last hour', span: 'third', empty: true }),
        h(S.DashboardPanel, { title: 'Workers', subtitle: 'now', span: 'half', error: 'The workers could not be read.', technical: 'GET https://api.example.org/v1/workers: 503 Service Unavailable', onRetry: function () {} }),
        h(S.DashboardPanel, { title: 'Recent failures', subtitle: 'today', span: 'half', flush: true },
            h(S.ListRows, { flush: true },
                h(S.ListRow, { icon: h(S.Icons.TriangleAlert, { className: 'size-4 text-critical', 'aria-hidden': true }), title: 'rebuild-index', detail: 'worker-2, 04:12' }),
                h(S.ListRow, { icon: h(S.Icons.TriangleAlert, { className: 'size-4 text-critical', 'aria-hidden': true }), title: 'send-digest', detail: 'worker-4, 07:00' })))))))`,
    },
    {
        name: 'DashboardRow',
        module: 'dashboard/DashboardRow',
        group: 'Dashboards',
        height: 224,
        shows: 'Rows grouping panels: Overview open with its three tiles, Workers collapsed and saying how many panels it holds.',
        preview: `
var HIGH_IS_GOOD = [{ color: 'critical' }, { value: 95, color: 'warning' }, { value: 99, color: 'good' }];
var FAILED_IS_BAD = [{ color: 'good' }, { value: 1, color: 'critical' }];
var QUEUE_STEPS = [{ color: 'good' }, { value: 20, color: 'warning' }, { value: 40, color: 'critical' }];
var RUNS = [118, 124, 131, 140, 152, 149, 161, 170, 166, 178, 184, 190];
render(h(S.TooltipProvider, null, h('div', { className: 'flex flex-col gap-3' },
    h(S.DashboardRow, { title: 'Overview', count: 3 },
        h(S.StatPanel, { title: 'Success rate', value: 99.3, unit: '%', decimals: 1, thresholds: HIGH_IS_GOOD, sparkline: RUNS, span: 'third' }),
        h(S.StatPanel, { title: 'Runs', value: 3526, color: 'chart-2', sparkline: RUNS, span: 'third' }),
        h(S.StatPanel, { title: 'Failed now', value: 0, thresholds: FAILED_IS_BAD, colorMode: 'background', span: 'third' })),
    h(S.DashboardRow, { title: 'Workers', count: 2, defaultOpen: false },
        h(S.StatPanel, { title: 'Queue depth', value: 30, thresholds: QUEUE_STEPS, span: 'half' }),
        h(S.StatPanel, { title: 'Busy workers', value: 3, unit: 'of 4', span: 'half' })))))`,
    },
    {
        name: 'PanelFigure',
        module: 'dashboard/PanelFigure',
        group: 'Dashboards',
        height: 184,
        shows: "A panel's figure in its head beside the title: the runs so far against yesterday, and the failures, down and so good; then the figure alone.",
        preview: `
render(h('div', { className: 'flex flex-col gap-4' },
    h(S.DashboardGrid, { dense: true },
        h(S.DashboardPanel, { title: 'Runs', subtitle: 'today', span: 'half', flush: true, figure: { value: 81, change: '+40%', good: true, compared: 'vs. yesterday at this time' } },
            h(S.ListRows, { flush: true },
                h(S.ListRow, { title: 'nightly-export', mono: true, aside: '42' }),
                h(S.ListRow, { title: 'sync-inventory', mono: true, aside: '39' }))),
        h(S.DashboardPanel, { title: 'Failures', subtitle: 'today', span: 'half', flush: true, figure: { value: 17, unit: 'failed', change: '\\u22123', good: true, compared: 'vs. yesterday' } },
            h(S.ListRows, { flush: true },
                h(S.ListRow, { title: 'rebuild-index', mono: true, aside: '11' }),
                h(S.ListRow, { title: 'send-digest', mono: true, aside: '6' })))),
    h(S.PanelFigure, { value: '4.2', unit: 's', change: '+0.3s', good: false, compared: 'median run, vs. last week' })))`,
    },
    {
        name: 'PanelTools',
        module: 'dashboard/panel-tools',
        group: 'Dashboards',
        height: 152,
        shows: "Tools an app hands every panel inside it, drawn at the end of each panel's head beside the panel's own.",
        icons: ['Pin', 'Share2'],
        preview: `
var RUNS = [118, 124, 131, 140, 152, 149, 161, 170, 166, 178, 184, 190];
var tools = h('div', { className: 'flex items-center gap-1' },
    h(S.IconButton, { label: 'Pin to home', size: 'xs' }, h(S.Icons.Pin)),
    h(S.IconButton, { label: 'Share', size: 'xs' }, h(S.Icons.Share2)));
render(h(S.TooltipProvider, null, h(S.PanelToolsProvider, { tools: tools },
    h(S.DashboardGrid, { dense: true },
        h(S.StatPanel, { title: 'Runs', value: 3526, color: 'chart-2', sparkline: RUNS, span: 'third' }),
        h(S.StatPanel, { title: 'Queue depth', value: 30, span: 'third' }),
        h(S.DashboardPanel, { title: 'Last failure', span: 'third' },
            h('p', { className: 'text-sm' }, h('span', { className: 'font-mono' }, 'rebuild-index'), ' on worker-2 at 04:12'))))))`,
    },
    {
        name: 'ScoreTable',
        module: 'dashboard/ScoreTable',
        group: 'Dashboards',
        height: 490,
        shows: "Each site's monthly success rate, grouped by region, every cell tinted by its band and marked up or down against the month before.",
        preview: `
var SUCCESS = [{ color: 'critical' }, { value: 90, color: 'warning' }, { value: 97, color: 'good' }];
var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
var SITES = [
    { site: 'Oslo', region: 'Europe', rates: [98.4, 98.9, 97.2, 98.1, 99.0, 99.2] },
    { site: 'Lisbon', region: 'Europe', rates: [96.1, 95.4, 96.8, 97.3, 97.1, 98.0] },
    { site: 'Vienna', region: 'Europe', rates: [99.1, 99.3, 99.0, 98.7, 99.4, 99.5] },
    { site: 'Toronto', region: 'Americas', rates: [93.8, 92.1, 89.6, 91.4, 94.2, 95.7] },
    { site: 'Lima', region: 'Americas', rates: [null, 88.2, 90.5, 92.8, 93.1, 96.4] },
    { site: 'Osaka', region: 'Asia', rates: [97.8, 98.2, 98.6, 97.9, 98.8, 99.1] },
    { site: 'Pune', region: 'Asia', rates: [91.2, 93.6, 95.1, 94.4, 96.2, 97.4] },
];
var columns = MONTHS.map(function (month) { return { key: month, label: month } });
var rows = SITES.map(function (entry) {
    var values = {};
    MONTHS.forEach(function (month, index) { values[month] = entry.rates[index] });
    return { key: entry.site, label: entry.site, group: entry.region, values: values };
});
render(h(S.ScoreTable, { columns: columns, rows: rows, thresholds: SUCCESS, unit: '%', decimals: 1, trend: true, nameHeader: 'Site' }))`,
    },
    {
        name: 'StatPanel',
        module: 'dashboard/StatPanel',
        group: 'Dashboards',
        height: 176,
        shows: 'Two dashboard tiles: runs with a trend behind the figure, and a failure rate against yesterday.',
        preview: `
render(h('div', { className: 'grid max-w-2xl grid-cols-2 gap-3' },
    h('div', { className: 'h-36' }, h(S.StatPanel, { title: 'Runs today', value: 248, sparkline: [180, 196, 210, 205, 222, 236, 248], delta: '+12%', good: true, compared: 'vs yesterday' })),
    h('div', { className: 'h-36' }, h(S.StatPanel, { title: 'Failure rate', value: 1.6, decimals: 1, unit: '%', delta: '-0.4%', good: true, compared: 'vs yesterday' }))))`,
    },
    {
        name: 'ThresholdLegend',
        module: 'dashboard/ThresholdLegend',
        group: 'Dashboards',
        height: 152,
        shows: "A threshold scale's key: its bands named with their ranges and a no data swatch, then the same scale as one strip under its title.",
        preview: `
var SUCCESS = [{ color: 'critical' }, { value: 90, color: 'warning' }, { value: 97, color: 'good' }];
var BANDS = ['Behind', 'Close', 'On target'];
render(h('div', { className: 'flex flex-col gap-6' },
    h(S.ThresholdLegend, { thresholds: SUCCESS, labels: BANDS, unit: '%', noData: true }),
    h(S.ThresholdLegend, { thresholds: SUCCESS, labels: BANDS, unit: '%', layout: 'bar', title: 'Success rate', className: 'max-w-md' })))`,
    },
    {
        name: 'TimeRangePicker',
        module: 'dashboard/TimeRange',
        group: 'Dashboards',
        height: 412,
        shows: 'The range picker open, its presets beside a calendar for a range of its own, next to the refresh control with its interval.',
        preview: `
function Range() {
    var range = React.useState({ preset: '24h' });
    var interval = React.useState(30);
    var paused = React.useState(true);
    return h(S.TooltipProvider, null, h('div', { className: 'flex justify-end gap-2' },
        h(S.TimeRangePicker, { value: range[0], onValueChange: range[1], defaultMonth: new Date(2026, 9, 1), today: new Date(2026, 9, 20), defaultOpen: true }),
        h(S.RefreshControl, { onRefresh: function () {}, interval: interval[0], onIntervalChange: interval[1], intervals: [0, 5, 10, 30], paused: paused[0], onPausedChange: paused[1] })));
}
render(h(Range))`,
    },
    {
        name: 'VariablesBar',
        module: 'dashboard/VariablesBar',
        group: 'Dashboards',
        height: 72,
        shows: "A dashboard's variables: two dropdown filters and a toggle, with the time range and the refresh, held paused, at the end.",
        preview: `
var PROJECTS = [{ value: 'harbor', label: 'harbor' }, { value: 'juniper', label: 'juniper' }, { value: 'larkspur', label: 'larkspur' }];
var JOBS = [{ value: 'all', label: 'All' }].concat(['nightly-export', 'sync-inventory', 'rebuild-index', 'send-digest', 'import-orders'].map(function (job) { return { value: job, label: job } }));
function Variables() {
    var project = React.useState('larkspur');
    var job = React.useState('all');
    var live = React.useState(true);
    var range = React.useState({ preset: '24h' });
    var interval = React.useState(30);
    var paused = React.useState(true);
    return h(S.TooltipProvider, null, h(S.VariablesBar, {
        variables: [
            { kind: 'select', id: 'project', label: 'project', value: project[0], options: PROJECTS, onValueChange: project[1] },
            { kind: 'select', id: 'job', label: 'job', value: job[0], options: JOBS, onValueChange: job[1] },
            { kind: 'toggle', id: 'live', label: 'live', checked: live[0], onCheckedChange: live[1] },
        ],
        end: h(React.Fragment, null,
            h(S.TimeRangePicker, { value: range[0], onValueChange: range[1], defaultMonth: new Date(2026, 10, 1), today: new Date(2026, 10, 4) }),
            h(S.RefreshControl, { onRefresh: function () {}, interval: interval[0], onIntervalChange: interval[1], intervals: [0, 5, 10, 30], paused: paused[0], onPausedChange: paused[1] })),
    }));
}
render(h(Variables))`,
    },
]
