// Persona data for the Kiros (R15). Pure data and helpers: no React, no hooks, so media/ can import it later.

export const PROP_IDS = [
  'clipboard', 'glasses', 'antenna', 'parcel', 'magnifier', 'headset', 'helmet', 'wrench',
  'beret', 'brush', 'cap', 'clapper', 'popcorn', 'remote', 'cushion',
] as const
export type PropId = (typeof PROP_IDS)[number]

export const HABIT_IDS = [
  'check-clipboard', 'tune-antenna', 'look-around', 'adjust-headset', 'turn-wrench',
  'brush-stroke', 'clap', 'munch', 'click-remote', 'hug-cushion',
] as const
export type HabitId = (typeof HABIT_IDS)[number]

export interface Persona {
  props: PropId[] // one or two
  accent: string // #rrggbb, used on props only
  habit: HabitId
  smallTalk: string[] // fixed English lines, 12 words or fewer
}

// Short phrases for the info panel line ("Wears a headset.").
export const PROP_PHRASE: Record<PropId, string> = {
  clipboard: 'holds a clipboard',
  glasses: 'wears glasses',
  antenna: 'carries an antenna',
  parcel: 'carries a parcel',
  magnifier: 'holds a magnifier',
  headset: 'wears a headset',
  helmet: 'wears a safety helmet',
  wrench: 'carries a wrench',
  beret: 'wears a beret',
  brush: 'holds a paint brush',
  cap: "wears a director's cap",
  clapper: 'holds a film clapper',
  popcorn: 'holds a bucket of popcorn',
  remote: 'holds a remote control',
  cushion: 'hugs a cushion',
}

export const HABIT_PHRASE: Record<HabitId, string> = {
  'check-clipboard': 'looks down at the clipboard',
  'tune-antenna': 'tunes the antenna',
  'look-around': 'looks left and right',
  'adjust-headset': 'adjusts the headset',
  'turn-wrench': 'turns the wrench',
  'brush-stroke': 'paints one stroke in the air',
  clap: 'claps the clapper',
  munch: 'eats some popcorn',
  'click-remote': 'points the remote at the TV',
  'hug-cushion': 'squeezes the cushion',
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** "Wears a headset. Now and then: adjusts the headset." */
export function personaLine(k: { persona: Persona }): string {
  const props = k.persona.props.map((p) => PROP_PHRASE[p]).join(' and ')
  return `${capitalize(props)}. Now and then: ${HABIT_PHRASE[k.persona.habit]}.`
}
