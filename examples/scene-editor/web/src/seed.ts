/** The scene and scripts the demo starts from: the harbor's pier scene at dusk. */

import type { Script, Scene, Thing } from './model'

const BEAM = `-- Turns the lighthouse's lantern and its beam while the scene plays.
local speed = 40 -- degrees a second

print("Beam turning at " .. speed .. " degrees a second")

function update(dt)
  self.rotation.y = self.rotation.y + speed * dt
end
`

const BOB = `-- Rocks a buoy on the swell.
local height = 0.25 -- meters up and down
local period = 3 -- seconds for one swell

local base = self.position.y
print("Bobbing " .. height .. " m every " .. period .. " s")

function update(dt)
  local phase = time / period * 2 * math.pi
  self.position.y = base + height * math.sin(phase)
  self.rotation.z = 6 * math.cos(phase)
end
`

const SAIL = `-- Takes the trawler out of the harbor and back, round a circle.
local radius = 9 -- meters from the harbor mouth
local lap = 40 -- seconds for a lap

local cx = self.position.x
local cz = self.position.z + radius
local laps = 0
print("Sailing a lap of " .. lap .. " s")

function update(dt)
  local angle = time / lap * 2 * math.pi
  self.position.x = cx + radius * math.sin(angle)
  self.position.z = cz - radius * math.cos(angle)
  self.rotation.y = 90 - angle * 180 / math.pi
  local done = math.floor(time / lap)
  if done > laps then
    laps = done
    print("Lap " .. laps .. " done, back at the harbor mouth")
  end
end
`

export function seedScripts(): Script[] {
    return [
        { id: 'beam.lua', name: 'beam.lua', source: BEAM },
        { id: 'buoy_bob.lua', name: 'buoy_bob.lua', source: BOB },
        { id: 'sail.lua', name: 'sail.lua', source: SAIL },
    ]
}

const thing = (patch: Partial<Thing> & Pick<Thing, 'id' | 'name' | 'prefab' | 'color'>): Thing => ({
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    visible: true,
    script: null,
    ...patch,
})

export function seedScenes(): Scene[] {
    return [
        {
            id: 'pier-scene',
            name: 'Pier scene',
            things: [
                thing({
                    id: 'lighthouse',
                    name: 'Lighthouse',
                    prefab: 'lighthouse',
                    color: '#b22222',
                    position: [5, 0, -3],
                    script: 'beam.lua',
                }),
                thing({ id: 'pier', name: 'Pier', prefab: 'pier', color: '#cd853f', position: [-4, 0, 1], rotation: [0, 28.6, 0] }),
                thing({ id: 'buoy-red', name: 'Buoy red', prefab: 'buoy', color: '#b22222', position: [1, 0, 4], script: 'buoy_bob.lua' }),
                thing({
                    id: 'buoy-green',
                    name: 'Buoy green',
                    prefab: 'buoy',
                    color: '#2e8b57',
                    position: [8, 0, 2],
                    script: 'buoy_bob.lua',
                }),
                thing({
                    id: 'trawler',
                    name: 'Trawler',
                    prefab: 'trawler',
                    color: '#4682b4',
                    position: [-1, 0, -5],
                    rotation: [0, -17.2, 0],
                    script: 'sail.lua',
                }),
                thing({ id: 'skiff', name: 'Skiff', prefab: 'skiff', color: '#2e8b57', position: [-7.5, 0, 5], rotation: [0, 40, 0] }),
                thing({ id: 'rock', name: 'Rock', prefab: 'rock', color: '#696969', position: [9, 0, -6], scale: [1.4, 1, 1.2] }),
            ],
        },
    ]
}
