import {
  RBC_CITY_SUFFIX,
  RBC_CITY_TRACKING_EM,
  RBC_COLORS,
  RBC_LAYOUTS,
  rbcArtworkUrl,
} from '@/lib/rbcLayout';

import type { RbcDay, RbcOrientation, RbcSession, RbcTextSpec } from '@/lib/rbcLayout';

export interface RbcWatermarkInput {
  orientation: RbcOrientation;
  session: RbcSession;
  day: RbcDay;
  centre: string;
  address: string;
}

interface TextRun {
  text: string;
  color: string;
}

const MIN_FONT_RATIO = 0.6;
const BLACK_FONT = '"Expose Black"';
const BOLD_FONT = '"Expose Bold"';

const imageCache = new Map<string, Promise<HTMLImageElement>>();

function loadImage(src: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(src);
  if (cached) return cached;
  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => {
      imageCache.delete(src);
      reject(new Error(`Could not load watermark artwork (${src})`));
    };
    img.src = src;
  });
  imageCache.set(src, promise);
  return promise;
}

let fontsPromise: Promise<void> | null = null;

function loadFonts(): Promise<void> {
  if (!fontsPromise) {
    fontsPromise = Promise.all([
      document.fonts.load(`900 40px ${BLACK_FONT}`),
      document.fonts.load(`700 40px ${BOLD_FONT}`),
    ]).then(() => undefined);
  }
  return fontsPromise;
}

function setLetterSpacing(ctx: CanvasRenderingContext2D, px: number): void {
  // Canvas letterSpacing is supported by current Chrome, Edge, Safari and Firefox;
  // older browsers simply render without tracking.
  if ('letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${px}px`;
  }
}

interface DrawnText {
  left: number;
  right: number;
}

/**
 * Draws one line made of coloured runs, centred on spec.x with its baseline on spec.y,
 * shrinking the font (down to 60%) until the ink fits spec.maxWidth.
 */
function drawCentredRuns(
  ctx: CanvasRenderingContext2D,
  runs: TextRun[],
  family: string,
  weight: number,
  spec: RbcTextSpec,
  trackingEm: number,
  draw: boolean,
): DrawnText {
  const full = runs.map((r) => r.text).join('');
  let size = spec.size;
  let width = 0;
  let tracking = 0;

  for (;;) {
    ctx.font = `${weight} ${size}px ${family}`;
    tracking = size * trackingEm;
    setLetterSpacing(ctx, tracking);
    // letterSpacing adds space after the final glyph too; Photoshop centres without it.
    width = ctx.measureText(full).width - tracking;
    if (width <= spec.maxWidth || size <= spec.size * MIN_FONT_RATIO) break;
    size = Math.max(spec.size * MIN_FONT_RATIO, size * 0.97);
  }

  const startX = spec.x - width / 2;
  if (draw) {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    let x = startX;
    for (const run of runs) {
      ctx.fillStyle = run.color;
      ctx.fillText(run.text, x, spec.y);
      x += ctx.measureText(run.text).width;
    }
  }
  setLetterSpacing(ctx, 0);
  return { left: startX, right: startX + width };
}

export function rbcCityLabel(centre: string): string {
  return `${centre.trim().toUpperCase()} -${RBC_CITY_SUFFIX}`;
}

export async function renderRbcWatermark(input: RbcWatermarkInput): Promise<HTMLCanvasElement> {
  const layout = RBC_LAYOUTS[input.orientation];
  const s = layout.sessions[input.session];

  const [back, front] = await Promise.all([
    loadImage(rbcArtworkUrl(input.orientation, input.session, 'back')),
    loadImage(rbcArtworkUrl(input.orientation, input.session, 'front')),
    loadFonts(),
  ]);

  const canvas = document.createElement('canvas');
  canvas.width = layout.width;
  canvas.height = layout.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser could not create a drawing canvas.');

  // 1. Layers beneath the label (red day box)
  ctx.drawImage(back, 0, 0, layout.width, layout.height);

  // 2. Centre-name label: white box sized to the text, then two-tone text
  const centre = input.centre.trim().toUpperCase();
  const cityRuns: TextRun[] = [
    { text: `${centre} -`, color: RBC_COLORS.blue },
    { text: RBC_CITY_SUFFIX, color: RBC_COLORS.red },
  ];
  const cityExtent = drawCentredRuns(ctx, cityRuns, BLACK_FONT, 900, s.city, RBC_CITY_TRACKING_EM, false);
  ctx.fillStyle = RBC_COLORS.pill;
  const pillLeft = Math.round(cityExtent.left - layout.pillPadding);
  const pillRight = Math.round(cityExtent.right + layout.pillPadding);
  ctx.fillRect(pillLeft, s.pillTop, pillRight - pillLeft, s.pillBottom - s.pillTop);
  drawCentredRuns(ctx, cityRuns, BLACK_FONT, 900, s.city, RBC_CITY_TRACKING_EM, true);

  // 3. Day number inside the red box
  drawCentredRuns(ctx, [{ text: `DAY ${input.day}`, color: RBC_COLORS.white }], BOLD_FONT, 700, s.day, 0, true);

  // 4. Bar, Tremble artwork, logo and session label
  ctx.drawImage(front, 0, 0, layout.width, layout.height);

  // 5. Address on the bar
  const address = input.address.trim().toUpperCase();
  if (address) {
    drawCentredRuns(ctx, [{ text: address, color: RBC_COLORS.white }], BOLD_FONT, 700, s.address, 0, true);
  }

  return canvas;
}

export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Could not export the watermark as a PNG.'));
    }, 'image/png');
  });
}

export function rbcFilename(centre: string, day: RbcDay, session: RbcSession, orientation: RbcOrientation): string {
  const name = centre.trim().replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, ' ') || 'Centre';
  const sessionLabel = session === 'morning' ? 'Morning' : 'Evening';
  const orientationLabel = orientation === 'landscape' ? 'Landscape' : 'Portrait';
  return `${name} - Day ${day} - ${sessionLabel} - ${orientationLabel}.png`;
}
