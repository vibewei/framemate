import { AspectRatioOption } from '../types/camera';

export const ASPECT_RATIO_PORTRAIT_VALUES: Record<AspectRatioOption, number> = {
  '1:1': 1.0,
  '4:3': 3 / 4, // 0.75 (width / height in portrait viewport)
  '3:2': 2 / 3, // 0.6667
  '16:9': 9 / 16, // 0.5625
};

/**
 * Matches any imported photo's pixel dimensions to the closest supported viewfinder aspect ratio
 * without stretching or distorting subjects. Safely falls back to native full-sensor '4:3'.
 */
export function detectClosestAspectRatio(width: number, height: number): AspectRatioOption {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return '4:3';
  }

  const shortSide = Math.min(width, height);
  const longSide = Math.max(width, height);
  const ratio = shortSide / longSide;

  const entries = Object.entries(ASPECT_RATIO_PORTRAIT_VALUES) as [AspectRatioOption, number][];
  let bestKey: AspectRatioOption = '4:3';
  let minDiff = Math.abs(ratio - ASPECT_RATIO_PORTRAIT_VALUES['4:3']);

  for (const [key, targetVal] of entries) {
    const diff = Math.abs(ratio - targetVal);
    if (diff < minDiff) {
      minDiff = diff;
      bestKey = key;
    }
  }
  return bestKey;
}

/**
 * Computes clear capture window dimensions and top/bottom frosted out-of-frame matte heights
 * inside a full-bleed portrait screen container.
 */
export function computeFramedStageSize(
  availWidth: number,
  availHeight: number,
  aspectRatio: AspectRatioOption
): {
  width: number;
  height: number;
  topMatteHeight: number;
  bottomMatteHeight: number;
} {
  if (!Number.isFinite(availWidth) || !Number.isFinite(availHeight) || availWidth <= 0 || availHeight <= 0) {
    return { width: 360, height: 480, topMatteHeight: 0, bottomMatteHeight: 0 };
  }

  const targetWOverH = ASPECT_RATIO_PORTRAIT_VALUES[aspectRatio] ?? 0.75;
  let width: number;
  let height: number;

  if (availWidth / availHeight > targetWOverH) {
    height = Math.round(availHeight);
    width = Math.round(availHeight * targetWOverH);
  } else {
    width = Math.round(availWidth);
    height = Math.round(availWidth / targetWOverH);
  }

  const extraVertical = Math.max(0, availHeight - height);
  // Bias slightly smaller top matte and slightly taller bottom matte for thumb dock ergonomics
  const topMatteHeight = Math.round(extraVertical * 0.44);
  const bottomMatteHeight = Math.max(0, extraVertical - topMatteHeight);

  return { width, height, topMatteHeight, bottomMatteHeight };
}

/**
 * Maps human optical focal multipliers (0.5x / 1x / 2x / 3x) to expo-camera's normalized [0..1] zoom.
 */
export function opticalZoomToNormalized(optical: number): number {
  if (!Number.isFinite(optical) || optical <= 1) return 0;
  if (optical <= 2) return Number(((optical - 1) * 0.16).toFixed(4));
  if (optical <= 3) return Number((0.16 + (optical - 2) * 0.16).toFixed(4));
  return Math.min(0.65, Number(((optical - 1) * 0.16).toFixed(4)));
}
