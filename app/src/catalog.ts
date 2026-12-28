export type Layer = 'Audience' | 'Business' | 'Integration' | 'Infrastructure & Ops'
export type KiroState = 'idle' | 'move' | 'work' | 'alert'
export type RoomId = 'living' | 'programming' | 'gateway' | 'infra'

export interface Room {
  id: RoomId
  name: string
  layer: Layer
  floor: number // 0 = top
  color: string
}

export interface KiroDef {
  slug: string
  name: string
  role: string
  layer: Layer
  homeRoom: RoomId
  homeX: number // x position inside the room (SVG units)
  color: string
  blurb: string
}

export const ROOMS: Room[] = [
  { id: 'living', name: "Viewers' Living Room", layer: 'Audience', floor: 0, color: '#fff4d6' },
  { id: 'programming', name: 'Programming & Operations', layer: 'Business', floor: 1, color: '#fde7f3' },
  { id: 'gateway', name: 'Integration Gateway', layer: 'Integration', floor: 2, color: '#e3f2fd' },
  { id: 'infra', name: 'Master & Infrastructure', layer: 'Infrastructure & Ops', floor: 3, color: '#e8f5e9' },
]

export const KIROS: KiroDef[] = [
  {
    slug: 'producer', name: 'Producer Kiro', role: 'Programming producer', layer: 'Business',
    homeRoom: 'programming', homeX: 340, color: '#b08cff',
    blurb: 'Plans the broadcast schedule and books CM slots. Works at the business layer: what goes on air, and when.',
  },
  {
    slug: 'gateway', name: 'Gateway Kiro', role: 'Feed and API router', layer: 'Integration',
    homeRoom: 'gateway', homeX: 620, color: '#6ec6ff',
    blurb: 'Routes feeds and API traffic between systems. Works at the integration layer, where services talk to each other.',
  },
  {
    slug: 'ops', name: 'Ops Kiro', role: 'Monitoring and scaling', layer: 'Infrastructure & Ops',
    homeRoom: 'infra', homeX: 300, color: '#7fd99b',
    blurb: 'Watches dashboards, scales capacity and handles alerts. Works at the infrastructure and operations layer.',
  },
  {
    slug: 'engineer', name: 'Engineer Kiro', role: 'Release engineer', layer: 'Infrastructure & Ops',
    homeRoom: 'infra', homeX: 600, color: '#ffb86b',
    blurb: 'Deploys releases and rolls them back when needed. Works at the infrastructure and operations layer.',
  },
]

export const kiroBySlug = (slug: string) => KIROS.find((k) => k.slug === slug)
export const roomById = (id: RoomId) => ROOMS.find((r) => r.id === id)!

export type PersonState = 'idle' | 'work' | 'happy' | 'upset'

export interface PersonDef {
  slug: string
  name: string
  role: string
  room: RoomId
  x: number
  color: string
  blurb: string
}

/** Humans around the station. They are not Kiros: they feel the effect of what the Kiros do. */
export const PEOPLE: PersonDef[] = [
  {
    slug: 'cm_creator', name: 'CM Creator', role: 'Makes commercials', room: 'programming', x: 560, color: '#f59e0b',
    blurb: 'Creates the commercials that fill the CM slots. Needs the schedule to be right, or the ad never airs.',
  },
  {
    slug: 'program_creator', name: 'Program Creator', role: 'Makes TV shows', room: 'programming', x: 780, color: '#ec4899',
    blurb: 'Produces the TV programs. Relies on a stable broadcast chain to get the show to viewers.',
  },
  {
    slug: 'viewer1', name: 'Viewer', role: 'Watches TV', room: 'living', x: 250, color: '#60a5fa',
    blurb: 'Watches at home. Cannot see the systems behind the screen, only whether the picture is smooth.',
  },
  {
    slug: 'viewer2', name: 'Viewer', role: 'Watches TV', room: 'living', x: 380, color: '#34d399',
    blurb: 'Watches at home. A frozen picture or a missing show is how every IT problem looks from here.',
  },
  {
    slug: 'viewer3', name: 'Viewer', role: 'Watches TV', room: 'living', x: 510, color: '#a78bfa',
    blurb: 'Watches at home. Notices the commercials and the quality of the stream.',
  },
]

export const personBySlug = (slug: string) => PEOPLE.find((p) => p.slug === slug)
