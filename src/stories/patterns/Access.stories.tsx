import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState, type ReactNode } from 'react'

import { PermissionMatrix, type Grants, type MatrixGroup, type MatrixRole } from '@winterop-com/sokkel-ui/PermissionMatrix'
import { SaveBar } from '@winterop-com/sokkel-ui/SaveBar'
import { SecretReveal } from '@winterop-com/sokkel-ui/SecretReveal'
import { TooltipProvider } from '@winterop-com/sokkel-ui/primitives/tooltip'
import { Stack } from '@winterop-com/sokkel-ui/Layout'

/** The parts of an app's access screens: a secret shown once, unsaved edits, and roles against permissions. */
function Ground({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
    return (
        <TooltipProvider>
            <Stack gap="xl" className={wide ? undefined : 'max-w-lg'}>
                {children}
            </Stack>
        </TooltipProvider>
    )
}

const ROLES: MatrixRole[] = [
    { id: 'admin', label: 'Admin', locked: true, note: '1 member' },
    { id: 'viewer', label: 'Viewer', locked: true, note: '3 members' },
    { id: 'operator', label: 'Operator', note: '1 member' },
]

const GROUPS: MatrixGroup[] = [
    {
        id: 'runs',
        label: 'Runs',
        permissions: [
            { id: 'runs:read', label: 'View runs and logs', code: 'runs:read' },
            { id: 'runs:start', label: 'Start and cancel', code: 'runs:start' },
        ],
    },
    {
        id: 'secrets',
        label: 'Secrets',
        permissions: [
            { id: 'secrets:list', label: 'See names', code: 'secrets:list' },
            { id: 'secrets:read', label: 'Read values', code: 'secrets:read', description: 'Shown in a step that uses them' },
        ],
    },
]

const SAVED: Grants = {
    admin: ['runs:read', 'runs:start', 'secrets:list', 'secrets:read'],
    viewer: ['runs:read', 'secrets:list'],
    operator: ['runs:read', 'secrets:list'],
}

function Matrix() {
    const [grants, setGrants] = useState<Grants>({ ...SAVED, operator: ['runs:read', 'runs:start', 'secrets:list'] })
    return (
        <Ground wide>
            <PermissionMatrix
                roles={ROLES}
                groups={GROUPS}
                value={grants}
                saved={SAVED}
                onGrantChange={(role, permission, granted) =>
                    setGrants({
                        ...grants,
                        [role]: granted ? [...grants[role], permission] : grants[role].filter((id) => id !== permission),
                    })
                }
            />
        </Ground>
    )
}

function Saving() {
    const [count, setCount] = useState(3)
    return (
        <TooltipProvider>
            <Stack gap="none" className="h-svh bg-background text-foreground">
                <div className="min-h-0 flex-1 overflow-y-auto">
                    <Stack gap="none" className="min-h-full">
                        <div className="flex-1 p-6 text-sm text-muted-foreground">The page's content scrolls over the bar.</div>
                        <SaveBar count={count} onSave={() => setCount(0)} onDiscard={() => setCount(0)} />
                    </Stack>
                </div>
            </Stack>
        </TooltipProvider>
    )
}

const meta: Meta = { title: 'Patterns/Forms/Access', parameters: { frame: 'padded' } }
export default meta

/** A token shown once, with its copy button and the warning that it will not be shown again. */
export const Secret: StoryObj = {
    name: 'Secret reveal',
    render: () => (
        <Ground>
            <SecretReveal value="tdv_test_0000000000000000" label="release-bot" note="Keep it in a secret store, not in code." />
        </Ground>
    ),
}

/** Three unsaved edits held at the foot of the page, with Discard and Save. */
export const Unsaved: StoryObj = { parameters: { frame: 'none' }, name: 'Save bar', render: () => <Saving /> }

/** Two built-in roles read-only and a custom one with two boxes changed since it was saved. */
export const Permissions: StoryObj = { name: 'Permission matrix', render: () => <Matrix /> }
