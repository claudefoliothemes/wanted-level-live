import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'wanted-level-live'

const { theme, problems } = makeColors({
  label: 'Wanted Level Live',
  only: 'dark',
  roles: { accent: '#ff5fa2', danger: '#ff6b6b', success: '#5fe0c0', warning: '#ffc65c', pro: '#b48cff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0d0716',
        'surface-1': '#130b20',
        'surface-2': '#19102a',
        'surface-3': '#201535',
        'text-primary': '#fbf1f6',
        'text-secondary': '#dccbe0',
        'text-muted': '#a593b3',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#0c0618', opacity: 0.42 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.6, layers: [{ wave: 'pink', drone: true, gain: 0.18, filter: { type: 'lowpass', hz: 480 }, tremolo: { hz: 0.12, depth: 0.7 } }, { wave: 'triangle', notes: ['E3', 'G#3', 'B3', 'D#4', 'F#4'], scatter: 0.1, attack: 0.12, release: 2.8, gain: 0.05, filter: { type: 'lowpass', hz: 1100 } }, { wave: 'sine', notes: ['B5', 'D#6', 'F#6', 'G#6'], scatter: 0.04, attack: 0.004, release: 1.2, gain: 0.03 }] }, cues: { click: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['A4', 'B4', 'C#5', 'E5'], glide: 5, attack: 0.01, release: 0.4, gain: 0.16 }] }, send: { reverb: 0.4, layers: [{ wave: 'triangle', notes: ['B4', 'E5'], step: 0.07, attack: 0.004, release: 0.35, gain: 0.13 }] }, done: { reverb: 0.6, layers: [{ wave: 'triangle', notes: ['E4', 'G#4', 'B4', 'D#5'], step: 0.11, attack: 0.004, release: 1.4, gain: 0.12 }] }, ask: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['G#5', 'B5'], step: 0.18, attack: 0.004, release: 0.8, gain: 0.14 }] }, error: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['E3'], glide: -5, attack: 0.01, release: 0.5, gain: 0.26 }] } } }
// Set once a Claude Code from before theme sound has refused it.
let isSoundRefused = false

// The theme stands for the session; re-send it when a client attaches so one that joined late gets it.
async function applyLook($: EngineInterface): Promise<void> {
  let set: Awaited<ReturnType<EngineInterface['theme']['set']>> | undefined
  if (!isSoundRefused) {
    try {
      set = await $.theme.set({ ...LOOK, sound: SOUND } as ThemeSetArgs)
    } catch {
      isSoundRefused = true
    }
  }
  set ??= await $.theme.set(LOOK)

  $.ui.status(set.isDrawn ? undefined : set.reason)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }
    await applyLook($)

    return next(e)
  })

  on('session.attach', async ($, e, next) => {
    const result = await next(e)

    await applyLook($)

    return result
  })

  // Drawn once, as a plain image (cheaper than isInteractive's frame); the scene's own CSS moves it.
  // Never redraw it on a timer: each redraw blanks the backdrop and slows the app.
  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.props.plugin !== $.plugin.name || e.props.scene !== SCENE_NAME) {
      return next(e)
    }
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }

    const { Svg } = $.ui.resolve(e)
    const still = <Svg source={SCENE} alt="A pink and orange sunset over a bay with black palm trees, a neon MOTEL sign, a causeway, an art-deco hotel with OCEAN in neon, a coral convertible followed by a police car, a helicopter with a searchlight, and five stars at the top right, three of them lit" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
