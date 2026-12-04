// RBC 26 streaming-centre watermark layout.
// Every number here was read straight from the designer's PSDs
// ("RBC-26-Watermark for Streaming Centres Landscape/Portrait.psd"):
// text anchors are Photoshop point-text positions (centre-justified, baseline y),
// font sizes are 36.72pt × the layer's transform scale, and the artwork PNGs in
// /public/rbc are the PSD groups with the editable text removed.
//   *-back.png  — layers that sit underneath the centre-name label (the red day box)
//   *-front.png — everything that sits on top of it (bar, Tremble art, logo, session text)

export type RbcOrientation = 'landscape' | 'portrait';
export type RbcSession = 'morning' | 'evening';
export type RbcDay = 1 | 2 | 3;

export interface RbcTextSpec {
  x: number;
  y: number;
  size: number;
  maxWidth: number;
}

export interface RbcSessionLayout {
  day: RbcTextSpec;
  city: RbcTextSpec;
  address: RbcTextSpec;
  pillTop: number;
  pillBottom: number;
}

export interface RbcOrientationLayout {
  width: number;
  height: number;
  pillPadding: number;
  sessions: Record<RbcSession, RbcSessionLayout>;
}

const PSD_FONT_SIZE = 36.72;

const LANDSCAPE_CITY: RbcTextSpec = { x: 1206.35, y: 938.13, size: PSD_FONT_SIZE * 0.5217, maxWidth: 360 };
const LANDSCAPE_ADDRESS: RbcTextSpec = { x: 1206.35, y: 985.13, size: PSD_FONT_SIZE * 0.5217, maxWidth: 360 };
const PORTRAIT_CITY: RbcTextSpec = { x: 1844.72, y: 2717.21, size: PSD_FONT_SIZE * 0.88658, maxWidth: 600 };
const PORTRAIT_ADDRESS: RbcTextSpec = { x: 1835.1, y: 2808.95, size: PSD_FONT_SIZE, maxWidth: 600 };
const PORTRAIT_DAY: RbcTextSpec = { x: 555.72, y: 2713.05, size: PSD_FONT_SIZE * 1.5624, maxWidth: 160 };

export const RBC_LAYOUTS: Record<RbcOrientation, RbcOrientationLayout> = {
  landscape: {
    width: 1620,
    height: 1080,
    pillPadding: 11,
    sessions: {
      morning: {
        day: { x: 424.62, y: 934.83, size: PSD_FONT_SIZE * 0.80162, maxWidth: 85 },
        city: LANDSCAPE_CITY,
        address: LANDSCAPE_ADDRESS,
        pillTop: 918,
        pillBottom: 958,
      },
      evening: {
        day: { x: 423.62, y: 937.83, size: PSD_FONT_SIZE * 0.80162, maxWidth: 85 },
        city: LANDSCAPE_CITY,
        address: LANDSCAPE_ADDRESS,
        pillTop: 918,
        pillBottom: 958,
      },
    },
  },
  portrait: {
    width: 2400,
    height: 3000,
    pillPadding: 22,
    sessions: {
      morning: { day: PORTRAIT_DAY, city: PORTRAIT_CITY, address: PORTRAIT_ADDRESS, pillTop: 2683, pillBottom: 2751 },
      evening: { day: PORTRAIT_DAY, city: PORTRAIT_CITY, address: PORTRAIT_ADDRESS, pillTop: 2683, pillBottom: 2751 },
    },
  },
} as const;

export const RBC_COLORS = {
  blue: '#21409A',
  red: '#D40007',
  white: '#FFFFFF',
  pill: '#FFFFFF',
} as const;

// "CITY -" is blue, " LIVESTREAM CENTRE" is red (two-tone, as in the PSD).
export const RBC_CITY_SUFFIX = ' LIVESTREAM CENTRE';
// Photoshop tracking 20 = 20/1000 em, used on the centre-name label only.
export const RBC_CITY_TRACKING_EM = 0.02;

export const RBC_SESSION_LABELS: Record<RbcSession, string> = {
  morning: 'Morning',
  evening: 'Evening',
};

export function rbcArtworkUrl(orientation: RbcOrientation, session: RbcSession, part: 'back' | 'front'): string {
  return `/rbc/${orientation}-${session}-${part}.png`;
}
