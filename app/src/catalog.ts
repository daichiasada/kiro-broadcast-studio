import type { Persona } from './persona'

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
  persona: Persona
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
    persona: {
      props: ['clipboard', 'glasses'], accent: '#7c3aed', habit: 'check-clipboard',
      smallTalk: [
        'Let me check which program is on next.',
        'Every program has its own time on the schedule.',
        'One program, then a short break for ads.',
      ],
    },
  },
  {
    slug: 'gateway', name: 'Gateway Kiro', role: 'Receives files, sends the signal', layer: 'Integration',
    homeRoom: 'gateway', homeX: 620, color: '#6ec6ff',
    blurb: 'Receives files from outside, such as commercials from the ad agency and programs from the production company, passes alerts from outside, such as AWS Health, to Master Control, and sends the broadcast signal out to the homes. Works at the integration layer, where systems talk to each other.',
    persona: {
      props: ['antenna', 'parcel'], accent: '#0891b2', habit: 'tune-antenna',
      smallTalk: [
        'A new parcel just came to the door.',
        'The signal is strong from here.',
        'I get each message and send it to the right room.',
      ],
    },
  },
  {
    slug: 'ops', name: 'Ops Kiro', role: 'Monitoring and scaling', layer: 'Infrastructure & Ops',
    homeRoom: 'infra', homeX: 300, color: '#7fd99b',
    blurb: 'Watches dashboards, scales capacity and handles alerts when something goes wrong. Works at the infrastructure and operations layer.',
    persona: {
      props: ['magnifier'], accent: '#15803d', habit: 'look-around',
      smallTalk: [
        'All my screens show no trouble.',
        'My charts look normal. That is good news.',
        'Let me look one more time.',
      ],
    },
  },
  {
    slug: 'master_control', name: 'Master Control Kiro', role: 'Plays the broadcast, orders emergency news', layer: 'Infrastructure & Ops',
    homeRoom: 'infra', homeX: 620, color: '#ffb86b',
    blurb: 'Presses play at the scheduled time and keeps the on-air feed running. When an emergency alert arrives, such as one from AWS Health, this Kiro gives the order to cut to the news flash and later hands the channel back. Works at the infrastructure and operations layer.',
    persona: {
      props: ['headset'], accent: '#ea580c', habit: 'adjust-headset',
      smallTalk: [
        'The broadcast keeps playing. Nothing has stopped.',
        'We are on air, and everything is fine.',
        'I am ready to start the next program.',
      ],
    },
  },
  {
    slug: 'engineer', name: 'Engineer Kiro', role: 'Builds this whole world', layer: 'Platform',
    homeRoom: 'cloud', homeX: 450, color: '#7dd3fc',
    blurb: 'Lives in the cloud, outside every building. Builds this world with Kiro and the AWS services shown on the tiles below: click one to see what it does here.',
    persona: {
      props: ['helmet', 'wrench'], accent: '#2563eb', habit: 'turn-wrench',
      smallTalk: [
        'I will make one more small fix, then I am done.',
        'I add new things to this town every day.',
        'My tools are here. What do we build next?',
      ],
    },
  },
  {
    slug: 'cm_creator', name: 'CM Creator Kiro', role: 'Makes commercials', layer: 'Business',
    homeRoom: 'agency', homeX: 200, color: '#ffc46b',
    blurb: 'Works at an ad agency, outside the station. Creates 15 to 30 second commercials that announce the latest AWS and Kiro updates, and sends them to the station.',
    persona: {
      props: ['beret', 'brush'], accent: '#e11d48', habit: 'brush-stroke',
      smallTalk: [
        'A few good words can tell a whole story.',
        'A CM is a short ad. I choose each word with care.',
        'I am making this sentence clear and simple.',
      ],
    },
  },
  {
    slug: 'program_creator', name: 'Program Creator Kiro', role: 'Researches, plans and makes TV shows', layer: 'Business',
    homeRoom: 'production', homeX: 672, color: '#ff9ec7',
    blurb: 'Works at a production company, outside the station. Researches official AWS and Kiro content, plans the shows, makes them and delivers them to the station. The station only decides when and which one airs.',
    persona: {
      props: ['cap', 'clapper'], accent: '#c026d3', habit: 'clap',
      smallTalk: [
        'Please be quiet. We are recording now.',
        'First I plan, then I make the program.',
        'That part was not right. Let us record it again.',
      ],
    },
  },
  {
    slug: 'viewer1', name: 'Viewer Kiro', role: 'Watches TV', layer: 'Audience',
    homeRoom: 'home1', homeX: 119, color: '#8fc9ff',
    blurb: 'Watches in their own home, far from the station, the ad agency and the production company. Cannot see the systems behind the screen, only whether the picture is smooth.',
    persona: {
      props: ['popcorn'], accent: '#dc2626', habit: 'munch',
      smallTalk: [
        'More popcorn before the next program.',
        'The TV picture is very clear tonight.',
        'Time to relax and watch.',
      ],
    },
  },
  {
    slug: 'viewer2', name: 'Viewer Kiro', role: 'Watches TV', layer: 'Audience',
    homeRoom: 'home2', homeX: 405, color: '#8ee6b4',
    blurb: 'Watches in their own home. A frozen picture or a missing show is how every IT problem looks from here.',
    persona: {
      props: ['remote'], accent: '#4f46e5', habit: 'click-remote',
      smallTalk: [
        'Where did I put the remote control?',
        'Let me turn the volume up a bit.',
        'I will keep watching this channel.',
      ],
    },
  },
  {
    slug: 'viewer3', name: 'Viewer Kiro', role: 'Watches TV', layer: 'Audience',
    homeRoom: 'home3', homeX: 691, color: '#c4b0ff',
    blurb: 'Watches in their own home. Notices the commercials and the quality of the stream.',
    persona: {
      props: ['cushion'], accent: '#d97706', habit: 'hug-cushion',
      smallTalk: [
        'This soft cushion feels perfect.',
        'A warm, quiet evening with a good program.',
        'I like this part. I want to see more.',
      ],
    },
  },
]

export const kiroBySlug = (slug: string) => KIROS.find((k) => k.slug === slug)
export const roomById = (id: RoomId) => ROOMS.find((r) => r.id === id)!
