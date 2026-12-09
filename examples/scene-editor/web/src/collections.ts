/** What the fake server keeps: the scene, the project's scripts and the person's settings. */

import { collection } from 'tidevann-shared/backend'

import { DEFAULT_PREFS, type Prefs, type Scene, type Script } from './model'
import { seedScenes, seedScripts } from './seed'

export const scenes = collection<Scene>('scenes', () => seedScenes())

export const scripts = collection<Script>('scripts', () => seedScripts())

export const prefs = collection<Prefs>('prefs', () => [{ id: 'prefs', ...DEFAULT_PREFS }])
