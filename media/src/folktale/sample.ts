import type { FolktaleProps } from './types'

/** Default props for the studio preview and a quick render. The real ones come from the generator. */
const ghost = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -120 100 130" width="400" height="520"><path d="M-32 0 V-48 C-32 -78 -16 -90 0 -90 C16 -90 32 -78 32 -48 V0 Z" fill="#ffffff"/><ellipse cx="-8" cy="-55" rx="4" ry="7" fill="#000000"/><ellipse cx="8" cy="-55" rx="4" ry="7" fill="#000000"/></svg>'

export const sampleProps: FolktaleProps = {
  title: 'Sample Tale',
  partTitle: 'Part 1',
  credits: 'Sample only: not a real work.',
  burnCaptions: true,
  characters: [
    { slug: 'gon', name: 'Gon the Fox', svg: ghost },
    { slug: 'hyoju', name: 'Hyoju', svg: ghost },
  ],
  plan: {
    fps: 30,
    totalFrames: 300,
    scenes: [
      { index: 0, startFrame: 0, durationFrames: 150, background: 0, cast: ['gon'], captions: [{ startFrame: 10, endFrame: 140, text: 'Once upon a time, a little fox lived in the forest.' }] },
      { index: 1, startFrame: 150, durationFrames: 150, background: 1, cast: ['gon', 'hyoju'], captions: [{ startFrame: 10, endFrame: 140, text: 'One autumn day, he met a farmer by the river.' }] },
    ],
  },
}
