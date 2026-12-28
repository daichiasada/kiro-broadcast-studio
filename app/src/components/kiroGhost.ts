/**
 * The Kiro ghost, traced (potrace) from the official Kiro icon (github.com/kirodotdev/Kiro assets/kiro-icon.png,
 * commit efac9e3a). The owner approved customised Kiro characters on 2026-12-28: see .kiro/steering/brand.md.
 * Units: feet centre at (0, 0), 90 units tall, 73.03 units wide. The ghost faces right (+x).
 * Do not edit the path by hand: re-trace from the icon if it ever needs to change.
 */
export const GHOST_BODY = 'M 1.08 -89.92 C -12.28 -88.83 -22.61 -80.29 -26.28 -67.29 C -27.83 -61.81 -28.08 -60.43 -28.79 -53.43 C -29.61 -45.43 -30.16 -42.11 -31.27 -38.66 C -31.98 -36.46 -32.52 -35.27 -34.33 -31.86 C -35.91 -28.88 -36.22 -28.01 -36.32 -26.18 C -36.51 -22.88 -34.89 -20.49 -32.01 -19.80 C -29.77 -19.27 -26.02 -19.83 -23.08 -21.14 C -22.73 -21.29 -22.43 -21.42 -22.42 -21.41 C -22.41 -21.40 -22.54 -21.09 -22.69 -20.71 C -26.01 -12.95 -25.19 -6.60 -20.48 -3.57 C -14.94 0.00 -5.80 -1.63 1.72 -7.51 C 2.04 -7.76 2.31 -7.96 2.32 -7.94 C 2.33 -7.93 2.45 -7.62 2.58 -7.27 C 4.35 -2.52 7.93 -0.70 12.89 -2.02 C 18.21 -3.43 24.55 -8.78 27.92 -14.68 C 31.68 -21.25 34.47 -29.65 35.61 -37.76 C 36.34 -42.97 36.51 -49.09 36.08 -54.34 C 35.36 -62.93 33.57 -69.33 30.43 -74.58 C 25.21 -83.28 16.59 -88.76 6.46 -89.83 C 5.29 -89.95 2.16 -90.00 1.08 -89.92 Z M -0.14 -57.91 C -0.15 -57.62 -0.16 -57.86 -0.16 -58.45 C -0.16 -59.04 -0.15 -59.28 -0.14 -58.99 C -0.13 -58.69 -0.13 -58.21 -0.14 -57.91 Z M 14.85 -58.08 C 14.83 -57.87 14.83 -58.04 14.83 -58.45 C 14.83 -58.86 14.83 -59.03 14.85 -58.83 C 14.86 -58.62 14.86 -58.28 14.85 -58.08 Z'

/**
 * The outer contour only (the first sub-path of GHOST_BODY). The trace also holds two zero-size sub-paths at the
 * eyes; filled they are invisible, but stroked they leave dots, so outlines use this one.
 */
export const GHOST_OUTLINE = GHOST_BODY.slice(0, GHOST_BODY.indexOf('M', 1)).trim()

/** The two eyes of the icon (ellipses), left to right. */
export const GHOST_EYES = [{"cx": 4.37, "cy": -58.36, "rx": 4.46, "ry": 7.02}, {"cx": 19.17, "cy": -58.38, "rx": 4.33, "ry": 7.01}] as const

export const GHOST_SIZE = { width: 73.03, height: 90 } as const

/** Points for placing accessories (hats, headsets, props), in the same units. */
export const GHOST_ANCHORS = {"headTop": [2.8, -90.0], "eyeLevelLeft": [-28.4, -58.4], "eyeLevelRight": [35.7, -58.4], "eyesCenter": [11.8, -58.4], "bottom": [0, 0]} as const
