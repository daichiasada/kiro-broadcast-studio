export type Layer = 'Business' | 'Integration' | 'Infrastructure & Ops'
export type KiroState = 'idle' | 'move' | 'work' | 'alert'
export type RoomId = 'programming' | 'gateway' | 'infra'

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
  { id: 'programming', name: 'Programming & Operations', layer: 'Business', floor: 0, color: '#fde7f3' },
  { id: 'gateway', name: 'Integration Gateway', layer: 'Integration', floor: 1, color: '#e3f2fd' },
  { id: 'infra', name: 'Master & Infrastructure', layer: 'Infrastructure & Ops', floor: 2, color: '#e8f5e9' },
]

export const KIROS: KiroDef[] = [
  {
    slug: 'producer', name: 'Producer Kiro', role: 'Programming producer', layer: 'Business',
    homeRoom: 'programming', homeX: 300, color: '#b08cff',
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
