import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import { KIRO_TRADEMARK_NOTICE, KiroLogo } from './brand/KiroLogo'

/** Placeholder ghost (same shape as the app's KiroCharacter, no logo). Replace with the shared component later. */
const Ghost = ({ color }: { color: string }) => (
  <svg viewBox="-40 -100 80 110" width={360} height={495}>
    <path d="M-32 0 V-48 C-32 -78 -16 -90 0 -90 C16 -90 32 -78 32 -48 V0 L21 -10 L10 0 L0 -10 L-10 0 L-21 -10 Z" fill={color} stroke="#00000040" strokeWidth={2} />
    <circle cx={-12} cy={-52} r={6} fill="#fff" />
    <circle cx={12} cy={-52} r={6} fill="#fff" />
    <circle cx={-12} cy={-52} r={3} fill="#222" />
    <circle cx={12} cy={-52} r={3} fill="#222" />
    <path d="M-7 -38 Q0 -31 7 -38" stroke="#222" strokeWidth={2.5} fill="none" strokeLinecap="round" />
  </svg>
)

export const Hello = () => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const enter = spring({ frame, fps, config: { damping: 12 } })
  const bob = Math.sin(frame / 6) * 12
  const title = interpolate(frame, [20, 40], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return (
    <AbsoluteFill style={{ background: '#f5f3ff', alignItems: 'center', justifyContent: 'center', fontFamily: 'sans-serif' }}>
      <div style={{ transform: `translateY(${(1 - enter) * 400 + bob}px)` }}>
        <Ghost color="#b08cff" />
      </div>
      <div style={{ opacity: title, fontSize: 72, fontWeight: 800, color: '#4c1d95', marginTop: 24 }}>Kiro Broadcast Studio</div>
      {/* Brand smoke test: "Built with Kiro" badge and the trademark notice. */}
      <div style={{ opacity: title, position: 'absolute', bottom: 40, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', fontSize: 32, color: '#374151' }}>
          Built with
          <KiroLogo size={64} />
          <b>Kiro</b>
        </div>
        <div style={{ fontSize: 18, color: '#6b7280' }}>{KIRO_TRADEMARK_NOTICE}</div>
      </div>
    </AbsoluteFill>
  )
}
