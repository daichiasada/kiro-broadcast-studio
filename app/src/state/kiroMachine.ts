import { KIROS, type KiroState, type RoomId } from '../catalog'

export interface KiroRuntime {
  room: RoomId
  state: KiroState
}
export type StationState = Record<string, KiroRuntime>

export type Action =
  | { type: 'load'; kiros: StationState }
  | { type: 'set'; slug: string; patch: Partial<KiroRuntime> }
  /** Applies the patch only if the Kiro is still in state `from`. Lets two scenes share a Kiro without undoing each other. */
  | { type: 'setIf'; slug: string; from: KiroState; patch: Partial<KiroRuntime> }
  | { type: 'resetAll' }

export const initialStation = (): StationState =>
  Object.fromEntries(KIROS.map((k) => [k.slug, { room: k.homeRoom, state: 'idle' as KiroState }]))

export function stationReducer(s: StationState, a: Action): StationState {
  switch (a.type) {
    case 'load':
      // Keep defaults for any Kiro missing from the loaded data.
      return { ...initialStation(), ...a.kiros }
    case 'set':
      if (!s[a.slug]) return s
      return { ...s, [a.slug]: { ...s[a.slug], ...a.patch } }
    case 'setIf':
      if (!s[a.slug] || s[a.slug].state !== a.from) return s
      return { ...s, [a.slug]: { ...s[a.slug], ...a.patch } }
    case 'resetAll':
      return initialStation()
  }
}

export const VALID_STATES: KiroState[] = ['idle', 'move', 'work', 'alert', 'happy']
export const isKiroState = (v: unknown): v is KiroState => VALID_STATES.includes(v as KiroState)
