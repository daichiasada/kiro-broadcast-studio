import { AbsoluteFill, Audio, Img, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import { KIRO_TRADEMARK_NOTICE } from '../brand/KiroLogo'
import type { Caption, FolktaleCharacter, FolktaleProps, Scene } from './types'

/**
 * Folktale program part. Drawing only: timing, captions and cast come from the scene plan (generator/src/scenes.mjs).
 * Brand rules (.kiro/steering/brand.md): characters are the project's own SVG ghosts (white body, black eyes, accent props),
 * no Kiro logo is drawn here, and the trademark notice is shown on the last seconds of the part.
 * Captions: white on a dark bar (contrast above 4.5:1), at most two lines, English only (.kiro/steering/broadcast-captions.md).
 * Sound: the narration only. No alert tones or chimes.
 */
export const BACKGROUNDS = [
  ['#fdf6e3', '#f4d9a8'],
  ['#e8f4fa', '#b9dcee'],
  ['#eef7ea', '#c5e3b8'],
  ['#f6ecf8', '#dcc3e8'],
] as const

const svgUri = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`

const Cast = ({ character, side, delay }: { character: FolktaleCharacter; side: 'left' | 'right'; delay: number }) => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const enter = spring({ frame: frame - delay, fps, config: { damping: 14 } })
  const bob = Math.sin((frame + delay * 7) / 12) * 8
  return (
    <div style={{ position: 'absolute', bottom: 150, [side]: 180, transform: `translateY(${(1 - enter) * 500 + bob}px)`, textAlign: 'center' }}>
      <Img src={svgUri(character.svg)} width={312} height={405} />
      <div style={{ marginTop: 8, fontSize: 30, fontWeight: 700, color: '#3b3b3b' }}>{character.name}</div>
    </div>
  )
}

const CaptionBar = ({ captions }: { captions: Caption[] }) => {
  const frame = useCurrentFrame()
  const active = captions.find((c) => frame >= c.startFrame && frame < c.endFrame)
  if (!active) return null
  return (
    <div style={{ position: 'absolute', left: 160, right: 160, bottom: 36, display: 'flex', justifyContent: 'center' }}>
      <div style={{ background: 'rgba(0,0,0,0.78)', color: '#ffffff', fontSize: 44, lineHeight: 1.3, padding: '14px 28px', borderRadius: 14, textAlign: 'center', maxWidth: 1600 }}>
        {active.text}
      </div>
    </div>
  )
}

const SceneView = ({ scene, characters, burnCaptions }: { scene: Scene; characters: FolktaleCharacter[]; burnCaptions: boolean }) => {
  const [top, bottom] = BACKGROUNDS[scene.background % BACKGROUNDS.length]
  const cast = scene.cast.map((slug) => characters.find((c) => c.slug === slug)).filter((c): c is FolktaleCharacter => !!c)
  return (
    <AbsoluteFill style={{ background: `linear-gradient(${top}, ${bottom})`, fontFamily: 'sans-serif' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 190, background: 'rgba(0,0,0,0.08)' }} />
      {cast.map((c, i) => <Cast key={c.slug} character={c} side={i === 0 ? 'left' : 'right'} delay={i * 6} />)}
      {burnCaptions ? <CaptionBar captions={scene.captions} /> : null}
    </AbsoluteFill>
  )
}

export const Folktale = ({ title, partTitle, credits, plan, characters, audioSrc, burnCaptions }: FolktaleProps) => {
  const frame = useCurrentFrame()
  const { fps, durationInFrames } = useVideoConfig()
  const intro = interpolate(frame, [0, 15, fps * 5, fps * 6], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const outro = interpolate(frame, [durationInFrames - fps * 9, durationInFrames - fps * 8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return (
    <AbsoluteFill>
      {audioSrc ? <Audio src={audioSrc} /> : null}
      {plan.scenes.map((s) => (
        <Sequence key={s.index} from={s.startFrame} durationInFrames={s.durationFrames}>
          <SceneView scene={s} characters={characters} burnCaptions={burnCaptions} />
        </Sequence>
      ))}
      <div style={{ position: 'absolute', top: 40, left: 60, right: 60, opacity: intro, fontFamily: 'sans-serif' }}>
        <div style={{ fontSize: 64, fontWeight: 800, color: '#2d2a26' }}>{title} <span style={{ fontWeight: 600, fontSize: 44 }}>{partTitle}</span></div>
        <div style={{ fontSize: 26, color: '#4a463f', marginTop: 8 }}>{credits}</div>
      </div>
      <div style={{ position: 'absolute', top: 40, left: 60, right: 60, opacity: outro, fontFamily: 'sans-serif', fontSize: 24, color: '#4a463f' }}>
        {KIRO_TRADEMARK_NOTICE}
      </div>
    </AbsoluteFill>
  )
}
