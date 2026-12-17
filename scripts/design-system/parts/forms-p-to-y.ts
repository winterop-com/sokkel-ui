/** The design system's parts from docs/components.md's Forms and inputs, PropertyRow to YesNoField. */
import type { Part } from '../parts'

/** Tidevann's mark, a drop over a wave in the current text color, for the screens that show the brand. */
const MARK = `
function Mark() {
    return h('svg', { viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': true, className: 'size-4' },
        h('path', { d: 'M12 4c-1 1.8-3 3.5-3 5a3 3 0 0 0 6 0c0-1.5-2-3.2-3-5Z' }),
        h('path', { d: 'M5 13c2-2 4 2 7 0s5-2 7 0v1a7 7 0 0 1-14 0Z' }));
}`

/** What Tidevann's search finds for "harbor", grouped by kind, people with a drawn picture. */
const SEARCH_DATA = `
function portrait(ground) {
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="' + ground + '"/><circle cx="32" cy="25" r="11" fill="#f1f1f1"/><path d="M12 64c2-14 10-21 20-21s18 7 20 21z" fill="#f1f1f1"/></svg>';
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}
var KINDS = [
    { kind: 'jobs', title: 'Jobs', results: [
        { id: 'nightly-export', title: 'nightly-export', detail: 'harbor \\u00b7 every night at 02:00 UTC', meta: 'failed', icon: S.Icons.Workflow, facets: { project: 'harbor', owner: 'ada' } },
        { id: 'sync-inventory', title: 'sync-inventory', detail: 'harbor \\u00b7 every 15 minutes', meta: 'running', icon: S.Icons.Workflow, facets: { project: 'harbor', owner: 'linus' } },
    ] },
    { kind: 'runs', title: 'Runs', results: [
        { id: 'run-01a1a5c6', title: 'nightly-export run 01a1a5c6', detail: 'harbor \\u00b7 failed at upload, 6 min ago', meta: '1.4s', icon: S.Icons.Play, facets: { project: 'harbor', owner: 'ada' } },
        { id: 'run-01a1a5b9', title: 'sync-inventory run 01a1a5b9', detail: 'harbor \\u00b7 running transform', meta: '-', icon: S.Icons.Play, facets: { project: 'harbor', owner: 'linus' } },
        { id: 'run-01a1a591', title: 'nightly-export run 01a1a591', detail: 'harbor \\u00b7 cancelled at upload, yesterday', meta: '4.0s', icon: S.Icons.Play, facets: { project: 'harbor', owner: 'ada' } },
    ] },
    { kind: 'people', title: 'People', results: [
        { id: 'ada', title: 'ada', detail: 'ada@example.org \\u00b7 harbor, juniper', thumbnail: portrait('#5b7fa6'), round: true, facets: { project: 'harbor', owner: 'ada' } },
        { id: 'linus', title: 'linus', detail: 'linus@example.org \\u00b7 harbor', thumbnail: portrait('#6f8f72'), round: true, facets: { project: 'harbor', owner: 'linus' } },
    ] },
    { kind: 'projects', title: 'Projects', results: [
        { id: 'harbor', title: 'harbor', detail: '2 jobs \\u00b7 ada, linus', icon: S.Icons.FolderGit2, facets: { project: 'harbor', owner: 'ada' } },
    ] },
];
function searchTidevann(query) {
    var words = query.toLowerCase().split(/\\s+/).filter(Boolean);
    return KINDS.map(function (kind) {
        var found = kind.results.filter(function (result) {
            var text = (result.title + ' ' + (result.detail || '')).toLowerCase();
            return words.every(function (word) { return text.indexOf(word) !== -1 });
        });
        return { kind: kind.kind, title: kind.title, results: found, total: found.length };
    }).filter(function (group) { return group.results.length > 0 });
}`

