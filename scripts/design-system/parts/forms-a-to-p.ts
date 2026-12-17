/** The design system's parts from docs/components.md's Forms and inputs, AddressInput to PermissionMatrix. */
import type { Part } from '../parts'

export const parts: Part[] = [
    {
        name: 'AddressInput',
        module: 'AddressInput',
        group: 'Inputs',
        height: 80,
        shows: 'Recipients as chips: a named address, a bare one, and one marked because its host has no dot.',
        preview: `
var contacts = [
    { name: 'Ada', address: 'ada@example.org' },
    { name: 'Grace', address: 'grace@example.org' },
    { name: 'Linus', address: 'linus@example.org' },
    { name: 'Margaret', address: 'margaret@example.org' },
];
function Recipients() {
    var state = React.useState([
        { address: 'grace@example.org', name: 'Grace' },
        { address: 'linus@example.org' },
        { address: 'margaret@example', name: 'Margaret' },
    ]);
    return h(S.AddressInput, { label: 'To', value: state[0], onValueChange: state[1], contacts: contacts })
}
render(h('div', { className: 'max-w-lg' }, h(Recipients)))`,
    },
    {
        name: 'AsyncSelect',
        module: 'AsyncSelect',
        group: 'Inputs',
        height: 240,
        shows: 'A dataset picker open on a search for harbor, each match with its code and its row count.',
        preview: `
var datasets = [
    { code: 'harbor-orders', name: 'Harbor orders', project: 'harbor', rows: '2.1M rows' },
    { code: 'harbor-inventory', name: 'Harbor inventory', project: 'harbor', rows: '48k rows' },
    { code: 'harbor-returns', name: 'Harbor returns', project: 'harbor', rows: '310k rows' },
    { code: 'juniper-customers', name: 'Juniper customers', project: 'juniper', rows: '92k rows' },
    { code: 'juniper-invoices', name: 'Juniper invoices', project: 'juniper', rows: '1.4M rows' },
    { code: 'larkspur-events', name: 'Larkspur events', project: 'larkspur', rows: '18M rows' },
];
function load(query) {
    var q = query.toLowerCase();
    return Promise.resolve(datasets.filter(function (d) { return (d.code + ' ' + d.name + ' ' + d.project).indexOf(q) !== -1 }))
}
function Picker() {
    var state = React.useState(null);
    return h(S.Field, { label: 'Source dataset', id: 'dataset' },
        h(S.AsyncSelect, {
            id: 'dataset', value: state[0], onValueChange: state[1], load: load,
            itemKey: function (d) { return d.code },
            itemLabel: function (d) { return d.name },
            itemDetail: function (d) { return d.code },
            itemMeta: function (d) { return d.rows },
            defaultOpen: true, defaultQuery: 'harbor', debounce: 0,
            words: { placeholder: 'Choose a dataset', search: 'Search' },
        }))
}
render(h('div', { className: 'max-w-sm' }, h(Picker)))`,
    },
    {
        name: 'CapabilityPicker',
        module: 'CapabilityPicker',
        group: 'Inputs',
        height: 560,
        shows: 'A catalog of pipeline blocks under their groups, with a search and capability chips that narrow it.',
        icons: ['Globe', 'Database', 'FileText', 'Filter', 'Table2', 'ShieldCheck', 'Upload', 'Mail', 'Webhook'],
        preview: `
function icon(Icon) { return h(Icon, { className: 'size-4', 'aria-hidden': true }) }
var capabilities = [
    { id: 'reads', label: 'reads' },
    { id: 'writes', label: 'writes' },
    { id: 'network', label: 'network' },
    { id: 'secrets', label: 'secrets' },
    { id: 'streams', label: 'streams' },
];
var blocks = [
    { code: 'http.fetch', name: 'Fetch over HTTP', description: 'Reads a JSON or CSV answer from a URL.', group: 'Sources', capabilities: ['reads', 'network', 'secrets'], icon: icon(S.Icons.Globe) },
    { code: 'sql.query', name: 'SQL query', description: 'Runs a query against a database and returns its rows.', group: 'Sources', capabilities: ['reads', 'network', 'secrets', 'streams'], icon: icon(S.Icons.Database) },
    { code: 'file.read', description: 'Reads a file from the project storage.', group: 'Sources', capabilities: ['reads', 'streams'], icon: icon(S.Icons.FileText) },
    { code: 'rows.filter', name: 'Filter rows', description: 'Keeps the rows a condition holds for.', group: 'Transform', capabilities: ['streams'], icon: icon(S.Icons.Filter) },
    { code: 'rows.join', name: 'Join rows', description: 'Joins two inputs on matching keys.', group: 'Transform', capabilities: [], icon: icon(S.Icons.Table2) },
    { code: 'schema.validate', name: 'Validate against a schema', description: 'Rejects rows that do not fit a JSON Schema, with why.', group: 'Check', capabilities: ['streams'], icon: icon(S.Icons.ShieldCheck) },
    { code: 's3.upload', name: 'Upload to storage', description: 'Writes the input to an S3-compatible bucket.', group: 'Destinations', capabilities: ['writes', 'network', 'secrets'], icon: icon(S.Icons.Upload) },
    { code: 'email.send', name: 'Send email', description: 'Sends a message to a list of people.', group: 'Destinations', capabilities: ['network', 'secrets'], icon: icon(S.Icons.Mail) },
    { code: 'webhook.post', name: 'Post a webhook', description: 'Posts the run summary to a URL.', group: 'Destinations', capabilities: ['writes', 'network'], icon: icon(S.Icons.Webhook) },
];
render(h(S.Surface, { className: 'h-[32rem] max-w-xl' },
    h(S.Stack, { gap: 'none', className: 'h-full' },
        h(S.CapabilityPicker, { items: blocks, capabilities: capabilities, onSelect: function () {}, words: { search: 'Search' }, className: 'flex-1' }))))`,
    },
    {
        name: 'CheckboxField',
        module: 'CheckboxField',
        group: 'Inputs',
        height: 192,
        shows: 'A checked box, one with a line under its label, and a shut one.',
        preview: `
render(h(S.CheckboxList, { label: 'When a run ends' },
    h(S.CheckboxField, { label: 'Notify on failure', defaultChecked: true }),
    h(S.CheckboxField, { label: 'Retry failed steps', description: 'Up to three times, a minute apart.' }),
    h(S.CheckboxField, { label: 'Keep the logs for a year', disabled: true })))`,
    },
    {
        name: 'ChipBar',
        module: 'ChipBar',
        group: 'Inputs',
        height: 112,
        shows: 'A few project chips that fit, and a row of jobs and states that runs past its room, its cut edge fading under an arrow.',
        preview: `
function chips(names) { return names.map(function (name) { return { value: name, label: name } }) }
var few = chips(['All', 'harbor', 'juniper', 'larkspur']);
var many = chips(['All', 'nightly-export', 'sync-inventory', 'rebuild-index', 'send-digest', 'import-orders', 'Failed', 'Running', 'Queued', 'Cancelled', 'Recently changed', 'Mine']);
function Bar(props) {
    var state = React.useState('All');
    return h(S.ChipBar, { label: props.label, chips: props.chips, value: state[0], onValueChange: state[1] })
}
render(h(S.Stack, { gap: 'lg', className: 'max-w-md' },
    h(Bar, { label: 'Projects', chips: few }),
    h(Bar, { label: 'Jobs', chips: many })))`,
    },
    {
        name: 'ChoiceList',
        module: 'ChoiceList',
        group: 'Inputs',
        height: 200,
        shows: 'What a run does when a step fails: three choices, each saying what it means, the chosen one filled.',
        preview: `
var onFailure = [
    { value: 'stop', label: 'Stop the run', description: 'Later steps are skipped and the run ends failed.' },
    { value: 'continue', label: 'Continue', description: 'Later steps run; the run ends completed with errors.' },
    { value: 'retry', label: 'Retry the step', description: 'Up to 3 times, 10s apart, then stop.' },
];
function Choice() {
    var state = React.useState('retry');
    return h(S.ChoiceList, { label: 'When a step fails', options: onFailure, value: state[0], onValueChange: state[1], className: 'max-w-md' })
}
render(h(Choice))`,
    },
    {
        name: 'CodeField',
        module: 'CodeField',
        group: 'Inputs',
        height: 168,
        shows: "A thing's code in the code face, shaped as it is typed, and one refused because it starts with a digit.",
        preview: `
function Code(props) {
    var state = React.useState(props.start);
    return h(S.CodeField, { id: props.id, value: state[0], onValueChange: state[1] })
}
render(h(S.Stack, { gap: 'lg', className: 'max-w-sm' },
    h(Code, { id: 'code', start: 'orders-api' }),
    h(Code, { id: 'code-refused', start: '2-orders-api' })))`,
    },
    {
        name: 'ColorField',
        module: 'ColorField',
        group: 'Inputs',
        height: 424,
        shows: 'An empty optional color, and a label color with its picker open: saturation and brightness, hue and eight swatches.',
        preview: `
var swatches = [
    { name: 'Red', value: '#d94b41' },
    { name: 'Orange', value: '#d98841' },
    { name: 'Yellow', value: '#d9ba41' },
    { name: 'Green', value: '#41d974' },
    { name: 'Teal', value: '#41d9cf' },
    { name: 'Blue', value: '#4188d9' },
    { name: 'Violet', value: '#7941d9' },
    { name: 'Pink', value: '#d94197' },
];
render(h(S.Stack, { gap: 'lg', className: 'max-w-sm' },
    h(S.ColorField, { id: 'accent', label: 'Accent', help: 'Leave it empty to follow the theme.', swatches: swatches }),
    h(S.ColorField, { id: 'label', label: 'Label color', defaultValue: swatches[3].value, swatches: swatches, defaultOpen: true })))`,
    },
    {
        name: 'ComputedField',
        module: 'ComputedField',
        group: 'Inputs',
        height: 132,
        shows: 'An answer the form works out itself: the value read only with its unit, and under it why, with the rule in the code face.',
        preview: `
render(h(S.Stack, { className: 'max-w-sm' },
    h(S.ComputedField, {
        id: 'clearance',
        label: 'Clearance below the bank',
        value: '2.18',
        unit: 'm',
        why: 'The bank height at this site less the water level read off the gauge.',
        formula: 'bank_height - water_level',
        numeric: true,
    })))`,
    },
    {
        name: 'CronField',
        module: 'CronField',
        group: 'Inputs',
        height: 366,
        shows: 'A schedule typed as a cron expression, read back in words with its next five runs, and presets beside it.',
        preview: `
var presets = [
    { label: 'Hourly', value: '0 * * * *' },
    { label: 'Nightly', value: '0 2 * * *' },
    { label: 'Weekdays', value: '0 2 * * 1-5' },
    { label: 'Weekly', value: '0 6 * * mon' },
    { label: 'Monthly', value: '0 4 1 * *' },
];
function Schedule() {
    var state = React.useState('30 2 * * 1-5');
    return h(S.CronField, {
        id: 'schedule-cron', value: state[0], onValueChange: state[1], required: true,
        from: new Date('2026-11-05T10:17:00Z'), placeholder: '0 2 * * *', presets: presets,
    })
}
render(h('div', { className: 'max-w-lg' }, h(Schedule)))`,
    },
    {
        name: 'DateField',
        module: 'DateField',
        group: 'Inputs',
        height: 488,
        shows: 'An empty date with its format as the placeholder, and one with its calendar open on the chosen day, the days outside its bounds shut.',
        preview: `
render(h(S.Stack, { gap: 'lg', className: 'max-w-sm' },
    h(S.DateField, { id: 'until', label: 'Pause until', help: 'Runs are skipped until this day.', today: '2026-11-09' }),
    h(S.DateField, { id: 'start', label: 'First run', min: '2026-11-09', max: '2026-12-09', defaultValue: '2026-11-12', today: '2026-11-09', defaultOpen: true })))`,
    },
    {
        name: 'DateTimeField',
        module: 'DateTimeField',
        group: 'Inputs',
        height: 464,
        shows: 'A moment in the code face with its zone, and one with the calendar and the times open, the times before its bound shut.',
        preview: `
render(h(S.Stack, { gap: 'lg', className: 'max-w-sm' },
    h(S.DateTimeField, { id: 'stamp', label: 'Started at', zone: 'UTC', mono: true, defaultValue: '2026-11-09T02:00', today: '2026-11-09' }),
    h(S.DateTimeField, { id: 'next', label: 'Next run', zone: 'UTC', min: '2026-11-09T18:00', defaultValue: '2026-11-09T20:00', today: '2026-11-09', defaultOpen: true })))`,
    },
    {
        name: 'Field',
        module: 'Field',
        group: 'Inputs',
        height: 344,
        shows: 'A control under its label: with help under it, required with a key hint, refused with the issue mark, and with two issues.',
        preview: `
render(h(S.Stack, { gap: 'lg', className: 'max-w-sm' },
    h(S.Field, { id: 'name', label: 'Name', help: 'Shown on the runs and in the digest.' },
        h(S.Input, { id: 'name', defaultValue: 'Import orders' })),
    h(S.Field, { id: 'base-url', label: 'Base URL', hint: 'base_url', keyHint: true, required: true },
        h(S.Input, { id: 'base-url', className: 'font-mono', defaultValue: 'https://api.example.org' })),
    h(S.Field, { id: 'code', label: 'Code', error: 'Use lowercase letters, digits and dashes.' },
        h(S.Input, { id: 'code', 'aria-invalid': true, defaultValue: 'Import Orders' })),
    h(S.Field, { id: 'url', label: 'Webhook URL', issues: [
        { tone: 'critical', text: 'Start with https://.' },
        { tone: 'critical', text: 'Name a full host.' },
    ] },
        h(S.Input, { id: 'url', 'aria-invalid': true, defaultValue: 'api.example' }))))`,
    },
    {
        name: 'FieldGroup',
        module: 'FieldGroup',
        group: 'Forms',
        height: 168,
        shows: "A window's start and end under one name, the zone they are read in beside it in the code face, and a sentence under it.",
        preview: `
render(h(S.Stack, { gap: 'lg', className: 'max-w-2xl' },
    h(S.FieldGroup, { label: 'Window', hint: 'Europe/Oslo', keyHint: true, description: 'The nightly-export runs only between these times.' },
        h(S.Columns, { fields: true },
            h(S.DateTimeField, { id: 'window-start', label: 'Start', required: true, defaultValue: '2026-11-10T01:00', today: '2026-11-09' }),
            h(S.DateTimeField, { id: 'window-end', label: 'End', defaultValue: '2026-11-10T05:00', today: '2026-11-09' })))))`,
    },
    {
        name: 'FileField',
        module: 'FileField',
        group: 'Inputs',
        height: 240,
        shows: 'A zone to drop files on with its limits, and three files taken with their sizes and remove buttons, the image with its picture.',
        preview: `
var picture = new File(['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="800" height="600"><rect width="400" height="300" fill="#f4845f"/><circle cx="290" cy="150" r="38" fill="#fde4a6"/><rect y="168" width="400" height="132" fill="#355070"/></svg>'], 'harbor-dusk.svg', { type: 'image/svg+xml' });
var start = [
    new File([new Uint8Array(2100)], 'orders-2026-10.csv', { type: 'text/csv' }),
    new File([new Uint8Array(600)], 'nightly-export.yaml', { type: 'application/yaml' }),
    picture,
];
function Attachments() {
    var state = React.useState(start);
    return h(S.FileField, { id: 'attachments', label: 'Attachments', accept: '.csv,.yaml,image/*', maxSize: 10000000, maxFiles: 5, value: state[0], onValueChange: state[1] })
}
render(h(S.TooltipProvider, null, h('div', { className: 'max-w-xl' }, h(Attachments))))`,
    },
    {
        name: 'FilterBar',
        module: 'FilterBar',
        group: 'Data',
        height: 352,
        shows: "Filters on a listing of runs as chips, one of each kind, with the state filter's editor open: any of, over its values to tick.",
        icons: ['Workflow', 'CircleDot', 'User', 'CalendarDays', 'Timer', 'Hash'],
        preview: `
var mark = 'size-3.5 text-muted-foreground';
function icon(Icon) { return h(Icon, { className: mark, 'aria-hidden': true }) }
var states = ['succeeded', 'failed', 'running', 'queued', 'cancelled', 'skipped'];
var fields = [
    { id: 'job', label: 'Job', type: 'set', icon: icon(S.Icons.Workflow), value: function (run) { return run.job },
        options: ['nightly-export', 'sync-inventory', 'rebuild-index', 'send-digest', 'import-orders'].map(function (job) { return { value: job } }) },
    { id: 'state', label: 'State', type: 'set', icon: icon(S.Icons.CircleDot), value: function (run) { return run.state },
        options: states.map(function (state) { return { value: state, row: h(S.StatusChip, { status: state }) } }) },
    { id: 'by', label: 'Started by', type: 'set', icon: icon(S.Icons.User), value: function (run) { return run.by },
        options: [{ value: 'schedule' }].concat(['ada', 'grace', 'linus', 'margaret'].map(function (name) { return { value: name, icon: h(S.PersonAvatar, { name: name, size: 'xs' }) } })) },
    { id: 'started', label: 'Started', type: 'date', icon: icon(S.Icons.CalendarDays), value: function (run) { return run.day } },
    { id: 'duration', label: 'Duration', type: 'number', unit: 's', operators: ['atLeast', 'atMost', 'between'], icon: icon(S.Icons.Timer), value: function (run) { return run.seconds } },
    { id: 'run', label: 'Run', type: 'text', icon: icon(S.Icons.Hash), value: function (run) { return run.id } },
];
var set = [
    { field: 'state', operator: 'oneOf', values: ['failed', 'cancelled'] },
    { field: 'job', operator: 'oneOf', values: ['nightly-export'] },
    { field: 'started', operator: 'between', values: ['2026-11-02', '2026-11-08'] },
    { field: 'duration', operator: 'atLeast', values: ['60'] },
    { field: 'run', operator: 'contains', values: ['8f3a'] },
];
render(h(S.FilterBar, { fields: fields, defaultFilters: set, defaultEditing: 'state' }))`,
    },
    {
        name: 'FilterChip',
        module: 'FilterChip',
        group: 'Data',
        height: 312,
        shows: 'Filter chips over a listing: the state set to failed with its menu open, two jobs, three people, and a period not yet set.',
        icons: ['CircleDot'],
        preview: `
var states = ['succeeded', 'failed', 'running', 'queued', 'cancelled', 'skipped'].map(function (state) { return { value: state, row: h(S.StatusChip, { status: state }) } });
var jobs = ['nightly-export', 'sync-inventory', 'rebuild-index', 'send-digest', 'import-orders'].map(function (job) { return { value: job } });
var people = ['ada', 'grace', 'linus', 'margaret'].map(function (name) { return { value: name, icon: h(S.PersonAvatar, { name: name, size: 'xs' }) } });
var periods = [
    { value: '24h', label: 'Last 24 hours' },
    { value: '7d', label: 'Last 7 days' },
    { value: '30d', label: 'Last 30 days' },
    { value: '90d', label: 'Last 90 days' },
];
render(h(S.Row, { gap: 'sm', wrap: true },
    h(S.FilterChip, { facet: 'Status', icon: h(S.Icons.CircleDot, { className: 'size-3.5 text-muted-foreground', 'aria-hidden': true }), options: states, defaultSelected: ['failed'], defaultOpen: true }),
    h(S.FilterChip, { facet: 'Job', options: jobs, multiple: true, defaultSelected: ['nightly-export', 'send-digest'] }),
    h(S.FilterChip, { facet: 'Started by', options: people, multiple: true, defaultSelected: ['ada', 'grace', 'linus'] }),
    h(S.FilterChip, { facet: 'Period', options: periods })))`,
    },
    {
        name: 'FormBar',
        module: 'FormBar',
        group: 'Forms',
        height: 420,
        shows: "A form's bar at the foot of its page: when the draft was saved, the form's one issue, and its verbs, Submit last and shut.",
        preview: `
function Reading() {
    var state = React.useState(false);
    return h(S.TooltipProvider, null,
        h(S.Stack, { gap: 'none', className: 'h-[388px] bg-background text-foreground' },
            h('div', { className: 'min-h-0 flex-1 overflow-y-auto' },
                h(S.Stack, { gap: 'none', className: 'min-h-full' },
                    h(S.Stack, { gap: 'lg', className: 'max-w-md flex-1 p-6' },
                        h(S.TextField, { id: 'site', label: 'Site', defaultValue: 'Harbor gauge 3' }),
                        h(S.TextField, { id: 'level', label: 'Water level', hint: 'cm', error: 'Enter the level as a number.', issueOpen: state[0], onIssueOpenChange: state[1], defaultValue: 'about 40' }),
                        h(S.TextField, { id: 'notes', label: 'Notes', multiline: true, rows: 3 })),
                    h(S.FormBar, { note: 'Draft saved at 09:52' },
                        h(S.IssueCount, { critical: 1, list: [
                            { label: 'Water level', issue: { tone: 'critical', text: 'Enter the level as a number.' }, onGo: function () { state[1](true) } },
                        ] }),
                        h(S.Button, { size: 'sm', variant: 'ghost' }, 'Cancel'),
                        h(S.Button, { size: 'sm', variant: 'outline' }, 'Save draft'),
                        h(S.Button, { size: 'sm', disabled: true }, 'Submit'))))))
}
render(h(Reading))`,
    },
    {
        name: 'InlineEdit',
        module: 'InlineEdit',
        group: 'Inputs',
        height: 284,
        shows: "A job's facts edited in place: the schedule open in its editor, then several lines, a number, a date, a time and a choice shown at rest.",
        preview: `
function save() { return Promise.resolve() }
var owners = [
    { value: 'ada', label: 'ada' },
    { value: 'grace', label: 'grace' },
    { value: 'linus', label: 'linus' },
    { value: 'margaret', label: 'margaret' },
];
function atMostTen(retries) { return retries !== null && (retries < 0 || retries > 10) ? 'Retries go from 0 to 10.' : undefined }
render(h(S.TooltipProvider, null, h(S.Stack, { className: 'max-w-lg' },
    h(S.DescriptionList, { termWidth: '7rem', items: [
        { term: 'Schedule', value: h(S.InlineEdit, { label: 'Schedule', defaultValue: '0 2 * * *', defaultEditing: true, onSave: save }) },
        { term: 'Description', value: h(S.InlineEdit, { label: 'Description', editor: 'multiline', defaultValue: "Exports the day's orders to the archive.\\nSends the digest once the upload is done.", onSave: save }) },
        { term: 'Retries', value: h(S.InlineEdit, { label: 'Retries', editor: 'number', defaultValue: 3, validate: atMostTen, onSave: save }) },
        { term: 'Paused until', value: h(S.InlineEdit, { label: 'Paused until', editor: 'date', defaultValue: '2026-11-20', placeholder: 'Running', onSave: save }) },
        { term: 'Runs at', value: h(S.InlineEdit, { label: 'Runs at', editor: 'time', defaultValue: '02:30', display: function (time) { return (time || '') + ' UTC' }, onSave: save }) },
        { term: 'Owner', value: h(S.InlineEdit, { label: 'Owner', editor: 'select', options: owners, defaultValue: 'grace', onSave: save }) },
    ] }))))`,
    },
    {
        name: 'InlineField',
        module: 'InlineField',
        group: 'Inputs',
        height: 166,
        shows: 'The head of a message being written: the recipients, then the subject, each label beside its control on a row of its own.',
        preview: `
function Compose() {
    var to = React.useState([{ address: 'grace@example.org', name: 'Grace' }]);
    var subject = React.useState('nightly-export failed at validate');
    return h(S.Stack, { gap: 'none', className: 'max-w-lg' },
        h(S.AddressInput, { label: 'To', bare: true, value: to[0], onValueChange: to[1], className: 'border-b border-border' }),
        h(S.InlineField, { id: 'subject', label: 'Subject', className: 'border-b border-border' },
            h(S.Input, { bare: true, id: 'subject', value: subject[0], onChange: function (event) { subject[1](event.target.value) } })))
}
render(h(S.Stack, { gap: 'xl' },
    h(Compose),
    h(S.InlineField, { id: 'project', label: 'Project', size: 'sm' },
        h(S.NativeSelect, { id: 'project', size: 'sm', defaultValue: 'harbor' },
            h(S.NativeSelectOption, { value: 'harbor' }, 'harbor'),
            h(S.NativeSelectOption, { value: 'juniper' }, 'juniper'),
            h(S.NativeSelectOption, { value: 'larkspur' }, 'larkspur')))))`,
    },
    {
        name: 'LevelBars',
        module: 'SignInArt',
        group: 'Frame',
        height: 520,
        shows: "The art a sign-in screen's brand pane can carry, held still: level bars, flow lines, a street route and contours, inked from the theme.",
        preview: `
render(h(S.Columns, { count: 2, min: 'xs', gap: 'lg' },
    h(S.Surface, { className: 'h-56 p-6' }, h(S.LevelBars, { seed: 12, breathe: false })),
    h(S.Surface, { className: 'h-56 p-6' }, h(S.FlowLines, { seed: 8, flow: false })),
    h(S.Surface, { className: 'h-56 overflow-hidden' }, h(S.StreetRoute, { seed: 5, flow: false })),
    h(S.Surface, { className: 'h-56 overflow-hidden' }, h(S.Contours, { seed: 9 }))))`,
    },
    {
        name: 'MoneyChoiceField',
        module: 'MoneyChoiceField',
        group: 'Inputs',
        height: 272,
        shows: 'Three monthly budgets and Other as one choice, the chosen one filled, and a sum none of those offered, which opens Other with it, in kroner.',
        preview: `
function Budget() {
    var state = React.useState(10000);
    return h(S.MoneyChoiceField, {
        id: 'budget', label: 'Monthly budget', help: 'Runs on harbor stop once the month has spent it.',
        currency: 'USD', amounts: [5000, 10000, 25000], min: 1000, max: 100000,
        value: state[0], onValueChange: state[1],
    })
}
render(h(S.Stack, { gap: 'lg', className: 'max-w-md' },
    h(Budget),
    h(S.MoneyChoiceField, { id: 'other', label: 'Monthly budget', currency: 'NOK', locale: 'nb-NO', amounts: [50000, 100000, 250000], min: 10000, defaultValue: 72500 })))`,
    },
    {
        name: 'MoneyField',
        module: 'MoneyField',
        group: 'Inputs',
        height: 278,
        shows: 'A monthly budget in dollars held in cents, a cap with its stepper, and a budget in kroner written as the nb-NO locale writes it.',
        preview: `
function Budget() {
    var state = React.useState(25000);
    return h(S.MoneyField, { id: 'budget', label: 'Monthly budget', currency: 'USD', min: 0, value: state[0], onValueChange: state[1], help: 'Runs on harbor stop once the month has spent it.' })
}
render(h(S.Stack, { gap: 'lg', className: 'max-w-sm' },
    h(Budget),
    h(S.MoneyField, { id: 'cap', label: 'Daily cap', currency: 'USD', min: 1000, max: 50000, step: 1000, stepper: true, defaultValue: 5000 }),
    h(S.MoneyField, { id: 'nok', label: 'Budget', currency: 'NOK', locale: 'nb-NO', defaultValue: 125050 })))`,
    },
    {
        name: 'NumberField',
        module: 'NumberField',
        group: 'Inputs',
        height: 312,
        shows: 'Numbers with their units: retries, a delay in ms, a timeout with buttons that step it, and a budget with its currency before it.',
        preview: `
function Retries() {
    var state = React.useState(3);
    return h(S.NumberField, { id: 'retries', label: 'Retries', integer: true, min: 0, value: state[0], onValueChange: state[1] })
}
render(h(S.Stack, { gap: 'lg', className: 'max-w-sm' },
    h(Retries),
    h(S.NumberField, { id: 'delay', label: 'Retry delay', suffix: 'ms', integer: true, min: 0, step: 100, defaultValue: 1500 }),
    h(S.NumberField, { id: 'timeout', label: 'Timeout', suffix: 's', integer: true, min: 30, max: 3600, step: 30, stepper: true, defaultValue: 900 }),
    h(S.NumberField, { id: 'budget', label: 'Monthly budget', prefix: '$', min: 0, defaultValue: 250 })))`,
    },
    {
        name: 'OneTimeCodeField',
        module: 'OneTimeCodeField',
        group: 'Inputs',
        height: 200,
        shows: 'A sign-in code in two groups of three, half typed, and a whole one the server refused, said under its places.',
        preview: `
render(h(S.Stack, { gap: 'lg' },
    h(S.OneTimeCodeField, { id: 'code', label: 'Sign-in code', hint: 'sent to ada@example.org', groups: [3, 3], defaultValue: '481' }),
    h(S.OneTimeCodeField, { id: 'refused', label: 'Sign-in code', groups: [3, 3], defaultValue: '481226', error: 'That code has expired. Ask for a new one.' })))`,
    },
    {
        name: 'PeopleFilter',
        module: 'PeopleFilter',
        group: 'Inputs',
        height: 72,
        shows: 'The people on a board as overlapping avatars that filter it: grace is on, so the others fade.',
        preview: `
function People() {
    var state = React.useState(['grace']);
    return h(S.PeopleFilter, {
        people: [{ name: 'ada', color: 'blue' }, { name: 'grace', color: 'teal' }, { name: 'linus', color: 'violet' }, { name: 'margaret', color: 'green' }],
        value: state[0], onValueChange: state[1], words: { label: 'Assignees' },
    })
}
render(h(People))`,
    },
    {
        name: 'PeriodPicker',
        module: 'PeriodPicker',
        group: 'Inputs',
        height: 232,
        shows: 'The period a report is for: a month chosen from the recent ones with its id in the code face, and an older one typed under Other period.',
        preview: `
function Picker(props) {
    var state = React.useState(props.start);
    return h(S.Field, { id: props.id, label: 'Reporting period', required: true, hint: 'Monthly', description: props.description },
        h(S.PeriodPicker, { id: props.id, type: 'monthly', value: state[0], onValueChange: state[1], today: '2026-11-08' }))
}
render(h(S.Stack, { gap: 'lg', className: 'max-w-md' },
    h(Picker, { id: 'period', start: '202610', description: 'The month the counts are for. The report is filed under it.' }),
    h(Picker, { id: 'period-older', start: '202403' })))`,
    },
    {
        name: 'PermissionMatrix',
        module: 'PermissionMatrix',
        group: 'Data',
        height: 360,
        shows: 'Roles against permissions in groups: two built-in roles locked, and the operator role with one grant changed and not yet saved.',
        preview: `
var roles = [
    { id: 'admin', label: 'Admin', locked: true, note: '1 member' },
    { id: 'viewer', label: 'Viewer', locked: true, note: '3 members' },
    { id: 'operator', label: 'Operator', note: '1 member' },
];
var groups = [
    { id: 'runs', label: 'Runs', permissions: [
        { id: 'runs:read', label: 'View runs and logs', code: 'runs:read' },
        { id: 'runs:start', label: 'Start and cancel', code: 'runs:start' },
    ] },
    { id: 'secrets', label: 'Secrets', permissions: [
        { id: 'secrets:list', label: 'See names', code: 'secrets:list' },
        { id: 'secrets:read', label: 'Read values', code: 'secrets:read', description: 'Shown in a step that uses them' },
    ] },
];
var saved = {
    admin: ['runs:read', 'runs:start', 'secrets:list', 'secrets:read'],
    viewer: ['runs:read', 'secrets:list'],
    operator: ['runs:read', 'secrets:list'],
};
function Matrix() {
    var state = React.useState(Object.assign({}, saved, { operator: ['runs:read', 'runs:start', 'secrets:list'] }));
    var grants = state[0];
    return h(S.PermissionMatrix, {
        roles: roles, groups: groups, value: grants, saved: saved,
        onGrantChange: function (role, permission, granted) {
            var next = Object.assign({}, grants);
            next[role] = granted ? grants[role].concat([permission]) : grants[role].filter(function (id) { return id !== permission });
            state[1](next)
        },
    })
}
render(h(S.TooltipProvider, null, h(Matrix)))`,
    },
]
