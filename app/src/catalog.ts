export type Layer = 'Audience' | 'Business' | 'Integration' | 'Infrastructure & Ops'
export type KiroState = 'idle' | 'move' | 'work' | 'alert' | 'happy'
export type RoomId = 'agency' | 'home1' | 'home2' | 'home3' | 'programming' | 'gateway' | 'infra'
export type BuildingId = 'agency' | 'station' | 'home'

export interface Room {
  id: RoomId
  name: string
  layer: Layer
  building: BuildingId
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

export const BUILDINGS: { id: BuildingId; name: string }[] = [
  { id: 'agency', name: 'AD AGENCY' },
  { id: 'home', name: "VIEWERS' HOMES (Audience layer)" },
  { id: 'station', name: 'KIRO BROADCAST STATION' },
]

export const ROOMS: Room[] = [
  { id: 'agency', name: 'Creative Studio', layer: 'Business', building: 'agency', color: '#fff0e0' },
  { id: 'home1', name: 'Home 1', layer: 'Audience', building: 'home', color: '#fff4d6' },
  { id: 'home2', name: 'Home 2', layer: 'Audience', building: 'home', color: '#fff0cc' },
  { id: 'home3', name: 'Home 3', layer: 'Audience', building: 'home', color: '#fff4d6' },
  { id: 'programming', name: 'Programming & Operations', layer: 'Business', building: 'station', color: '#fde7f3' },
  { id: 'gateway', name: 'Integration Gateway', layer: 'Integration', building: 'station', color: '#e3f2fd' },
  { id: 'infra', name: 'Master & Infrastructure', layer: 'Infrastructure & Ops', building: 'station', color: '#e8f5e9' },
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
  {
    slug: 'cm_creator', name: 'CM Creator Kiro', role: 'Makes commercials', layer: 'Business',
    homeRoom: 'agency', homeX: 155, color: '#ffc46b',
    blurb: 'Works at an ad agency, outside the station. Creates 15 to 30 second commercials that announce the latest AWS and Kiro updates, and sends them to the station.',
  },
  {
    slug: 'program_creator', name: 'Program Creator Kiro', role: 'Makes TV shows', layer: 'Business',
    homeRoom: 'programming', homeX: 620, color: '#ff9ec7',
    blurb: 'Produces the TV programs inside the station. Relies on a stable broadcast chain to get the show to viewers.',
  },
  {
    slug: 'viewer1', name: 'Viewer Kiro', role: 'Watches TV', layer: 'Audience',
    homeRoom: 'home1', homeX: 414, color: '#8fc9ff',
    blurb: 'Watches in their own home, far from the station and the ad agency. Cannot see the systems behind the screen, only whether the picture is smooth.',
  },
  {
    slug: 'viewer2', name: 'Viewer Kiro', role: 'Watches TV', layer: 'Audience',
    homeRoom: 'home2', homeX: 601, color: '#8ee6b4',
    blurb: 'Watches in their own home. A frozen picture or a missing show is how every IT problem looks from here.',
  },
  {
    slug: 'viewer3', name: 'Viewer Kiro', role: 'Watches TV', layer: 'Audience',
    homeRoom: 'home3', homeX: 788, color: '#c4b0ff',
    blurb: 'Watches in their own home. Notices the commercials and the quality of the stream.',
  },
]

export const kiroBySlug = (slug: string) => KIROS.find((k) => k.slug === slug)
export const roomById = (id: RoomId) => ROOMS.find((r) => r.id === id)!
