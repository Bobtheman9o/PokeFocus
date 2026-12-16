// One exposure index is shared by the desktop, viewer and sprite sheet.
// Each entry gives the number of frames and milliseconds per frame at 1×.
export const clips = {
  Idle: [8, 290],
  Blinking: [8, 95],
  Looking: [8, 180],
  Sitting: [8, 210],
  'Ear twitch': [8, 115],
  Washing: [8, 150],
  Yawning: [8, 205],
  Sparks: [8, 110],
  'Tail flick': [8, 110],
  Walking: [8, 115],
  Running: [10, 55],
  Hopping: [8, 85],
  'Perking up': [4, 65],
  Jumping: [8, 85],
  Grabbing: [8, 95],
  Climbing: [8, 130],
  'Ceiling grab': [8, 105],
  Hanging: [8, 230],
  Traversing: [10, 130],
  'Looking down': [8, 210],
  'Wall turn': [8, 100],
  Descending: [8, 135],
  Landing: [8, 85],
  Celebrating: [8, 110],
} as const
export type Pose = keyof typeof clips
export const actions = Object.keys(clips) as Pose[]
export const period = (pose: Pose) => clips[pose][0] * clips[pose][1]
export const frameAt = (pose: Pose, ms: number) =>
  Math.floor(Math.max(0, ms) / clips[pose][1]) % clips[pose][0]
export const cycle = (pose: Pose, u: number) => Math.max(0, Math.min(0.99999, u)) * period(pose)
