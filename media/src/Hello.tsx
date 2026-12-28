import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'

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
    </AbsoluteFill>
  )
}
