import { Img, staticFile } from 'remotion'

/**
 * The official Kiro icon, used only to refer to Kiro (the product), for example "Built with Kiro".
 * Rules (.kiro/steering/brand.md): unaltered, square, no recolour, no effects, no faces or props added,
 * not merged with our own name, at least 48 px, with clear space of a quarter of its size around it.
 * Get the file first: node scripts/fetch-brand.mjs
 */
export const KiroLogo = ({ size }: { size: number }) => {
  const s = Math.max(48, size)
  return (
    <div style={{ padding: s / 4, display: 'inline-flex' }}>
      <Img src={staticFile('brand/kiro-icon.png')} alt="Kiro logo" width={s} height={s} style={{ width: s, height: s, objectFit: 'contain' }} />
    </div>
  )
}

/** The trademark notice for any video that shows the Kiro logo (end card or description). */
export const KIRO_TRADEMARK_NOTICE =
  'Kiro and the Kiro logo are trademarks of Amazon.com, Inc. or its affiliates. Kiro Broadcast Studio is an independent project and is not endorsed by Amazon.'
