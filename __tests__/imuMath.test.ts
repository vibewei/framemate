import {
  computeSkyUpVectorFromEuler,
  normalizeAngle180,
  solveImuPoseFromSkyVector,
} from '../src/utils/imuMath';

const DEG = Math.PI / 180;

describe('imuMath — 6-Axis Gimbal-Lock-Free 3D Gravity Solver', () => {
  it('normalizes arbitrary angles cleanly into (-180, 180]', () => {
    expect(normalizeAngle180(0)).toBe(0);
    expect(normalizeAngle180(360)).toBe(0);
    expect(normalizeAngle180(190)).toBe(-170);
    expect(normalizeAngle180(-195)).toBe(165);
    expect(normalizeAngle180(NaN)).toBe(0);
  });

  it('detects -90° overhead flat-lay when phone lies flat face-up (beta=0, gamma=0)', () => {
    const v = computeSkyUpVectorFromEuler(0, 0);
    const pose = solveImuPoseFromSkyVector(v.ux, v.uy, v.uz, 0);
    expect(pose.pitchDeg).toBe(-90);
    expect(pose.isFlatLay).toBe(true);
    expect(pose.isLevelLocked).toBe(true);
    expect(pose.flatLayOffsetX).toBe(0);
    expect(pose.flatLayOffsetY).toBe(0);
  });

  it('solves upright portrait horizon (beta=90°, gamma=0°) as 0° pitch & 0° roll', () => {
    const v = computeSkyUpVectorFromEuler(90 * DEG, 0);
    const pose = solveImuPoseFromSkyVector(v.ux, v.uy, v.uz, 0);
    expect(pose.pitchDeg).toBe(0);
    expect(pose.isFlatLay).toBe(false);
    expect(pose.rollTiltDeg).toBe(0);
    expect(pose.uiIconRotationDeg).toBe(0);
    expect(pose.isLevelLocked).toBe(true);
  });

  it('REGRESSION: holding phone 90° horizontally in landscape (beta=0°, gamma=±90°) does NOT falsely trigger flat-lay!', () => {
    const vLeft = computeSkyUpVectorFromEuler(0, -90 * DEG);
    const poseLeft = solveImuPoseFromSkyVector(vLeft.ux, vLeft.uy, vLeft.uz, 0);
    expect(poseLeft.isFlatLay).toBe(false);
    expect(poseLeft.pitchDeg).toBe(0);
    expect(Math.abs(poseLeft.uiIconRotationDeg)).toBe(90);
    expect(poseLeft.rollTiltDeg).toBe(0);
    expect(poseLeft.isLevelLocked).toBe(true);

    const vRight = computeSkyUpVectorFromEuler(0, 90 * DEG);
    const poseRight = solveImuPoseFromSkyVector(vRight.ux, vRight.uy, vRight.uz, 0);
    expect(poseRight.isFlatLay).toBe(false);
    expect(poseRight.pitchDeg).toBe(0);
    expect(Math.abs(poseRight.uiIconRotationDeg)).toBe(90);
    expect(poseRight.rollTiltDeg).toBe(0);
  });

  it('computes +16° skyscraper upward tilt and -45° culinary hero downward tilt accurately', () => {
    const upSky = computeSkyUpVectorFromEuler(106 * DEG, 0);
    const poseUp = solveImuPoseFromSkyVector(upSky.ux, upSky.uy, upSky.uz, 0);
    expect(poseUp.pitchDeg).toBeCloseTo(16, 0);
    expect(poseUp.isFlatLay).toBe(false);

    const downFood = computeSkyUpVectorFromEuler(45 * DEG, 0);
    const poseFood = solveImuPoseFromSkyVector(downFood.ux, downFood.uy, downFood.uz, 0);
    expect(poseFood.pitchDeg).toBeCloseTo(-45, 0);
    expect(poseFood.isFlatLay).toBe(false);
  });

  it('applies 57° hysteresis around 45° diagonal tilt to prevent UI icon rotation jitter', () => {
    // At 50° tilt from portrait (0°), should NOT flip cardinal icon rotation yet (< 57° threshold)
    const angle50 = 50 * DEG;
    const pose50 = solveImuPoseFromSkyVector(Math.sin(angle50), Math.cos(angle50), 0, 0);
    expect(pose50.uiIconRotationDeg).toBe(0);

    // At 62° tilt (> 57° threshold), smoothly snaps cardinal icon rotation to -90°
    const angle62 = 62 * DEG;
    const pose62 = solveImuPoseFromSkyVector(Math.sin(angle62), Math.cos(angle62), 0, 0);
    expect(pose62.uiIconRotationDeg).toBe(-90);

    // Opposite -70° tilt snaps to +90°, upside-down 175° snaps to 180°, and returns to 0° upright
    const angleNeg70 = -70 * DEG;
    expect(
      solveImuPoseFromSkyVector(Math.sin(angleNeg70), Math.cos(angleNeg70), 0, 0).uiIconRotationDeg
    ).toBe(90);
    const angle175 = 175 * DEG;
    expect(
      solveImuPoseFromSkyVector(Math.sin(angle175), Math.cos(angle175), 0, 0).uiIconRotationDeg
    ).toBe(180);
    expect(solveImuPoseFromSkyVector(0, 1, 0, 180).uiIconRotationDeg).toBe(0);
    expect(computeSkyUpVectorFromEuler(NaN, 0)).toEqual({ ux: 0, uy: 1, uz: 0 });
  });
});
