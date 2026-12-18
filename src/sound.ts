import { panelHidden, onVisibility } from './visible'
import { useEffect, useRef } from 'react'
import { environment, type Settings, type Environment } from './environment'
import { read, type Snapshot } from './session'

// Gain weights are continuous during automatic light and weather changes.
export function soundLevels(s: Settings, e: Environment, hidden: boolean) {
  const auto = s.sound === 'Follow garden'
  const select = (name: Settings['sound'], level: number) => (auto ? level : Number(name === s.sound))
  const dry = (1 - e.rain) * (1 - e.snow)
  const woods = (1 - e.chill) * dry
  return {
    sfx: s.audio ? s.effects / 100 : 0,
    master: s.audio && (!hidden || s.background) ? s.ambience / 100 : 0,
    rain: select('Gentle rain', e.rain),
    leaves: select('Forest', woods * (1 - e.dark) * 0.64),
    birds: select('Morning birds', woods * (1 - e.dark) * (0.12 + e.dawn * 0.88)),
    crickets: select('Crickets', woods * e.dark),
    wind: select('Soft wind', 0.18 + 0.45 * e.chill + 0.2 * e.cloud),
    fire: select('Campfire', e.enabled.includes('fire') ? 0.8 : 0),
  }
}
const random = (a: number, b: number) => a + Math.random() * (b - a)
const ramp = (node: GainNode, value: number, seconds = 0.28) =>
  node.gain.setTargetAtTime(value, node.context.currentTime, seconds)

