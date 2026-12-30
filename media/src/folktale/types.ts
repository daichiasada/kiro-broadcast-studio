/** Props of the Folktale composition. The scene plan comes from generator/src/scenes.mjs (planScenes) and is only drawn here. */
export type Caption = { startFrame: number; endFrame: number; text: string }

export type Scene = {
  index: number
  startFrame: number
  durationFrames: number
  background: number
  cast: string[]
  captions: Caption[]
}

export type ScenePlan = { fps: number; totalFrames: number; scenes: Scene[] }

/** A Kiro-style character: plain SVG text from generator/src/characters.mjs (white ghost body, black eyes, accent props). */
export type FolktaleCharacter = { slug: string; name: string; svg: string }

export type FolktaleProps = {
  /** English program title, for example "Gon the Fox". */
  title: string
  /** For example "Part 1". */
  partTitle: string
  /** Original work, author and Aozora Bunko credit. Shown at the start of the part. */
  credits: string
  plan: ScenePlan
  characters: FolktaleCharacter[]
  /** URL of the narration (mp3). Omit for a silent preview. */
  audioSrc?: string
  /** Draw captions into the picture. The .vtt file is the toggleable caption track and stays the main one. */
  burnCaptions: boolean
}
