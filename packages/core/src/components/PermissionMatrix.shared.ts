import { writeCount } from '../lib/numbers'
import type { WordsPart, WordMessages } from '../lib/words'
import type { PermissionMatrixWords, Grants, MatrixRole, MatrixGroup } from './PermissionMatrix'

export const PERMISSION_MATRIX_WORDS: PermissionMatrixWords = {
    permission: 'Permission',
    role: 'Role',
    builtIn: 'Built in, read-only',
    changed: 'Changed',
    toggle: (permission, role) => `${permission} for ${role}`,
    held: (granted, total) => `${writeCount(granted)} of ${writeCount(total)}`,
}

/** Where a catalog holds a permission matrix's words, and the arguments its phrases name. */
export const PERMISSION_MATRIX_PART: WordsPart<PermissionMatrixWords> = {
    id: 'permissionMatrix',
    words: PERMISSION_MATRIX_WORDS,
    args: { toggle: 'permission role', held: 'granted total' },
}

/** A permission matrix's phrases as ICU messages in English, for the catalog. */
export const PERMISSION_MATRIX_MESSAGES: WordMessages<PermissionMatrixWords> = {
    toggle: '{permission} for {role}',
    held: '{granted} of {total}',
}

export const has = (grants: Grants | undefined, role: string, permission: string) => grants?.[role]?.includes(permission) === true

/** The number of cells that differ between two sets of grants, for the given roles and groups. */
export function countChanges(value: Grants, saved: Grants, roles: readonly MatrixRole[], groups: readonly MatrixGroup[]): number {
    let count = 0
    for (const role of roles)
        for (const group of groups)
            for (const permission of group.permissions)
                if (has(value, role.id, permission.id) !== has(saved, role.id, permission.id)) count += 1
    return count
}
