import type { StorybookConfig } from '@storybook/react-vite'

const config: StorybookConfig = {
    framework: { name: '@storybook/react-vite', options: {} },
    stories: ['../src/**/*.stories.@(ts|tsx)'],
    addons: ['@storybook/addon-a11y', '@storybook/addon-docs'],
    // An HLS playlist names its segments by relative paths, so the stream is served as a folder.
    // No story shows controls or a props table, so no docgen reads the components' types.
    features: { docgenServer: false },
    typescript: { reactDocgen: false },
    staticDirs: [{ from: '../src/stories/media/fixtures/stream', to: '/media/stream' }],
    // What the library builds first: whole apps and the editor apps, then the patterns and the engine packages, then
    // the building blocks (themes, primitives, foundations), and research last. The patterns run from the app's frame
    // and layout through data, values and forms to feedback and overlays, then the parts of particular kinds of app.
    storySorts: [
        {
            order: [
                'Apps',
                ['Workspace', 'Dashboards', 'Music', 'Video', 'Query', '*'],
                'Editors',
                ['Pipeline', 'Schema', 'Query', 'Run log', 'Shared buffer', 'Scene', '*'],
                'Patterns',
                ['Frame', 'Layout', 'Data', 'Values', 'Forms', 'Feedback', 'Overlays', 'Conversation', 'Code', 'Monitoring', 'Video', '*'],
                'Charts',
                'Maps',
                'Graphs',
                'Scene',
                'Media',
                'Presentation',
                'Terminal',
                'Themes',
                ['All themes', 'Kitchen sink', 'Theme picker', 'Gallery tile'],
                'Primitives',
                'Foundations',
                'Research',
            ],
        },
    ],
}

export default config
