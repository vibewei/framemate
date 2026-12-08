import {
  computeFramedStageSize,
  detectClosestAspectRatio,
  opticalZoomToNormalized,
} from '../src/utils/aspectRatio';

describe('aspectRatio — Anti-Stretch Frame Matching & Frosted Matte Geometry', () => {
  it('matches square, Xiaohongshu 3:4, classic 3:2, and full-screen 16:9 photos accurately', () => {
    expect(detectClosestAspectRatio(1080, 1080)).toBe('1:1');
    expect(detectClosestAspectRatio(1200, 1600)).toBe('4:3');
    expect(detectClosestAspectRatio(1600, 1200)).toBe('4:3'); // landscape input normalized safely
    expect(detectClosestAspectRatio(2000, 3000)).toBe('3:2');
    expect(detectClosestAspectRatio(1080, 1920)).toBe('16:9');
  });

  it('safely falls back to native full-sensor 4:3 on zero, negative, or NaN dimensions', () => {
    expect(detectClosestAspectRatio(0, 0)).toBe('4:3');
    expect(detectClosestAspectRatio(-500, 800)).toBe('4:3');
    expect(detectClosestAspectRatio(NaN, 1200)).toBe('4:3');
  });

  it('computes non-stretched capture window and top/bottom frosted matte heights cleanly', () => {
    const stage1x1 = computeFramedStageSize(360, 720, '1:1');
    expect(stage1x1.width).toBe(360);
    expect(stage1x1.height).toBe(360);
    expect(stage1x1.topMatteHeight + stage1x1.bottomMatteHeight).toBe(360);

    const stage4x3 = computeFramedStageSize(360, 720, '4:3');
    expect(stage4x3.width).toBe(360);
    expect(stage4x3.height).toBe(480);
    expect(stage4x3.topMatteHeight + stage4x3.bottomMatteHeight).toBe(240);

    // Wide container & invalid bounds fallback
    const wide = computeFramedStageSize(800, 400, '4:3');
    expect(wide.height).toBe(400);
    expect(wide.width).toBe(300);
    expect(computeFramedStageSize(0, -10, '4:3')).toEqual({
      width: 360,
      height: 480,
      topMatteHeight: 0,
      bottomMatteHeight: 0,
    });
  });

  it('maps optical focal steps (0.5x ~ 5x) monotonically into clamped normalized camera zoom', () => {
    expect(opticalZoomToNormalized(0.5)).toBe(0);
    expect(opticalZoomToNormalized(1)).toBe(0);
    expect(opticalZoomToNormalized(2)).toBeCloseTo(0.16, 3);
    expect(opticalZoomToNormalized(3)).toBeCloseTo(0.32, 3);
    expect(opticalZoomToNormalized(99)).toBeLessThanOrEqual(0.65);
  });
});