/** The fields a setup screen asks for the installation itself, before the first account. */
const SETUP_FIELDS = `
var FIELDS = [
    { id: 'service', label: 'Name', placeholder: 'Tidevann', help: 'Shown on the sign-in screen.', icon: h(S.Icons.Tag, { 'aria-hidden': true }) },
    { id: 'address', label: 'Address', type: 'url', mono: true, placeholder: 'https://tidevann.example.org', icon: h(S.Icons.Globe, { 'aria-hidden': true }),
        check: function (value) { return /^https?:\\/\\/\\S+$/.test(value.trim()) ? undefined : 'Enter an address that starts with https://' } },
];`

export const parts: Part[] = [
    {
        name: 'PropertyRow',
        module: 'PropertyRow',
        group: 'Forms',
        height: 160,
        shows: "A body's properties in an inspector: two numbers, a box and a select, their labels in one column so every control starts at the same line.",
        preview: `
function Body() {
    var gravity = React.useState(true);
    var interpolate = React.useState('none');
    return h(S.PropertyGroup, { className: 'max-w-xs' },
        h(S.PropertyRow, { label: 'Mass', htmlFor: 'mass' },
            h(S.NumberField, { id: 'mass', label: 'Mass', bare: true, size: 'sm', min: 0, step: 0.1, defaultValue: 1 })),
        h(S.PropertyRow, { label: 'Drag', htmlFor: 'drag' },
            h(S.NumberField, { id: 'drag', label: 'Drag', bare: true, size: 'sm', min: 0, step: 0.01, defaultValue: 0.05 })),
        h(S.PropertyRow, { label: 'Use gravity', htmlFor: 'gravity' },
            h(S.Checkbox, { id: 'gravity', checked: gravity[0], onCheckedChange: gravity[1] })),
        h(S.PropertyRow, { label: 'Interpolate', htmlFor: 'interpolate' },
            h(S.NativeSelect, { id: 'interpolate', size: 'sm', value: interpolate[0], onChange: function (event) { interpolate[1](event.target.value) } },
                h(S.NativeSelectOption, { value: 'none' }, 'None'),
                h(S.NativeSelectOption, { value: 'interpolate' }, 'Interpolate'),
                h(S.NativeSelectOption, { value: 'extrapolate' }, 'Extrapolate'))));
}
render(h(Body))`,
    },
    {
        name: 'QuickAdd',
        module: 'QuickAdd',
        group: 'Forms',
        height: 200,
        shows: 'The field that adds a task at the top of a list, empty; one adding, its text kept with a spinner; and one refused, the reason in the mark at its end.',
        preview: `
function add() { return Promise.resolve() }
render(h('div', { className: 'grid max-w-sm gap-4' },
    h(S.QuickAdd, { placeholder: 'Add a task', onAdd: add }),
    h(S.QuickAdd, { placeholder: 'Add a task', defaultValue: 'Rerun nightly-export for Monday', defaultState: { adding: true }, onAdd: add }),
    h(S.QuickAdd, { placeholder: 'Add a task', defaultValue: 'Review the failed sync-inventory runs', defaultState: { error: 'A task with that title is already open.' }, onAdd: add })))`,
    },
    {
        name: 'Rating',
        module: 'Rating',
        group: 'Inputs',
        height: 184,
        shows: 'A rating in stars held as a choice with its count beside it, a small one, one turned off, and one out of ten.',
        preview: `
function Ratings() {
    var stars = React.useState(3);
    function none() {}
    return h('div', { className: 'flex flex-col items-start gap-4' },
        h('div', { className: 'flex items-center gap-3' },
            h(S.Rating, { label: 'How was the export', value: stars[0], onValueChange: stars[1] }),
            h('span', { className: 'text-sm text-muted-foreground tabular-nums' }, stars[0] + ' of 5')),
        h(S.Rating, { label: 'How was the sync', defaultValue: 4, onValueChange: none, size: 'sm' }),
        h(S.Rating, { label: 'How was the digest', defaultValue: 2, onValueChange: none, disabled: true }),
        h(S.Rating, { label: 'How was the index', defaultValue: 7, max: 10, onValueChange: none }));
}
render(h(Ratings))`,
    },
    {
        name: 'ReferenceField',
        module: 'ReferenceField',
        group: 'Forms',
        height: 96,
        shows: "An inspector's rows that point at an asset of a scene: one at a texture, with its icon, name and a clear button, and one at nothing yet, each with the pick button that opens a search list.",
        icons: ['Image', 'AudioLines', 'FileCode', 'Box'],
        preview: `
var ASSETS = [
    { id: 'beam-cookie', label: 'beam_cookie', kind: 'texture' },
    { id: 'wood-albedo', label: 'wood_albedo', kind: 'texture' },
    { id: 'foghorn', label: 'foghorn', kind: 'audio' },
    { id: 'gulls', label: 'gulls', kind: 'audio' },
    { id: 'beam', label: 'beam.lua', kind: 'script' },
    { id: 'skiff', label: 'Skiff', kind: 'prefab' },
];
var ICONS = { texture: S.Icons.Image, audio: S.Icons.AudioLines, script: S.Icons.FileCode, prefab: S.Icons.Box };
function iconOf(reference) { return reference.kind ? h(ICONS[reference.kind], { 'aria-hidden': true }) : undefined }
render(h(S.PropertyGroup, { className: 'max-w-sm' },
    h(S.PropertyRow, { label: 'Cookie', htmlFor: 'cookie' },
        h(S.ReferenceField, { id: 'cookie', size: 'sm', accept: ['texture'], options: ASSETS, defaultValue: ASSETS[0], renderIcon: iconOf })),
    h(S.PropertyRow, { label: 'Clip', htmlFor: 'clip' },
        h(S.ReferenceField, { id: 'clip', size: 'sm', accept: ['audio'], options: ASSETS, renderIcon: iconOf }))))`,
    },
    {
        name: 'RepeatedGroup',
        module: 'RepeatedGroup',
        group: 'Forms',
        height: 340,
        shows: 'A question answered more than once: the addresses send-digest mails, a row for each with Remove, and Add for another.',
        helpers: { module: 'hooks/use-repeated', names: ['useRepeated'] },
        preview: `
function Recipients() {
    var recipients = S.useRepeated(['ada@example.org', 'grace@example.org'], function () { return '' });
    return h(S.TooltipProvider, null, h('div', { className: 'max-w-xl' },
        h(S.RepeatedGroup, {
            label: 'Recipients',
            description: 'Who send-digest mails each morning, one address an answer.',
            rows: recipients.rows,
            onAdd: function () { recipients.add() },
            onRemove: recipients.remove,
            min: 1,
            words: { item: function (place) { return 'Recipient ' + place } },
        }, function (key, index) {
            return h(S.TextField, { id: key + '-address', label: 'Address', mono: true, value: recipients.rows[index].value,
                onValueChange: function (address) { recipients.set(key, address) } });
        })));
}
render(h(Recipients))`,
    },
    {
        name: 'SaveBar',
        module: 'SaveBar',
        group: 'Forms',
        height: 252,
        shows: "Two unsaved edits to a job's settings, held at the foot of the page with Discard and Save.",
        preview: `
var SAVED = { name: 'Nightly export', schedule: '0 2 * * *' };
function Settings() {
    var saved = React.useState(SAVED);
    var draft = React.useState({ name: 'Nightly export to harbor', schedule: '0 3 * * *' });
    var count = Object.keys(draft[0]).filter(function (key) { return draft[0][key] !== saved[0][key] }).length;
    function set(key) { return function (value) { var next = Object.assign({}, draft[0]); next[key] = value; draft[1](next) } }
    return h(S.TooltipProvider, null, h('div', { className: 'flex h-[220px] flex-col' },
        h('div', { className: 'grid max-w-md flex-1 content-start gap-4' },
            h(S.TextField, { id: 'name', label: 'Name', value: draft[0].name, onValueChange: set('name') }),
            h(S.TextField, { id: 'schedule', label: 'Schedule', hint: 'cron', mono: true, value: draft[0].schedule, onValueChange: set('schedule') })),
        h(S.SaveBar, { count: count, onSave: function () { saved[1](draft[0]) }, onDiscard: function () { draft[1](saved[0]) } })));
}
render(h(Settings))`,
    },
    {
        name: 'SavedViews',
        module: 'SavedViews',
        group: 'Menus',
        height: 360,
        shows: 'The saved views of the runs listing, open: the views to pick with Mine chosen, then Save, Save as new view, Rename and Delete.',
        preview: `
var EMPTY_VIEW = { filters: [], sort: null, hidden: [], order: [], widths: {} };
var VIEWS = [
    { id: 'all', name: 'All runs', state: EMPTY_VIEW, locked: true },
    { id: 'failed-week', name: 'Failed this week', state: Object.assign({}, EMPTY_VIEW, {
        filters: [{ field: 'state', operator: 'oneOf', values: ['failed'] }, { field: 'started', operator: 'between', values: ['2026-11-02', '2026-11-08'] }],
        sort: { column: 'started', direction: 'desc' } }) },
    { id: 'mine', name: 'Mine', state: Object.assign({}, EMPTY_VIEW, {
        filters: [{ field: 'by', operator: 'oneOf', values: ['ada'] }], hidden: ['by'], order: ['state', 'duration'] }) },
];
var COLUMNS = ['id', 'job', 'state', 'by', 'started', 'duration', 'region'];
function Views() {
    var views = React.useState(VIEWS);
    var chosen = React.useState('mine');
    var state = React.useState(Object.assign({}, VIEWS[2].state, { widths: { job: 260 } }));
    return h(S.SavedViews, {
        views: views[0],
        value: chosen[0],
        current: state[0],
        columns: COLUMNS,
        defaultOpen: true,
        onValueChange: function (picked) { chosen[1](picked.id); state[1](picked.state) },
        onSave: function (next) { views[1](views[0].map(function (one) { return one.id === next.id ? next : one })) },
        onSaveNew: function (name, next) { views[1](views[0].concat([{ id: name, name: name, state: next }])); chosen[1](name) },
        onRename: function (renamed, name) { views[1](views[0].map(function (one) { return one.id === renamed.id ? Object.assign({}, one, { name: name }) : one })) },
        onDelete: function (gone) { views[1](views[0].filter(function (one) { return one.id !== gone.id })); chosen[1]('all'); state[1](EMPTY_VIEW) },
    });
}
render(h(Views))`,
    },
    {
        name: 'Search',
        module: 'Search',
        group: 'Navigation',
        height: 560,
        shows: 'The one search, open on "harbor": results grouped by kind under the field, jobs and runs with their icons, people with their pictures.',
        icons: ['Workflow', 'Play', 'FolderGit2'],
        preview:
            SEARCH_DATA +
            `
render(h(S.Search, { search: function (query) { return searchTidevann(query) }, onOpen: function () {}, defaultQuery: 'harbor', defaultOpen: true, className: 'max-w-md' }))`,
    },
    {
        name: 'SearchField',
        module: 'SearchField',
        group: 'Inputs',
        height: 100,
        shows: 'The one search box in the toolbar under a page header: the glyph, the placeholder "Search" and the `/` that focuses it.',
        preview: `
function Jobs() {
    var query = React.useState('');
    return h('div', null,
        h(S.PageHeader, { title: 'Jobs', count: '5 jobs' }),
        h(S.Toolbar, { search: h(S.SearchField, { value: query[0], onValueChange: query[1], label: 'Search jobs' }) }));
}
render(h(Jobs))`,
    },
    {
        name: 'SearchResults',
        module: 'SearchResults',
        group: 'Navigation',
        height: 688,
        shows: 'The results page for "harbor": every match grouped by kind, and beside them the facets (kind, project and owner) with what each value would keep.',
        icons: ['Workflow', 'Play', 'FolderGit2'],
        helpers: { module: 'lib/search', names: ['countFacets', 'filterGroups'] },
        preview:
            SEARCH_DATA +
            `
function Results() {
    var query = React.useState('harbor');
    var chosen = React.useState({});
    var all = searchTidevann(query[0]);
    var facets = S.countFacets(all, [{ id: 'project', title: 'Project' }, { id: 'owner', title: 'Owner' }], chosen[0]);
    return h(S.TooltipProvider, null, h(S.SearchResults, {
        query: query[0],
        onQueryChange: query[1],
        groups: S.filterGroups(all, chosen[0]),
        facets: facets,
        chosen: chosen[0],
        onChosenChange: chosen[1],
        onOpen: function () {},
    }));
}
render(h(Results))`,
    },
    {
        name: 'SecretField',
        module: 'SecretField',
        group: 'Inputs',
        height: 232,
        shows: 'An API token not set yet, a masked input with Show; and one set three days ago, sealed, never read back, with Replace.',
        preview: `
var NOW = new Date('2026-11-09T10:00:00Z');
function Token(props) {
    var token = React.useState(undefined);
    return h(S.SecretField, {
        id: props.id, label: 'API token', hint: 'sync-inventory', required: true,
        help: token[0] === undefined ? (props.sealed ? 'Saving leaves the token as it is.' : 'The token sync-inventory signs in to the api with.') : 'Saving replaces the token.',
        value: token[0], onValueChange: token[1],
        sealed: props.sealed, setAt: props.sealed ? '2026-11-06T08:30:00Z' : undefined, now: NOW,
    });
}
render(h(S.TooltipProvider, null, h('div', { className: 'grid max-w-sm gap-6' },
    h(Token, { id: 'token-new' }),
    h(Token, { id: 'token-set', sealed: true }))))`,
    },
    {
        name: 'SecretReveal',
        module: 'SecretReveal',
        group: 'Forms',
        height: 136,
        shows: 'A token shown once, with its copy button and the warning that it will not be shown again.',
        preview: `
render(h(S.TooltipProvider, null, h('div', { className: 'max-w-lg' },
    h(S.SecretReveal, { value: 'tdv_test_0000000000000000', label: 'release-bot', note: 'Keep it in a secret store, not in code.' }))))`,
    },
    {
        name: 'SettingRow',
        module: 'SettingRow',
        group: 'Forms',
        height: 192,
        shows: 'Settings as rows that name the setting with a line under it: a delay set with a slider showing its value, and a switch.',
        preview: `
function Settings() {
    var delay = React.useState(500);
    var follow = React.useState(true);
    return h('div', { className: 'max-w-2xl' },
        h(S.SettingRow, {
            title: 'Live update delay',
            description: 'How long a running job waits before its log is redrawn.',
            control: h(S.SliderField, { id: 'delay', label: 'Live update delay', inline: true, value: delay[0], onValueChange: delay[1], max: 2000, step: 100, unit: 'ms' }),
        }),
        h(S.SettingRow, {
            title: 'Follow the log',
            description: 'Keep the newest line in view while a job runs.',
            control: h(S.Switch, { 'aria-label': 'Follow the log', checked: follow[0], onCheckedChange: follow[1] }),
        }));
}
render(h(Settings))`,
    },
    {
        name: 'Setup',
        module: 'Setup',
        group: 'Frame',
        height: 840,
        shows: "The screen a fresh installation opens on: the brand pane with its flow lines beside the installation's name and address, then the first account.",
        preview:
            MARK +
            SETUP_FIELDS +
            `
render(h('div', { className: '-m-4' }, h(S.Setup, {
    mark: h(Mark), name: 'Tidevann', facts: [{ label: 'version', value: '1.4.2' }],
    art: h(S.FlowLines, { seed: 15 }),
    eyebrow: 'Welcome to Tidevann',
    description: 'Name this installation and make the first account, which can invite the rest.',
    fields: FIELDS,
    onSubmit: function () {},
})))`,
    },
    {
        name: 'SignIn',
        module: 'SignIn',
        group: 'Frame',
        height: 600,
        shows: 'A sign-in screen: the brand pane with its flow lines, mark and facts beside a username, a password and Remember me.',
        preview:
            MARK +
            `
render(h('div', { className: '-m-4' }, h(S.SignIn, {
    mark: h(Mark), name: 'Tidevann',
    facts: [{ label: 'instance', value: 'tidevann.example.org' }, { label: 'version', value: '1.4.2' }],
    eyebrow: 'Welcome to Tidevann',
    description: 'Enter your credentials to continue.',
    art: h(S.FlowLines),
    remember: true,
    onSubmit: function () {},
})))`,
    },
    {
        name: 'SignUp',
        module: 'SignUp',
        group: 'Frame',
        height: 640,
        shows: "A sign-up screen, the sign-in screen's twin: the brand pane with its level bars beside a name, an email address and a new password, and a link back to signing in.",
        preview:
            MARK +
            `
render(h('div', { className: '-m-4' }, h(S.SignUp, {
    mark: h(Mark), name: 'Tidevann',
    facts: [{ label: 'instance', value: 'tidevann.example.org' }, { label: 'version', value: '1.4.2' }],
    eyebrow: 'Welcome to Tidevann',
    description: "Make an account to follow the harbor's runs.",
    art: h(S.LevelBars, { seed: 12 }),
    onSubmit: function () {},
    signInHref: '#sign-in',
})))`,
    },
    {
        name: 'SliderField',
        module: 'SliderField',
        group: 'Inputs',
        height: 168,
        shows: 'Sliders with the name and the value on a line above: a count of workers, and a delay with its unit and a help line.',
        preview: `
function Sliders() {
    var workers = React.useState(4);
    var delay = React.useState(250);
    return h('div', { className: 'grid max-w-sm gap-8' },
        h(S.SliderField, { id: 'workers', label: 'Workers', value: workers[0], onValueChange: workers[1], min: 1, max: 16 }),
        h(S.SliderField, { id: 'delay', label: 'Retry delay', value: delay[0], onValueChange: delay[1], max: 2000, step: 50, unit: 'ms',
            help: 'How long a failed step waits before it runs again.' }));
}
render(h(Sliders))`,
    },
    {
        name: 'SwatchPicker',
        module: 'SwatchPicker',
        group: 'Inputs',
        height: 128,
        shows: "A scene's sky chosen from five pictures, dusk ringed as the chosen one.",
        preview: `
function sky(stops, body) {
    var offsets = stops.map(function (color, index) { return '<stop offset="' + index / (stops.length - 1) + '" stop-color="' + color + '"/>' }).join('');
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120" width="320" height="240"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1">' + offsets + '</linearGradient></defs><rect width="160" height="120" fill="url(#s)"/>' + (body || '') + '</svg>';
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}
var SKIES = [
    { value: 'dusk', label: 'Dusk', image: sky(['#2b3a67', '#c96f53', '#f2b36b']) },
    { value: 'clear', label: 'Clear', image: sky(['#5ea7e0', '#cfe8f7']) },
    { value: 'overcast', label: 'Overcast', image: sky(['#7d8790', '#c3c9ce'], '<ellipse cx="50" cy="40" rx="40" ry="12" fill="#e2e5e8" opacity=".5"/><ellipse cx="115" cy="62" rx="44" ry="12" fill="#e2e5e8" opacity=".4"/>') },
    { value: 'night', label: 'Night', image: sky(['#060b16', '#1b2a44'], '<circle cx="112" cy="34" r="9" fill="#e9e3c9"/><circle cx="30" cy="24" r="1" fill="#e9e3c9"/><circle cx="64" cy="16" r="1" fill="#e9e3c9"/><circle cx="80" cy="44" r="1" fill="#e9e3c9"/>') },
    { value: 'fog', label: 'Fog', image: sky(['#b9c3c9', '#e5e9eb']) },
];
render(h(S.SwatchPicker, { label: 'Sky', options: SKIES, defaultValue: 'dusk' }))`,
    },
    {
        name: 'TagsField',
        module: 'TagsField',
        group: 'Inputs',
        height: 360,
        shows: 'Labels as chips with suggestions, an empty field with a placeholder and help, one that takes three at most, and one turned off.',
        preview: `
var LABELS = ['harbor', 'juniper', 'larkspur', 'nightly', 'export', 'inventory', 'orders', 'digest', 'index', 'urgent'];
function Tags() {
    var labels = React.useState(['harbor', 'nightly']);
    return h('div', { className: 'grid max-w-md gap-4' },
        h(S.TagsField, { id: 'labels', label: 'Labels', value: labels[0], onValueChange: labels[1], suggestions: LABELS }),
        h(S.TagsField, { id: 'notify', label: 'Notify', help: 'Press Enter or type a comma after each name.', placeholder: 'ada, grace',
            suggestions: ['ada', 'grace', 'linus', 'margaret'], normalize: function (text) { return text.trim().toLowerCase() } }),
        h(S.TagsField, { id: 'projects', label: 'Projects', max: 3, defaultValue: ['harbor', 'juniper', 'larkspur'], hint: 'Up to 3' }),
        h(S.TagsField, { id: 'steps', label: 'Steps', defaultValue: ['fetch', 'transform', 'validate'], disabled: true }));
}
render(h(Tags))`,
    },
    {
        name: 'TimeField',
        module: 'TimeField',
        group: 'Inputs',
        height: 424,
        shows: 'Times of day: one with a value, an empty one with help, one on a 12-hour clock, one with seconds and one naming its zone.',
        preview: `
function Times() {
    var at = React.useState('02:00');
    return h('div', { className: 'grid max-w-sm gap-4' },
        h(S.TimeField, { id: 'at', label: 'Runs at', value: at[0], onValueChange: at[1] }),
        h(S.TimeField, { id: 'quiet', label: 'Quiet from', help: 'No digest is sent after this time.' }),
        h(S.TimeField, { id: 'twelve', label: 'Digest at', clock: 12, defaultValue: '17:30' }),
        h(S.TimeField, { id: 'seconds', label: 'Cut-off', seconds: true, defaultValue: '23:59:30', required: true }),
        h(S.TimeField, { id: 'zone', label: 'Window opens', zone: 'UTC', defaultValue: '22:00' }));
}
render(h(Times))`,
    },
    {
        name: 'TreeSelect',
        module: 'TreeSelect',
        group: 'Inputs',
        height: 472,
        shows: "A tree select in a form, open: Tidevann's projects with their jobs, harbor and juniper unfolded and sync-inventory chosen.",
        icons: ['FolderGit2', 'Workflow'],
        preview: `
var PROJECTS = [
    { id: 'harbor', label: 'harbor', icon: S.Icons.FolderGit2, meta: '2', children: [
        { id: 'nightly-export', label: 'nightly-export', icon: S.Icons.Workflow },
        { id: 'sync-inventory', label: 'sync-inventory', icon: S.Icons.Workflow },
    ] },
    { id: 'juniper', label: 'juniper', icon: S.Icons.FolderGit2, meta: '2', children: [
        { id: 'rebuild-index', label: 'rebuild-index', icon: S.Icons.Workflow },
        { id: 'import-orders', label: 'import-orders', icon: S.Icons.Workflow },
    ] },
    { id: 'larkspur', label: 'larkspur', icon: S.Icons.FolderGit2, meta: '1', children: [
        { id: 'send-digest', label: 'send-digest', icon: S.Icons.Workflow },
    ] },
];
function Schedule() {
    var job = React.useState(['sync-inventory']);
    return h('div', { className: 'grid max-w-md gap-6' },
        h(S.TextField, { id: 'name', label: 'Name', defaultValue: 'Hourly sync' }),
        h(S.Field, { id: 'job', label: 'Job', required: true },
            h(S.TreeSelect, { id: 'job', nodes: PROJECTS, value: job[0], onValueChange: job[1], defaultExpanded: ['harbor', 'juniper'], defaultOpen: true })));
}
render(h(Schedule))`,
    },
    {
        name: 'UnsavedChangesDialog',
        module: 'UnsavedChanges',
        group: 'Overlays',
        height: 520,
        shows: 'Cancel pressed after editing a job: the question whether to discard the changes, open on top of the dialog that keeps them.',
        helpers: { module: 'components/UnsavedChanges', names: ['useUnsavedGuard'] },
        preview: `
var SAVED = { name: 'Import orders', timeout: '900' };
function Edit() {
    var open = React.useState(true);
    var saved = React.useState(SAVED);
    var draft = React.useState({ name: 'Import monthly orders', timeout: '1200' });
    var dirty = JSON.stringify(draft[0]) !== JSON.stringify(saved[0]);
    var guard = S.useUnsavedGuard({ dirty: dirty, defaultAsking: true, onClose: function () { draft[1](saved[0]); open[1](false) } });
    function set(key) { return function (value) { var next = Object.assign({}, draft[0]); next[key] = value; draft[1](next) } }
    return h(S.DialogShell, {
        open: open[0],
        onOpenChange: guard.onOpenChange,
        title: 'Edit import-orders',
        footer: dirty ? 'Unsaved changes' : undefined,
        confirm: { label: 'Save', onConfirm: function () { saved[1](draft[0]); open[1](false) } },
    },
        h(S.TextField, { id: 'edit-name', label: 'Name', value: draft[0].name, onValueChange: set('name') }),
        h(S.TextField, { id: 'edit-timeout', label: 'Timeout', hint: 'seconds', mono: true, value: draft[0].timeout, onValueChange: set('timeout') }),
        h(S.UnsavedChangesDialog, { guard: guard }));
}
render(h(S.TooltipProvider, null, h(Edit)))`,
    },
    {
        name: 'VectorField',
        module: 'VectorField',
        group: 'Inputs',
        height: 128,
        shows: "An inspector's vectors, each axis tagged in its color: a position in three axes, an offset in two and a rotation in four.",
        preview: `
function Vectors() {
    var position = React.useState([12.4, 0, -3.75]);
    return h(S.PropertyGroup, { className: 'max-w-sm' },
        h(S.PropertyRow, { label: 'Position', htmlFor: 'position' },
            h(S.VectorField, { id: 'position', label: 'Position', size: 'sm', value: position[0], onValueChange: position[1], precision: 2 })),
        h(S.PropertyRow, { label: 'Offset', htmlFor: 'offset' },
            h(S.VectorField, { id: 'offset', label: 'Offset', axes: 'xy', size: 'sm', defaultValue: [0.5, 1] })),
        h(S.PropertyRow, { label: 'Rotation', htmlFor: 'rotation' },
            h(S.VectorField, { id: 'rotation', label: 'Rotation', axes: 'xyzw', size: 'sm', step: 0.01, precision: 2, defaultValue: [0, 0.38, 0, 0.92] })));
}
render(h(Vectors))`,
    },
    {
        name: 'YesNoField',
        module: 'YesNoField',
        group: 'Forms',
        height: 208,
        shows: 'A yes or no question answered, with Clear to take the answer back, and an optional one left unanswered.',
        preview: `
function YesNo(props) {
    var value = React.useState(props.initial);
    return h(S.YesNoField, { id: props.id, label: props.label, description: props.description, value: value[0], onValueChange: value[1] });
}
render(h('div', { className: 'grid max-w-sm gap-6' },
    h(YesNo, { id: 'cleaned', label: 'Gauge board cleaned', description: 'Before the reading was taken.', initial: false }),
    h(YesNo, { id: 'checked', label: 'Gauge checked by a second reader', initial: null })))`,
    },
    {
        name: 'Segmented',
        module: 'Segmented',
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
        group: 'Inputs',
        height: 272,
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
        group: 'Inputs',
        height: 96,
        shows: 'A project chosen from three, closed as a form shows it at rest.',
        preview: `
render(h('div', { className: 'grid max-w-md gap-4' },
    h(S.SelectField, { id: 'project', label: 'Project', defaultValue: 'harbor', options: [{ value: 'harbor', label: 'harbor' }, { value: 'juniper', label: 'juniper' }, { value: 'larkspur', label: 'larkspur' }] })))`,
    },
    {
        name: 'SwitchField',
        module: 'SwitchField',
        group: 'Inputs',
        height: 136,
        shows: 'A setting turned on with a line that explains it, and one turned off.',
        preview: `
render(h('div', { className: 'grid max-w-md gap-2' },
    h(S.SwitchField, { id: 'digest', label: 'Send a daily digest', explain: 'To ada and grace at 08:00.', defaultChecked: true }),
    h(S.SwitchField, { id: 'pause', label: 'Pause the scheduler' })))`,
    },
]
