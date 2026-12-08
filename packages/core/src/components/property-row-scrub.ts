'use client'

import { createContext } from 'react'

import { type ScrubHandleProps } from '../hooks/use-scrub'

/**
 * Where a field in a property row hands the row its scrub handle, so a drag on the row's label
 * scrubs it; null outside a row.
 */
export const PropertyRowScrub = createContext<((handle: ScrubHandleProps | undefined) => void) | null>(null)
