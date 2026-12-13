import { describe, expect, it } from 'vitest'

import { reloadReason } from './use-auto-reload.shared'

describe('reloadReason', () => {
    it('reloads for a new build, then for age, and not while the build is unknown', () => {
        expect(reloadReason({ build: '1.2.0', deployed: '1.3.0', aged: false })).toBe('build')
        expect(reloadReason({ build: '1.2.0', deployed: '1.2.0', aged: true })).toBe('age')
        expect(reloadReason({ build: '1.2.0', deployed: undefined, aged: false })).toBeUndefined()
        expect(reloadReason({ build: undefined, deployed: '1.3.0', aged: false })).toBeUndefined()
    })
})
