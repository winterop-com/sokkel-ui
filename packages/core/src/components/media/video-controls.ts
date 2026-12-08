'use client'

import { createContext } from 'react'

/**
 * Whether the players under it draw their own controls. A frame that names and states its feed
 * itself, such as a camera wall's tile, sets it false, so the player's bar does not cover the
 * frame's own foot; the player still answers its keys and shows its play button until it plays.
 */
export const VideoControlsContext = createContext(true)
