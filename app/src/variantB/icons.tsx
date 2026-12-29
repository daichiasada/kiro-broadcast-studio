import type { ReactNode } from 'react'
import type { IconId } from './indicators'

/** Small icons drawn for this project (24 x 24 grid, filled shapes). No third-party or AWS art. */
const SHAPES: Record<IconId | 'bolt' | 'siren' | 'film' | 'reset', ReactNode> = {
  kiro: <path d="M12 3c-4 0-6.5 3-6.5 7v9l2.2-1.6L10 19l2-1.6L14 19l2.3-2.6 2.2 1.6v-9c0-4-2.5-7-6.5-7zm-2.4 6.5a1.2 1.4 0 110 2.8 1.2 1.4 0 010-2.8zm4.8 0a1.2 1.4 0 110 2.8 1.2 1.4 0 010-2.8z" />,
  onair: <path d="M4 8h16a1 1 0 011 1v9a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1zm1.5 2v6.5h9V10zm11.5 1.2a1 1 0 100 2 1 1 0 000-2zM8 3.5l4 3.5 4-3.5-.9-1L12 5 8.9 2.5z" />,
  program: <path d="M4 5h16a1 1 0 011 1v12a1 1 0 01-1 1H4a1 1 0 01-1-1V6a1 1 0 011-1zm1 2v2h2V7zm0 4v2h2v-2zm0 4v2h2v-2zm12-8v2h2V7zm0 4v2h2v-2zm0 4v2h2v-2zM9 7v10h6V7z" />,
  cm: <path d="M4 9h3l8-4v14l-8-4H4a1 1 0 01-1-1v-4a1 1 0 011-1zm3 6.5l1.2 4.5H11l-1-3.6zM17.5 9a4 4 0 010 6v-1.6a2.4 2.4 0 000-2.8z" />,
  city: <path d="M3 20V10h5V5h8v7h5v8h-2.5v-5h-2v5H13v-4h-2v4H8.5v-5h-2v5zm7-13v2h1.5V7zm3 0v2h1.5V7zm-3 4v2h1.5v-2zm3 0v2h1.5v-2z" />,
  clock: <path d="M12 3a9 9 0 100 18 9 9 0 000-18zm0 2a7 7 0 110 14 7 7 0 010-14zm-1 2v5.4l3.6 2.1 1-1.7-2.6-1.5V7z" />,
  bolt: <path d="M13.5 2L5 13.5h5.5L9 22l9-12h-5.8z" />,
  siren: <path d="M12 3l1 2.5h-2zM5 6.5l1.7 1.7-1.4 1.4-1.7-1.7zm14 0l1.4 1.4-1.7 1.7-1.4-1.4zM7 20v-6a5 5 0 0110 0v6zm-3 0h16v2H4z" />,
  film: <path d="M3 11h18v9a1 1 0 01-1 1H4a1 1 0 01-1-1zm.4-3.200L17.600 3.500l.8 2.700L4.200 10.500z" />,
  reset: <path d="M12 4a8 8 0 107.700 10h-2.100A6 6 0 1112 6c1.700 0 3.100.700 4.200 1.800L14 10h6V4l-2.300 2.300A8 8 0 0012 4z" />,
}

export type ToolIconId = keyof typeof SHAPES

export function Icon({ id, size = 24 }: { id: ToolIconId; size?: number }) {
  return (
    <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      {SHAPES[id]}
    </svg>
  )
}
