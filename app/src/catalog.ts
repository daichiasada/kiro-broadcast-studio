export type Layer = 'Platform' | 'Audience' | 'Business' | 'Integration' | 'Infrastructure & Ops'
export type KiroState = 'idle' | 'move' | 'work' | 'alert' | 'happy'
export type RoomId = 'cloud' | 'agency' | 'production' | 'home1' | 'home2' | 'home3' | 'programming' | 'gateway' | 'infra'
export type BuildingId = 'sky' | 'agency' | 'production' | 'station' | 'home'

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
  { id: 'production', name: 'PRODUCTION COMPANY' },
  { id: 'home', name: "VIEWERS' HOMES (Audience layer)" },
  { id: 'station', name: 'KIRO BROADCAST STATION' },
]

export const ROOMS: Room[] = [
  { id: 'cloud', name: 'The Cloud', layer: 'Platform', building: 'sky', color: '#e0f2fe' },
  { id: 'agency', name: 'Creative Studio', layer: 'Business', building: 'agency', color: '#fff0e0' },
  { id: 'production', name: 'Production Studio', layer: 'Business', building: 'production', color: '#fde8f1' },
  { id: 'home1', name: 'Home 1', layer: 'Audience', building: 'home', color: '#fff4d6' },
  { id: 'home2', name: 'Home 2', layer: 'Audience', building: 'home', color: '#fff0cc' },
  { id: 'home3', name: 'Home 3', layer: 'Audience', building: 'home', color: '#fff4d6' },
  { id: 'programming', name: 'Programming & Operations', layer: 'Business', building: 'station', color: '#fde7f3' },
  { id: 'gateway', name: 'Integration Gateway', layer: 'Integration', building: 'station', color: '#e3f2fd' },
  { id: 'infra', name: 'Master & Infrastructure', layer: 'Infrastructure & Ops', building: 'station', color: '#e8f5e9' },
]

export const KIROS: KiroDef[] = [
  {
    slug: 'producer', name: 'Programming Kiro', role: 'Decides which program airs, and when', layer: 'Business',
    homeRoom: 'programming', homeX: 340, color: '#b08cff',
    blurb: 'Runs programming. Decides which program and which commercial airs and when, and reports each airing back to the ad agency and the production company. Works at the business layer.',
  },
  {
    slug: 'gateway', name: 'Gateway Kiro', role: 'Receives files, sends the signal', layer: 'Integration',
    homeRoom: 'gateway', homeX: 620, color: '#6ec6ff',
    blurb: 'Receives files from outside, such as commercials from the ad agency and programs from the production company, passes alerts from outside, such as AWS Health, to Master Control, and sends the broadcast signal out to the homes. Works at the integration layer, where systems talk to each other.',
  },
  {
    slug: 'ops', name: 'Ops Kiro', role: 'Monitoring and scaling', layer: 'Infrastructure & Ops',
    homeRoom: 'infra', homeX: 300, color: '#7fd99b',
    blurb: 'Watches dashboards, scales capacity and handles alerts when something goes wrong. Works at the infrastructure and operations layer.',
  },
  {
    slug: 'master_control', name: 'Master Control Kiro', role: 'Plays the broadcast, orders emergency news', layer: 'Infrastructure & Ops',
    homeRoom: 'infra', homeX: 620, color: '#ffb86b',
    blurb: 'Presses play at the scheduled time and keeps the on-air feed running. When an emergency alert arrives, such as one from AWS Health, this Kiro gives the order to cut to the news flash and later hands the channel back. Works at the infrastructure and operations layer.',
  },
  {
    slug: 'engineer', name: 'Engineer Kiro', role: 'Builds this whole world', layer: 'Platform',
    homeRoom: 'cloud', homeX: 450, color: '#7dd3fc',
    blurb: 'Lives in the cloud, outside every building. Builds and deploys the whole world: the buildings, the database and the sign-in. This is where AWS Amplify comes in.',
  },
  {
    slug: 'cm_creator', name: 'CM Creator Kiro', role: 'Makes commercials', layer: 'Business',
    homeRoom: 'agency', homeX: 200, color: '#ffc46b',
    blurb: 'Works at an ad agency, outside the station. Creates 15 to 30 second commercials that announce the latest AWS and Kiro updates, and sends them to the station.',
  },
  {
    slug: 'program_creator', name: 'Program Creator Kiro', role: 'Researches, plans and makes TV shows', layer: 'Business',
    homeRoom: 'production', homeX: 672, color: '#ff9ec7',
    blurb: 'Works at a production company, outside the station. Researches official AWS and Kiro content, plans the shows, makes them and delivers them to the station. The station only decides when and which one airs.',
  },
  {
    slug: 'viewer1', name: 'Viewer Kiro', role: 'Watches TV', layer: 'Audience',
    homeRoom: 'home1', homeX: 119, color: '#8fc9ff',
    blurb: 'Watches in their own home, far from the station, the ad agency and the production company. Cannot see the systems behind the screen, only whether the picture is smooth.',
  },
  {
    slug: 'viewer2', name: 'Viewer Kiro', role: 'Watches TV', layer: 'Audience',
    homeRoom: 'home2', homeX: 405, color: '#8ee6b4',
    blurb: 'Watches in their own home. A frozen picture or a missing show is how every IT problem looks from here.',
  },
  {
    slug: 'viewer3', name: 'Viewer Kiro', role: 'Watches TV', layer: 'Audience',
    homeRoom: 'home3', homeX: 691, color: '#c4b0ff',
    blurb: 'Watches in their own home. Notices the commercials and the quality of the stream.',
  },
]

export const kiroBySlug = (slug: string) => KIROS.find((k) => k.slug === slug)
export const roomById = (id: RoomId) => ROOMS.find((r) => r.id === id)!
