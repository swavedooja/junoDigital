import { LOGO_SPEC } from './clientLogos';

// ─── Logo conversion ─────────────────────────────────────────────────
// Turns any accepted image into the fixed carousel format: a LOGO_SPEC.width ×
// LOGO_SPEC.height PNG. The logo is scaled to fit (never stretched or cropped),
// centred, and padded with transparency.

export interface NormalizedLogo {
  dataUrl: string;
  original: { width: number; height: number; type: string; bytes: number };
  /** The original was smaller than the target, so it was enlarged and may look soft. */
  upscaled: boolean;
  /** The original already matched the spec exactly. It was still re-encoded for consistency. */
  alreadyToSpec: boolean;
}

export class LogoUploadError extends Error {}

const loadImage = (url: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new LogoUploadError('This file couldn’t be read as an image. Try a different file.'));
    img.src = url;
  });

export const checkLogoFile = (file: File): string | null => {
  if (!(LOGO_SPEC.acceptedTypes as readonly string[]).includes(file.type)) {
    return `That file type isn’t supported. Upload a ${LOGO_SPEC.acceptedLabel} image.`;
  }
  if (file.size > LOGO_SPEC.maxUploadBytes) {
    return `That file is ${formatBytes(file.size)}. The limit is ${formatBytes(LOGO_SPEC.maxUploadBytes)}.`;
  }
  return null;
};

export const normalizeLogo = async (file: File): Promise<NormalizedLogo> => {
  const problem = checkLogoFile(file);
  if (problem) throw new LogoUploadError(problem);

  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const { width: W, height: H } = LOGO_SPEC;
    // SVGs without width/height attributes report 0. Treat them as already the target size.
    const srcW = img.naturalWidth || W;
    const srcH = img.naturalHeight || H;
    const scale = Math.min(W / srcW, H / srcH);
    const drawW = Math.round(srcW * scale);
    const drawH = Math.round(srcH * scale);

    // Large reductions in one step alias badly, so halve in stages first.
    let source: CanvasImageSource = img;
    let curW = srcW;
    let curH = srcH;
    while (curW / 2 >= drawW && curH / 2 >= drawH) {
      const step = document.createElement('canvas');
      step.width = Math.round(curW / 2);
      step.height = Math.round(curH / 2);
      const stepCtx = step.getContext('2d');
      if (!stepCtx) break;
      stepCtx.imageSmoothingQuality = 'high';
      stepCtx.drawImage(source, 0, 0, step.width, step.height);
      source = step;
      curW = step.width;
      curH = step.height;
    }

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new LogoUploadError('Your browser couldn’t process the image.');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, Math.round((W - drawW) / 2), Math.round((H - drawH) / 2), drawW, drawH);

    return {
      dataUrl: canvas.toDataURL(LOGO_SPEC.mimeType),
      original: { width: srcW, height: srcH, type: file.type, bytes: file.size },
      upscaled: scale > 1,
      alreadyToSpec: srcW === W && srcH === H && file.type === LOGO_SPEC.mimeType,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
};

export const formatBytes = (bytes: number) =>
  bytes < 1024 ? `${bytes} B` : bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

/** Approximate stored size of a data URL. */
export const dataUrlBytes = (dataUrl: string) => Math.round(((dataUrl.length - dataUrl.indexOf(',') - 1) * 3) / 4);

/** "babbu_hotel-logo.png" → "Babbu Hotel Logo" */
export const nameFromFile = (fileName: string) =>
  fileName
    .replace(/\.[^.]+$/, '')
    .replace(/[_\-.]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());

export const formatLabel = (mime: string) =>
  ({ 'image/png': 'PNG', 'image/jpeg': 'JPG', 'image/webp': 'WebP', 'image/svg+xml': 'SVG', 'image/gif': 'GIF' } as Record<string, string>)[mime] ?? mime;
