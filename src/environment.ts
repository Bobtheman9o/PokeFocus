import { preferences, validPreferences, type Preferences } from './touch'
export const times = ['Sunrise', 'Daytime', 'Golden hour', 'Sunset', 'Night'] as const
export const seasons = ['Spring', 'Summer', 'Autumn', 'Winter'] as const
export const weather = [
  'Clear',
  'Partly cloudy',
  'Overcast',
  'Light rain',
  'Heavy rain',
  'Morning fog',
  'Snow',
] as const
export const soundscapes = [
  'Follow garden',
  'Gentle rain',
  'Forest',
  'Morning birds',
  'Crickets',
  'Soft wind',
  'Campfire',
] as const
export const decorations = [
  { id: 'flowers', name: 'Flower patch', hours: 1, x: 146, y: 157 },
  { id: 'sign', name: 'Wooden sign', hours: 3, x: 46, y: 65 },
  { id: 'lantern', name: 'Lantern', hours: 5, x: 177, y: 168 },
  { id: 'mushrooms', name: 'Mushroom cluster', hours: 10, x: 63, y: 158 },
  { id: 'pond', name: 'Small pond', hours: 15, x: 104, y: 160 },
  { id: 'fire', name: 'Campfire', hours: 25, x: 37, y: 166 },
  { id: 'bench', name: 'Wooden bench', hours: 40, x: 75, y: 60 },
  { id: 'cherry', name: 'Cherry blossom tree', hours: 60, x: 18, y: 67 },
  { id: 'statue', name: 'Golden garden statue', hours: 100, x: 181, y: 77 },
] as const
export type Decor = (typeof decorations)[number]
export type Season = (typeof seasons)[number]
export type Weather = (typeof weather)[number]
export type Time = (typeof times)[number]
export type Settings = {
  touch: Preferences
  time: Time | 'Auto'
  weather: Weather | 'Auto'
  season: Season | 'Auto'
  particles: number
  life: boolean
  reduced: boolean
  enabled: Decor['id'][]
  developer: boolean
  audio: boolean
  ambience: number
  effects: number
  alerts: number
  sound: (typeof soundscapes)[number]
  background: boolean
}
export const defaults: Settings = {
  touch: preferences,
  time: 'Auto',
  weather: 'Auto',
  season: 'Auto',
  particles: 70,
  life: true,
  reduced: false,
  enabled: [],
  developer: false,
  audio: false,
  ambience: 40,
  effects: 25,
  alerts: 45,
  sound: 'Follow garden',
  background: true,
}
export const unlocked = (minutes: number) => decorations.filter((d) => d.hours * 60 <= minutes)
export function validSettings(s: Settings, minutes: number) {
  if (!s || typeof s !== 'object' || Object.keys(s).some((k) => !Object.hasOwn(defaults, k))) return false
  return (
    validPreferences(s.touch) &&
    (s.time === 'Auto' || times.includes(s.time)) &&
    (s.weather === 'Auto' || weather.includes(s.weather)) &&
    (s.season === 'Auto' || seasons.includes(s.season)) &&
    soundscapes.includes(s.sound) &&
    [s.particles, s.ambience, s.effects, s.alerts].every(
      (n) => Number.isInteger(n) && n >= 0 && n <= 100,
    ) &&
    [s.developer, s.life, s.reduced, s.audio, s.background].every((b) => typeof b === 'boolean') &&
    Array.isArray(s.enabled) &&
    s.enabled.length <= decorations.length &&
    new Set(s.enabled).size === s.enabled.length &&
    s.enabled.every((id) => unlocked(minutes).some((d) => d.id === id))
  )
}