function gardenSound() {
  const ctx = new AudioContext()
  const bus = (output: AudioNode) => {
    const g = ctx.createGain()
    g.gain.value = 0
    g.connect(output)
    return g
  }
  const bed = bus(ctx.destination),
    ui = bus(ctx.destination),
    timer = bus(ctx.destination)
  const noise = ctx.createBuffer(2, ctx.sampleRate * 9, ctx.sampleRate)
  for (let channel = 0; channel < 2; channel++) {
    const data = noise.getChannelData(channel)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  // Filter continuous stereo noise with independent slow gusts. No sampled
  // music, recorded ambience, or fades to silence at a loop boundary.
  const texture = (frequency: number, sweep: number, hz: number, rate: number) => {
    const level = bus(bed),
      filter = ctx.createBiquadFilter(),
      source = ctx.createBufferSource()
    filter.type = 'lowpass'
    filter.frequency.value = frequency
    filter.Q.value = -3
    const lfo = ctx.createOscillator(),
      depth = ctx.createGain()
    lfo.frequency.value = hz
    depth.gain.value = sweep
    lfo.connect(depth).connect(filter.frequency)
    source.buffer = noise
    source.loop = true
    source.playbackRate.value = rate
    source.connect(filter).connect(level)
    source.start(0, random(0, 8))
    lfo.start()
    return level
  }
  const wind = texture(370, 132, 0.083, 0.69)
  const air = texture(1830, 570, 0.131, 0.93)
  const rain = texture(5290, 420, 0.042, 1.03)
  const fire = texture(930, 180, 0.33, 0.79)
  function note(
    out: GainNode,
    at: number,
    pitch: number,
    end: number,
    duration: number,
    strength: number,
    pan = 0,
  ) {
    const tone = ctx.createOscillator(),
      g = ctx.createGain(),
      p = ctx.createStereoPanner()
    p.pan.value = pan
    tone.frequency.setValueAtTime(pitch, at)
    tone.frequency.exponentialRampToValueAtTime(end, at + duration * 0.76)
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(strength, at + Math.min(0.016, duration * 0.18))
    g.gain.exponentialRampToValueAtTime(0.00001, at + duration)
    tone.connect(g).connect(p).connect(out)
    tone.start(at)
    tone.stop(at + duration + 0.01)
  }
  function crackle(at: number, weight: number) {
    const pop = ctx.createBufferSource(),
      g = ctx.createGain(),
      filter = ctx.createBiquadFilter()
    pop.buffer = noise
    filter.frequency.value = random(900, 4800)
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(random(0.02, 0.085) * weight, at + 0.0018)
    g.gain.exponentialRampToValueAtTime(0.00001, at + random(0.025, 0.092))
    pop.connect(filter).connect(g).connect(bed)
    pop.start(at, random(0, 8), 0.1)
  }
  let next = 0
  function mix(settings: Settings, cycle?: number) {
    const levels = soundLevels(settings, environment(settings, Date.now(), cycle), panelHidden())
    const { leaves, birds, crickets } = levels
    ramp(ui, levels.sfx, 0.055)
    ramp(timer, settings.alerts / 100, 0.055)
    ramp(bed, levels.master, 0.15)
    ramp(wind, 0.21 * levels.wind + 0.048 * leaves)
    ramp(air, 0.065 * leaves + 0.035 * birds + 0.015 * crickets)
    ramp(rain, 0.092 * levels.rain)
    ramp(fire, 0.089 * levels.fire)
    if (!levels.master) return
    // Schedule ahead in audio time so minimising the panel preserves rhythm.
    next = Math.max(next, ctx.currentTime + 0.01)
    while (next < ctx.currentTime + 1.25) {
      const at = next
      next += random(0.17, 0.36)
      if (Math.random() < levels.fire * 0.78) crackle(at, levels.fire)
      if (Math.random() < levels.rain * 0.48)
        note(bed, at, random(520, 790), random(880, 1300), 0.074, 0.011, random(-0.8, 0.8))
      if (Math.random() < 0.08 * birds + 0.021 * leaves) {
        const base = random(1550, 2410),
          pan = random(-0.72, 0.72)
        for (let i = 0; i < 3; i++)
          note(
            bed,
            at + i * 0.156,
            base * random(0.96, 1.15),
            base * (i === 2 ? 0.8 : 1.33),
            random(0.108, 0.185),
            0.014,
            pan,
          )
      }
      if (Math.random() < crickets * 0.36) {
        const base = random(3430, 3790),
          pan = random(-0.72, 0.72)
        for (let i = 0; i < 5; i++) note(bed, at + i * 0.039, base, base * 1.04, 0.031, 0.0075, pan)
      }
    }
  }
  return {
    mix,
    resume: () => {
      if (ctx.state === 'suspended') void ctx.resume()
    },
    tap: () => note(ui, ctx.currentTime, 620, 930, 0.087, 0.063),
    chime: () =>
      [523.25, 659.26, 783.99, 1046.5].forEach((pitch, i) =>
        note(timer, ctx.currentTime + i * 0.16, pitch, pitch, 0.97, 0.103 - i * 0.011),
      ),
    close: () => {
      for (const g of [bed, ui, timer]) ramp(g, 0, 0.03)
      window.setTimeout(() => void ctx.close(), 240)
    },
  }
}

let player: ReturnType<typeof gardenSound> | undefined
export function playChime() {
  player?.chime()
}
export function useGardenAudio(data: Snapshot | undefined, s: Settings, cycle?: number) {
  const wasActive = useRef(false)
  useEffect(() => {
    if (!s.audio) return
    const audio = gardenSound()
    player = audio
    const click = (e: MouseEvent) => {
      audio.resume()
      if (e.target instanceof Element && e.target.closest('button:enabled,select:enabled')) audio.tap()
    }
    audio.resume()
    document.addEventListener('click', click)
    return () => {
      document.removeEventListener('click', click)
      player = undefined
      audio.close()
    }
  }, [s.audio])
  useEffect(() => {
    if (!s.audio) return
    const mix = () => player?.mix(s, cycle)
    mix()
    const id = window.setInterval(mix, 520)
    const unsubscribe = onVisibility(mix)
    return () => {
      clearInterval(id)
      unsubscribe()
    }
  }, [s, cycle])
  useEffect(() => {
    if (!data) return
    if (wasActive.current && !data.active && !data.session.mode && read(data.session, Date.now()).complete)
      playChime()
    wasActive.current = data.active
  }, [data])
}
