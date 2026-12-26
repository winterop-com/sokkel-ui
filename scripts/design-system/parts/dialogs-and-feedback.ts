/** The design system's parts from docs/components.md's Actions, dialogs and feedback. */
import type { Part } from '../parts'

export const parts: Part[] = [
    {
        name: 'Banner',
        module: 'Banner',
        group: 'Feedback',
        height: 216,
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
        group: 'Feedback',
        height: 184,
        shows: 'The three states a read lands in before its content: loading, failed with a retry, and empty.',
        preview: `
render(h('div', { className: 'grid grid-cols-3 items-start gap-4' },
    h(S.PageState, { loading: true }, 'Runs'),
    h(S.PageState, { loading: false, error: 'The api did not answer.', onRetry: function () {} }, 'Runs'),
    h(S.PageState, { loading: false, empty: true, emptyMessage: 'No runs yet.' }, 'Runs')))`,
    },
    {
        name: 'SettingsDialog',
        module: 'SettingsDialog',
        group: 'Overlays',
        height: 760,
        shows: "The preferences dialog open on General: the search and the sections under their group titles on the left, General's rows on the right, and the footer with Reset to defaults, the note that changes are kept and Done.",
        icons: ['Settings2', 'Palette', 'Bell', 'User', 'Server'],
        preview: `
var DEFAULTS = { start: 'overview', clock: '24', newTab: false, delay: 0, confirmCancel: true, scheme: 'system', density: 'regular', motion: false, failures: true, digest: false, history: '90', maintenance: false };

function Preferences() {
    var held = React.useState(DEFAULTS), values = held[0], setValues = held[1];
    var shown = React.useState('general'), active = shown[0], setActive = shown[1];
    var typed = React.useState(''), search = typed[0], setSearch = typed[1];
    function set(change) { setValues(Object.assign({}, values, change)) }
    function choice(label, key, options) {
        return h(S.Segmented, { label: label, value: values[key], onValueChange: function (next) { var change = {}; change[key] = next; set(change) }, options: options });
    }
    function toggle(label, key) {
        return h(S.Switch, { 'aria-label': label, checked: values[key], onCheckedChange: function (next) { var change = {}; change[key] = next; set(change) } });
    }
    var groups = [
        { id: 'preferences', title: 'Preferences', sections: [
            { id: 'general', label: 'General', icon: S.Icons.Settings2, settings: [
                { id: 'start', title: 'Start page', description: 'What Tidevann opens on after you sign in.',
                  control: choice('Start page', 'start', [{ value: 'overview', label: 'Overview' }, { value: 'projects', label: 'Projects' }, { value: 'last', label: 'Last visited' }]) },
                { id: 'clock', title: 'Time format', description: 'How times are written in run lists and logs.',
                  control: choice('Time format', 'clock', [{ value: '24', label: '24-hour' }, { value: '12', label: '12-hour' }]) },
                { id: 'new-tab', title: 'Open runs in a new tab', description: 'A run opened from a list keeps the list where it was.', layout: 'trailing',
                  control: toggle('Open runs in a new tab', 'newTab') },
                { id: 'delay', title: 'Live update delay', description: 'How long a running job waits before its log is redrawn.',
                  note: 'Raise it on a slow connection; the log still arrives whole.',
                  control: h(S.SliderField, { id: 'live-update-delay', label: 'Live update delay', inline: true, value: values.delay, min: 0, max: 2000, step: 100, unit: 'ms', onValueChange: function (delay) { set({ delay: delay }) } }) },
                { id: 'confirm-cancel', title: 'Confirm before cancelling a run', description: 'Ask once more before a running job is stopped.',
                  note: 'Runs the scheduler cancels are never asked about.', layout: 'trailing',
                  control: toggle('Confirm before cancelling a run', 'confirmCancel') },
                { id: 'recent', title: 'Recent searches', description: 'The searches offered when the search box opens.', layout: 'trailing',
                  control: h(S.Button, { variant: 'outline', size: 'sm' }, 'Clear') },
            ] },
            { id: 'appearance', label: 'Appearance', icon: S.Icons.Palette, settings: [
                { id: 'scheme', title: 'Scheme', description: 'Light, dark, or whichever the system uses.',
                  control: choice('Scheme', 'scheme', [{ value: 'system', label: 'System' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]) },
                { id: 'density', title: 'Density', description: 'Compact fits more rows in a table.',
                  control: choice('Density', 'density', [{ value: 'regular', label: 'Regular' }, { value: 'compact', label: 'Compact' }]) },
                { id: 'motion', title: 'Reduce motion', description: 'Panels and dialogs appear without moving.', layout: 'trailing',
                  control: toggle('Reduce motion', 'motion') },
            ] },
            { id: 'notifications', label: 'Notifications', icon: S.Icons.Bell, settings: [
                { id: 'failures', title: 'Email me when a job fails', description: 'One email per failed run, sent to your address.', layout: 'trailing',
                  control: toggle('Email me when a job fails', 'failures') },
                { id: 'digest', title: 'Weekly digest', description: "A summary of the week's runs every Monday morning.", layout: 'trailing',
                  control: toggle('Weekly digest', 'digest') },
            ] },
        ] },
        { id: 'you', title: 'You', sections: [
            { id: 'account', label: 'Account', icon: S.Icons.User, reset: false, settings: [
                { id: 'name', title: 'Name', description: 'How you appear on runs you start.', control: h(S.Input, { 'aria-label': 'Name', className: 'w-56', defaultValue: 'Grace' }) },
                { id: 'email', title: 'Email', description: 'Where failed-run alerts are sent.', control: h(S.Input, { 'aria-label': 'Email', className: 'w-56', defaultValue: 'grace@example.org' }) },
            ] },
        ] },
        { id: 'server', title: 'This server', sections: [
            { id: 'server', label: 'Server', icon: S.Icons.Server, settings: [
                { id: 'history', title: 'Run history', description: 'How long a finished run and its logs are kept.',
                  control: choice('Run history', 'history', [{ value: '30', label: '30 days' }, { value: '90', label: '90 days' }, { value: '365', label: 'A year' }]) },
                { id: 'maintenance', title: 'Maintenance mode', description: 'Queued jobs wait and no new run starts.', layout: 'trailing',
                  control: toggle('Maintenance mode', 'maintenance') },
            ] },
        ] },
    ];
    return h(S.SettingsDialog, {
        open: true,
        onOpenChange: function () {},
        groups: groups,
        active: active,
        onActiveChange: setActive,
        search: search,
        onSearchChange: setSearch,
        onReset: function () { setValues(DEFAULTS) },
    });
}

render(h(S.TooltipProvider, null, h(Preferences)))`,
    },
    {
        name: 'ShortcutsDialog',
        module: 'ShortcutsDialog',
        group: 'Overlays',
        height: 500,
        shows: "The keyboard shortcuts open: the app's own, grouped Anywhere, Go to and Editor, each with its keys, a two-key sequence written as one then the other.",
        preview: `
render(h(S.TooltipProvider, null, h(S.ShortcutsDialog, {
    open: true,
    onOpenChange: function () {},
    groups: [
        { title: 'Anywhere', shortcuts: [
            { id: 'palette', action: 'Open the command palette', keys: ['\\u2318', 'K'] },
            { id: 'search', action: 'Search this list', keys: ['/'] },
            { id: 'help', action: 'Show these shortcuts', keys: ['?'] },
        ] },
        { title: 'Go to', shortcuts: [
            { id: 'runs', action: 'Runs', keys: ['G'], next: ['R'] },
            { id: 'jobs', action: 'Jobs', keys: ['G'], next: ['J'] },
            { id: 'services', action: 'Services', keys: ['G'], next: ['S'] },
        ] },
        { title: 'Editor', shortcuts: [
            { id: 'save', action: 'Save the job', keys: ['\\u2318', 'S'] },
            { id: 'run', action: 'Run it', keys: ['\\u2318', 'Enter'] },
        ] },
    ],
})))`,
    },
    {
        name: 'DialogShell',
        module: 'DialogShell',
        group: 'Overlays',
        height: 520,
        shows: 'An editing dialog, the steps of harbor-orders with Cancel and Save steps, and a ConfirmDialog opened on top of it to remove one step, its destructive verb last.',
        icons: ['GripVertical', 'Trash2'],
        preview: `
var STEPS = [
    { code: 'fetch', run: 'http.fetch' },
    { code: 'transform', run: 'rows.map' },
    { code: 'validate', run: 'schema.validate' },
    { code: 'upload', run: 's3.upload' },
    { code: 'notify', run: 'mail.send' },
];

function EditSteps() {
    var held = React.useState(STEPS), steps = held[0], setSteps = held[1];
    var asked = React.useState('validate'), removing = asked[0], setRemoving = asked[1];
    var at = steps.findIndex(function (step) { return step.code === removing });
    return h(S.DialogShell, {
        open: true,
        onOpenChange: function () {},
        title: 'Steps of harbor-orders',
        description: 'Each step hands its rows to the next.',
        confirm: { label: 'Save steps', onConfirm: function () {} },
    },
        h(S.Stack, { as: 'ol', gap: 'none', className: 'divide-y divide-border rounded-control border border-border' },
            steps.map(function (step, index) {
                return h(S.Row, { key: step.code, as: 'li', className: 'py-1.5 pr-1.5 pl-2' },
                    h(S.Icons.GripVertical, { className: 'size-4 text-faint', 'aria-hidden': true }),
                    h('span', { className: 'w-5 font-mono text-xs text-faint tabular-nums' }, index + 1),
                    h(S.Stack, { as: 'span', gap: 'none', className: 'flex-1' },
                        h('span', { className: 'font-mono text-xs' }, step.code),
                        h('span', { className: 'truncate font-mono text-xs text-muted-foreground' }, step.run)),
                    h(S.IconButton, { label: 'Remove ' + step.code, onClick: function () { setRemoving(step.code) } }, h(S.Icons.Trash2)));
            })),
        h(S.ConfirmDialog, {
            open: removing !== null,
            onOpenChange: function (next) { if (!next) setRemoving(null) },
            question: 'Remove the ' + (removing || '') + ' step?',
            detail: at > 0 && at < steps.length - 1
                ? 'Rows go from ' + steps[at - 1].code + ' straight to ' + steps[at + 1].code + '. Saving the steps makes it stick.'
                : 'Saving the steps makes it stick.',
            confirm: { label: 'Remove step', destructive: true, onConfirm: function () {
                setSteps(steps.filter(function (step) { return step.code !== removing }));
                setRemoving(null);
            } },
        }));
}

render(h(S.TooltipProvider, null, h(EditSteps)))`,
    },
    {
        name: 'PromptDialog',
        module: 'PromptDialog',
        group: 'Overlays',
        height: 360,
        shows: 'A dialog asking for one value, a name for a new project in the code face, with Create shut while the field is empty.',
        preview: `
render(h(S.PromptDialog, {
    open: true,
    onOpenChange: function () {},
    title: 'New project',
    description: 'Jobs, runs and schedules live in a project.',
    label: 'Name',
    placeholder: 'tidewater-reports',
    mono: true,
    onSubmit: function () {},
    words: { submit: 'Create' },
}))`,
    },
    {
        name: 'TypedConfirmDialog',
        module: 'TypedConfirmDialog',
        group: 'Overlays',
        height: 400,
        shows: "A delete that stays shut until the pipeline's code, harbor-orders, is typed exactly.",
        preview: `
render(h(S.TypedConfirmDialog, {
    open: true,
    onOpenChange: function () {},
    question: 'Delete the harbor-orders pipeline?',
    detail: 'This cannot be undone. Jobs that read its output start failing at their next run.',
    code: 'harbor-orders',
    confirm: { label: 'Delete pipeline', busyLabel: 'Deleting', onConfirm: function () {} },
}))`,
    },
    {
        name: 'Tour',
        module: 'Tour',
        group: 'Overlays',
        height: 264,
        shows: "A guided tour of the Jobs page on its second step: the New button cut out of the dimmed page and ringed, the step's card beside it with Back, Next and Skip tour.",
        preview: `
var STEPS = [
    { title: 'Welcome to Tidevann', body: 'A short look at where your jobs run and how to start one.' },
    { target: '#tour-new', title: 'Start a job', body: 'New starts a job now: nightly-export, sync-inventory or one of your own.', side: 'bottom' },
    { target: '#tour-runs', title: 'Watch it run', body: 'Each run shows here with its steps as it goes: fetch, transform, validate, upload, notify.', side: 'top' },
    { target: '#tour-help', title: 'Ask for help', body: 'Help opens the docs at the page you are on.', side: 'left' },
];

function JobsPage() {
    var held = React.useState(1), step = held[0], setStep = held[1];
    return h(S.Stack, { gap: 'lg', className: 'p-2' },
        h(S.PageHeader, {
            title: 'Jobs',
            description: 'What runs in harbor, and when.',
            actions: [
                h(S.Button, { key: 'help', id: 'tour-help', variant: 'outline', size: 'sm' }, 'Help'),
                h(S.Button, { key: 'new', id: 'tour-new', size: 'sm' }, 'New'),
            ],
        }),
        h(S.Surface, { pad: true, id: 'tour-runs' },
            h('p', { className: 'text-sm text-muted-foreground' }, 'nightly-export ran at 02:00 and succeeded in 4 minutes.')),
        h(S.Tour, { steps: STEPS, open: true, onOpenChange: function () {}, step: step, onStepChange: setStep }));
}

render(h(JobsPage))`,
    },
    {
        name: 'PointMenu',
        module: 'PointMenu',
        group: 'Menus',
        height: 280,
        shows: "A step's menu opened where the ground was right-clicked: the step's code as its head, icons, a shortcut, a row that is shut, a separator and a destructive row at the end.",
        icons: ['Play', 'ScrollText', 'Copy', 'Trash2'],
        preview: `
render(h(S.Stack, { gap: 'sm' },
    h(S.Surface, { tone: 'well' }, h(S.Center, { className: 'h-56 text-sm text-muted-foreground' }, 'Right-click anywhere on the ground.')),
    h(S.PointMenu, {
        at: { x: 56, y: 72 },
        onOpenChange: function () {},
        head: 'validate',
        label: 'Step',
        items: [
            { id: 'run', label: 'Run from here', icon: h(S.Icons.Play), onSelect: function () {} },
            { id: 'output', label: 'Show output', icon: h(S.Icons.ScrollText), shortcut: 'O', onSelect: function () {} },
            { id: 'copy', label: 'Copy config', icon: h(S.Icons.Copy), disabled: true, onSelect: function () {} },
            { id: 'line', separator: true },
            { id: 'remove', label: 'Remove step', icon: h(S.Icons.Trash2), destructive: true, onSelect: function () {} },
        ],
    })))`,
    },
    {
        name: 'ErrorBoundary',
        module: 'ErrorBoundary',
        group: 'Feedback',
        height: 240,
        shows: "A run's page that throws on an address part it cannot read, caught and drawn as a failed page with the message and Try again.",
        preview: `
// A run's page reading its address part as a run id: a stray % makes decodeURIComponent throw.
function RunFromAddress(props) {
    return h('p', { className: 'text-sm' }, 'Run ' + decodeURIComponent(props.part));
}

// The root hands caught failures to the app's own reporting rather than the console, as an app's
// root does with onCaughtError; the boundary still catches the failure and draws it.
ReactDOM.createRoot(document.getElementById('root'), { onCaughtError: function () {} }).render(
    h(S.ErrorBoundary, { inset: true }, h(RunFromAddress, { part: 'nightly-export-%E0%A4%A' })))`,
    },
    {
        name: 'ConfirmCard',
        module: 'ConfirmCard',
        group: 'Chat',
        height: 364,
        shows: 'An assistant tool call held for approval with Approve and Deny, beside one that was denied and one that expired.',
        preview: `
function Held() {
    var held = React.useState('pending'), state = held[0], setState = held[1];
    return h('div', { className: 'grid max-w-2xl gap-3' },
        h(S.ConfirmCard, {
            action: 'Add a filter step to import-orders and save it',
            tool: 'jobs.update',
            args: { job: 'import-orders', insert_before: 'validate', step: { uses: 'rows.filter' } },
            state: state,
            onApprove: function () { setState('approved') },
            onDeny: function () { setState('denied') },
        }),
        h(S.ConfirmCard, { action: 'Delete the job import-orders', tool: 'jobs.delete', args: { job: 'import-orders' }, state: 'denied' }),
        h(S.ConfirmCard, { action: 'Run import-orders now', tool: 'runs.start', args: { job: 'import-orders' }, state: 'expired' }));
}

render(h(Held))`,
    },
    {
        name: 'CopyButton',
        module: 'CopyButton',
        group: 'Actions',
        height: 228,
        shows: 'Copy buttons beside a run id, a webhook address and a trace, then the three sizes and one that says Copy link.',
        icons: ['Link2'],
        preview: `
var LINES = [
    { label: 'Run', value: 'run_01JCF8Q2T7W4M3' },
    { label: 'Webhook', value: 'https://example.org/hooks/nightly-export' },
    { label: 'Trace', value: '4bf92f3577b34da6a3ce929d0e0e4736' },
];
render(h(S.TooltipProvider, null, h(S.Stack, { gap: 'xl', className: 'max-w-xl' },
    h(S.Surface, null, LINES.map(function (line) {
        return h(S.Row, { key: line.label, gap: 'md', className: 'border-b border-border px-3 py-1.5 last:border-b-0' },
            h('span', { className: 'w-20 shrink-0 text-xs text-muted-foreground' }, line.label),
            h('span', { className: 'min-w-0 flex-1 truncate font-mono text-sm' }, line.value),
            h(S.CopyButton, { value: line.value }));
    })),
    h(S.Row, { gap: 'md' },
        h(S.CopyButton, { value: 'xs', size: 'xs' }),
        h(S.CopyButton, { value: 'sm', size: 'sm' }),
        h(S.CopyButton, { value: 'md', size: 'md' }),
        h(S.CopyButton, { value: 'https://tidevann.example.org/harbor', showLabel: true, icon: h(S.Icons.Link2, { 'aria-hidden': true }), words: { copy: 'Copy link', copied: 'Copied' } })))))`,
    },
    {
        name: 'DownloadButton',
        module: 'DownloadButton',
        group: 'Actions',
        height: 104,
        shows: 'The states of a download: idle, 4 of 12 with a cancel, a share with a pause, paused, and kept.',
        preview: `
function Specimen(label, button) {
    return h('div', { className: 'grid justify-items-start gap-2' }, h('span', { className: 'text-xs text-muted-foreground' }, label), button);
}
function none() {}
render(h(S.Row, { gap: 'lg', align: 'start', wrap: true },
    Specimen('idle', h(S.DownloadButton, { state: 'idle' })),
    Specimen('running', h(S.DownloadButton, { state: 'running', count: 4, total: 12, onCancel: none })),
    Specimen('running, pausable', h(S.DownloadButton, { state: 'running', value: 0.62, onPause: none, onCancel: none })),
    Specimen('paused', h(S.DownloadButton, { state: 'paused', value: 0.62, onResume: none, onCancel: none })),
    Specimen('kept', h(S.DownloadButton, { state: 'kept' }))))`,
    },
    {
        name: 'IconButton',
        module: 'IconButton',
        group: 'Actions',
        height: 80,
        shows: "A row's quiet actions, each naming what it does in its tooltip and to a screen reader, and a pressed toggle.",
        icons: ['RotateCcw', 'Pencil', 'Archive', 'MoreHorizontal', 'Star'],
        preview: `
render(h(S.TooltipProvider, null, h(S.Row, { gap: 'lg' },
    h(S.Row, { gap: '2xs' },
        h(S.IconButton, { label: 'Run again' }, h(S.Icons.RotateCcw, { 'aria-hidden': true })),
        h(S.IconButton, { label: 'Edit' }, h(S.Icons.Pencil, { 'aria-hidden': true })),
        h(S.IconButton, { label: 'Archive' }, h(S.Icons.Archive, { 'aria-hidden': true })),
        h(S.IconButton, { label: 'More' }, h(S.Icons.MoreHorizontal, { 'aria-hidden': true }))),
    h(S.IconButton, { label: 'Star', pressed: true }, h(S.Icons.Star, { 'aria-hidden': true })))))`,
    },
    {
        name: 'LoadingBar',
        module: 'Loading',
        group: 'Feedback',
        height: 232,
        shows: 'Loading bars of unknown progress, at 35% and 80%, and quiet on a muted track; beside them a list of rows still coming, as skeletons.',
        preview: `
function Caption(text) { return h('p', { className: 'text-xs text-muted-foreground' }, text) }
render(h('div', { className: 'grid grid-cols-2 gap-8' },
    h(S.Stack, { gap: 'lg' },
        Caption('unknown progress'),
        h(S.LoadingBar, null),
        Caption('known progress, 35% and 80%'),
        h(S.LoadingBar, { value: 35 }),
        h(S.LoadingBar, { value: 80 }),
        Caption('quiet, on a muted track'),
        h(S.LoadingBar, { tone: 'muted' })),
    h(S.Stack, { gap: 'lg' },
        Caption('rows still coming'),
        h(S.ListSkeleton, { rows: 4 }))))`,
    },
    {
        name: 'NoAccess',
        module: 'NoAccess',
        group: 'Feedback',
        height: 480,
        shows: 'The screen for an account that is signed in but cannot use Tidevann: the general reason, who is signed in and Sign out.',
        preview: `
var mark = h('svg', { viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': true, className: 'size-4' },
    h('path', { d: 'M12 4c-1 1.8-3 3.5-3 5a3 3 0 0 0 6 0c0-1.5-2-3.2-3-5Z' }),
    h('path', { d: 'M5 13c2-2 4 2 7 0s5-2 7 0v1a7 7 0 0 1-14 0Z' }));
// The screen fills the window, so it stands without the root's padding.
document.getElementById('root').className = '';
render(h(S.NoAccess, { mark: mark, name: 'Tidevann', account: 'Linus', detail: 'linus@example.org', onSignOut: function () {} }))`,
    },
    {
        name: 'NotFound',
        module: 'NotFound',
        group: 'Feedback',
        height: 176,
        shows: 'The page for an address no page answers, a mistyped job, saying the address and linking back to the first page.',
        preview: `
render(h(S.NotFound, { address: '#/jobs/nightly-exprot' }))`,
    },
    {
        name: 'NotificationInbox',
        module: 'NotificationInbox',
        group: 'Feedback',
        height: 520,
        shows: 'The bell with three unread, its inbox open: the unread on a wash with a dot, each notice in its tone, and Mark all as read.',
        preview: `
var NOTICES = [
    { id: 'n-1', title: 'nightly-export failed', body: 'The upload step timed out after 3 tries.', when: '4 min ago', tone: 'critical', unread: true },
    { id: 'n-2', title: 'grace mentioned you', body: 'In harbor: "can you look at the sync before 10?"', when: '18 min ago', unread: true },
    { id: 'n-3', title: 'sync-inventory completed with errors', body: '12 rows were skipped in validate.', when: '1 h ago', tone: 'warning', unread: true },
    { id: 'n-4', title: 'rebuild-index succeeded', when: 'Yesterday at 23:10', tone: 'good' },
    { id: 'n-5', title: 'linus added you to larkspur', when: 'Monday' },
];
function Inbox() {
    var held = React.useState(NOTICES), notices = held[0], setNotices = held[1];
    return h(S.Row, { justify: 'end', className: 'p-2' }, h(S.NotificationInbox, {
        notices: notices,
        defaultOpen: true,
        onOpen: function (id) { setNotices(notices.map(function (n) { return n.id === id ? Object.assign({}, n, { unread: false }) : n })) },
        onMarkAllRead: function () { setNotices(notices.map(function (n) { return Object.assign({}, n, { unread: false }) })) },
    }));
}
render(h(Inbox))`,
    },
    {
        name: 'Problem',
        module: 'Problem',
        group: 'Feedback',
        height: 440,
        shows: 'Problems said with where and how to fix them: rows that are not numbers, an api that did not answer with Try now, a warning, and two one-line problems.',
        preview: `
render(h(S.Stack, { gap: 'lg', className: 'max-w-3xl' },
    h(S.Problem, {
        title: '37 rows have an amount that is not a number',
        detail: 'The first is row 112, where \\u0060amount\\u0060 is \\u0060n/a\\u0060. Amounts are written like \\u006012.50\\u0060.',
        technical: "at $.amount: 'n/a' does not match '^[0-9]+[.][0-9]{2}$'",
    }),
    h(S.Problem, {
        title: 'The api did not answer',
        detail: 'No answer from \\u0060https://api.example.org\\u0060 within 30 seconds. The job tries again in 5 minutes.',
        technical: 'ConnectTimeout: timed out after 30000 ms\\n  at fetch (worker/http.ts:88)',
        actions: h(S.Button, { size: 'sm', variant: 'outline' }, 'Try now'),
    }),
    h(S.Problem, { tone: 'warning', title: '12 rows had no currency', detail: 'They were read as \\u0060EUR\\u0060. Set \\u0060currency\\u0060 on the source to stop guessing.' }),
    h(S.ProblemLine, null, 'The server refused the export: \\u0060harbor\\u0060 has no storage bucket.'),
    h(S.ProblemLine, { tone: 'warning' }, 'The digest went out without the \\u0060juniper\\u0060 totals.')))`,
    },
    {
        name: 'SplitButton',
        module: 'SplitButton',
        group: 'Actions',
        height: 320,
        shows: "Run now in each of Button's variants, and under them one with its menu open: the other ways to run, each with a line on how it differs.",
        icons: ['SlidersHorizontal', 'ListStart', 'Play'],
        preview: `
var WAYS = [
    { label: 'Run with options', description: 'Set the date range and the rows to take first.', icon: h(S.Icons.SlidersHorizontal, { 'aria-hidden': true }), onSelect: function () {} },
    { label: 'Run from a step', description: 'Start at transform, keeping what fetch took.', icon: h(S.Icons.ListStart, { 'aria-hidden': true }), onSelect: function () {} },
    { label: 'Run as a dry run', disabled: true, onSelect: function () {} },
];
render(h(S.Stack, { gap: 'xl' },
    h(S.Row, { gap: 'md', wrap: true }, ['default', 'outline', 'secondary', 'ghost', 'destructive'].map(function (variant) {
        return h(S.SplitButton, { key: variant, variant: variant, items: WAYS }, 'Run now');
    })),
    h(S.Row, null, h(S.SplitButton, { items: WAYS, defaultOpen: true },
        h(S.Icons.Play, { 'data-icon': 'inline-start', 'aria-hidden': true }), 'Run now'))))`,
    },
    {
        name: 'StarButton',
        module: 'StarButton',
        group: 'Actions',
        height: 80,
        shows: 'A favorite toggle off, in the quiet ink, and starred, filled in the accent; quiet as a row action and outlined beside header buttons.',
        preview: `
function Star(props) {
    var held = React.useState(props.from), starred = held[0], setStarred = held[1];
    return h(S.StarButton, { starred: starred, onStarredChange: setStarred, variant: props.variant });
}
render(h(S.TooltipProvider, null, h(S.Row, { gap: 'lg' },
    h(S.Row, { gap: '2xs' }, h(Star, { from: false }), h(Star, { from: true })),
    h(S.Row, { gap: '2xs' }, h(Star, { from: false, variant: 'outline' }), h(Star, { from: true, variant: 'outline' })))))`,
    },
    {
        name: 'SettingsPage',
        module: 'SettingsPage',
        group: 'Forms',
        height: 560,
        shows: 'The settings as a page, open on General: the search and the sections on the left, the rows on one card, and the foot with Reset and Done.',
        icons: ['Settings2', 'Bell'],
        preview: `
function Page() {
    var shown = React.useState('general'), typed = React.useState(''), kept = React.useState({ newTab: false, confirm: true, failures: true });
    function toggle(label, key) {
        return h(S.Switch, { 'aria-label': label, checked: kept[0][key], onCheckedChange: function (next) { var change = {}; change[key] = next; kept[1](Object.assign({}, kept[0], change)) } });
    }
    return h(S.SettingsPage, {
        groups: [{ id: 'preferences', title: 'Preferences', sections: [
            { id: 'general', label: 'General', icon: S.Icons.Settings2, settings: [
                { id: 'new-tab', title: 'Open runs in a new tab', description: 'The list stays open in its own tab.', layout: 'trailing', control: toggle('Open runs in a new tab', 'newTab') },
                { id: 'confirm', title: 'Confirm before cancelling a run', description: 'Ask before a running job stops.', layout: 'trailing', control: toggle('Confirm before cancelling a run', 'confirm') },
            ] },
            { id: 'notifications', label: 'Notifications', icon: S.Icons.Bell, settings: [
                { id: 'failures', title: 'Email me when a job fails', description: 'One email for each failed run.', layout: 'trailing', control: toggle('Email me when a job fails', 'failures') },
            ] },
        ] }],
        active: shown[0], onActiveChange: shown[1], search: typed[0], onSearchChange: typed[1],
        onReset: function () {}, onDone: function () {},
    });
}
render(h(S.TooltipProvider, null, h('div', { style: { height: 520 }, className: 'flex' }, h(Page))))`,
    },
    {
        name: 'SettingCard',
        module: 'SettingCard',
        group: 'Forms',
        height: 220,
        shows: 'Three dense settings on one card, with a line between them.',
        preview: `
render(h('div', { className: 'max-w-xl' }, h(S.SettingCard, { settings: [
    { id: 'retry', title: 'Retry a failed run', layout: 'trailing', control: h(S.Switch, { 'aria-label': 'Retry a failed run', defaultChecked: true }) },
    { id: 'pause', title: 'Pause the schedule', layout: 'trailing', control: h(S.Switch, { 'aria-label': 'Pause the schedule' }) },
    { id: 'log', title: 'Log of the last run', layout: 'trailing', control: h(S.Button, { variant: 'outline', size: 'sm' }, 'View log') },
] })))`,
    },
    {
        name: 'KeyCaps',
        module: 'KeyCaps',
        group: 'Navigation',
        height: 100,
        shows: 'The keys of one press, and a sequence of two presses.',
        preview: `
render(h(S.Row, { gap: 'lg' },
    h(S.KeyCaps, { names: ['⌘', 'K'] }),
    h(S.KeyCaps, { names: ['⌥', 'Space'] }),
    h(S.KeyCaps, { names: ['G'], next: ['D'] })))`,
    },
    {
        name: 'ProgressCell',
        module: 'ProgressCell',
        group: 'Data',
        height: 180,
        shows: 'The steps done of a run in a small bar with its count: none, partial, complete, failed and cancelled.',
        preview: `
render(h('div', { className: 'flex w-40 flex-col gap-3' },
    h(S.ProgressCell, { value: 0, max: 5 }),
    h(S.ProgressCell, { value: 3, max: 5 }),
    h(S.ProgressCell, { value: 5, max: 5 }),
    h(S.ProgressCell, { value: 2, max: 4, failed: true }),
    h(S.ProgressCell, { value: 2, max: 3, quiet: true })))`,
    },
]