const starts = [300, 480, 960, 1140, 1260]
const smooth = (f: number) => f * f * (3 - 2 * f)
export const seasonOf = (month: number) => seasons[Math.floor(((month + 10) % 12) / 3)]
export function daylight(minutes: number) {
  const index = starts.filter((t) => minutes >= t).length - 1
  const at = index < 0 ? 4 : index
  // Twenty-five minutes either side of each boundary. Hold the full
  // midday and midnight colours between transitions, even at midnight.
  const boundary = starts.findIndex((t) => Math.abs(t - minutes) < 25)
  if (boundary < 0) return { time: times[at], a: at, b: at, u: 0 }
  return {
    time: times[at],
    a: (boundary + 4) % 5,
    b: boundary,
    u: smooth((minutes - starts[boundary] + 25) / 50),
  }
}
function hash(n: number) {
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  return (n ^ (n >>> 16)) >>> 0
}
// UTC buckets keep forecasts stable across restarts and daylight-saving
// changes. Only the time of a fog bank depends on local morning hours.
function forecast(bucket: number, season: Season): Weather {
  const hour = new Date(bucket * 7200000).getHours()
  const p = hash(bucket + 1219) % 100
  if (hour >= 5 && hour < 9 && p < 28) return 'Morning fog'
  if (p < 36) return 'Clear'
  if (p < 63) return 'Partly cloudy'
  if (p < 79) return 'Overcast'
  if (season === 'Winter' && p < 96) return 'Snow'
  return p < 94 ? 'Light rain' : 'Heavy rain'
}
// Cloud cover, rainfall, mist, snowfall.
const strengths: Record<Weather, number[]> = {
  Clear: [0, 0, 0, 0],
  'Partly cloudy': [0.45, 0, 0, 0],
  Overcast: [0.94, 0, 0, 0],
  'Light rain': [0.76, 0.42, 0, 0],
  'Heavy rain': [1, 1, 0, 0],
  'Morning fog': [0.36, 0, 1, 0],
  Snow: [0.52, 0, 0, 1],
}
export const cycleMs = 72000
export function environment(s: Settings, now: number, cycleStart?: number) {
  const local = new Date(now)
  let minutes =
    local.getHours() * 60 + local.getMinutes() + local.getSeconds() / 60 + local.getMilliseconds() / 60000
  if (cycleStart !== undefined) {
    // Preview every hour even on a day when the system clock skips an hour.
    const ms = (((now - cycleStart) % cycleMs) + cycleMs) % cycleMs
    minutes = (ms * 1440) / cycleMs
    local.setHours(0, 0, 0, Math.floor(minutes * 60000))
  }
  const season = s.season === 'Auto' ? seasonOf(local.getMonth()) : s.season
  const sky =
    s.time === 'Auto' ? daylight(minutes) : daylight([390, 720, 1050, 1200, 0][times.indexOf(s.time)])
  const light = (v: number[]) => v[sky.a] + (v[sky.b] - v[sky.a]) * sky.u
  const bucket = Math.floor(local.getTime() / 7200000)
  const auto = s.weather === 'Auto'
  const target = auto ? forecast(bucket, season) : (s.weather as Weather)
  const prior = auto ? forecast(bucket - 1, season) : target
  const fade = smooth(Math.min(1, (local.getTime() / 7200000 - bucket) * 7.5))
  const amount = (i: number) => strengths[prior][i] * (1 - fade) + strengths[target][i] * fade
  const cloud = amount(0),
    rain = amount(1),
    fog = amount(2),
    snow = amount(3)
  const dark = light([0.08, 0, 0.07, 0.53, 1]),
    dawn = light([1, 0, 0, 0, 0]),
    gold = light([0, 0, 1, 0.25, 0])
  const chill = season === 'Winter' ? 1 : snow
  const key = [
    season,
    sky.a,
    sky.b,
    ...[sky.u, cloud, rain, fog, snow].map((v) => Math.round(v * 64)),
  ].join(':')
  return {
    ...sky,
    minutes,
    season,
    weather: fade < 0.5 ? prior : target,
    cloud,
    rain,
    fog,
    snow,
    chill,
    dark,
    dawn,
    gold,
    key,
    reduced: s.reduced,
    life: s.life,
    density: s.particles / 100,
    enabled: s.enabled,
  }
}
export type Environment = ReturnType<typeof environment>
