export type CardinalRotationDeg = 0 | 90 | -90 | 180;

export interface SolvedImuPose {
  pitchDeg: number;
  rollTiltDeg: number;
  uiIconRotationDeg: CardinalRotationDeg;
  isFlatLay: boolean;
  flatLayOffsetX: number;
  flatLayOffsetY: number;
  isLevelLocked: boolean;
}

const RAD_TO_DEG = 180 / Math.PI;

/**
 * Normalizes any angle in degrees into (-180, 180].
 */
export function normalizeAngle180(deg: number): number {
  if (!Number.isFinite(deg)) return 0;
  let a = (((deg + 180) % 360) + 360) % 360 - 180;
  if (a === -180) a = 180;
  return Object.is(a, -0) ? 0 : a;
}

/**
 * Computes the 3D sky-up unit vector in device coordinates from DeviceMotion Euler (beta, gamma) in radians.
 * Gimbal-lock free across upright portrait, ±90° horizontal landscape, and -90° overhead flat-lay!
 */
export function computeSkyUpVectorFromEuler(
  betaRad: number,
  gammaRad: number
): { ux: number; uy: number; uz: number } {
  if (!Number.isFinite(betaRad) || !Number.isFinite(gammaRad)) {
    return { ux: 0, uy: 1, uz: 0 };
  }
  return {
    ux: -Math.cos(betaRad) * Math.sin(gammaRad),
    uy: Math.sin(betaRad),
    uz: Math.cos(betaRad) * Math.cos(gammaRad),
  };
}

/**
 * Solves camera optical pitch, horizon roll error, flat-lay bubble offsets, and hysteresis-protected
 * 90° in-place UI icon rotation from a (smoothed) 3D sky-up vector.
 */
export function solveImuPoseFromSkyVector(
  ux: number,
  uy: number,
  uz: number,
  prevCardinal: CardinalRotationDeg = 0
): SolvedImuPose {
  const clampedUz = Math.max(-1, Math.min(1, Number.isFinite(uz) ? uz : 0));
  const safeUx = Number.isFinite(ux) ? ux : 0;
  const safeUy = Number.isFinite(uy) ? uy : 1;

  // Camera optical axis pitch: -90° = straight down at table, 0° = level horizon, +20° = skyward
  const rawPitch = Number((-Math.asin(clampedUz) * RAD_TO_DEG).toFixed(1));
  const pitchDeg = Object.is(rawPitch, -0) ? 0 : rawPitch;
  const isFlatLay = pitchDeg < -76;

  let rollTiltDeg = 0;
  let nextCardinal: CardinalRotationDeg = prevCardinal;

  if (!isFlatLay) {
    // Screen-plane gravity angle: 0° = portrait, ±90° = landscape, 180° = upside down
    const screenAngleDeg = Math.atan2(safeUx, safeUy) * RAD_TO_DEG;

    const currentTargetAxis =
      prevCardinal === -90 ? 90 : prevCardinal === 90 ? -90 : prevCardinal;
    const diffFromCurrent = normalizeAngle180(screenAngleDeg - currentTargetAxis);

    // 12° hysteresis beyond 45° boundary (= 57° threshold) prevents icon jitter near diagonal tilt
    if (Math.abs(diffFromCurrent) > 57) {
      if (screenAngleDeg > 45 && screenAngleDeg <= 135) {
        nextCardinal = -90;
      } else if (screenAngleDeg < -45 && screenAngleDeg >= -135) {
        nextCardinal = 90;
      } else if (Math.abs(screenAngleDeg) > 135) {
        nextCardinal = 180;
      } else {
        nextCardinal = 0;
      }
    }

    const activeAxis =
      nextCardinal === -90 ? 90 : nextCardinal === 90 ? -90 : nextCardinal;
    const rawRoll = Number(normalizeAngle180(screenAngleDeg - activeAxis).toFixed(1));
    rollTiltDeg = Object.is(rawRoll, -0) ? 0 : rawRoll;
  }

  const isLevelLocked = isFlatLay
    ? Math.hypot(safeUx, safeUy) < 0.035
    : Math.abs(rollTiltDeg) <= 0.8;

  const fx = Number(safeUx.toFixed(3));
  const fy = Number(safeUy.toFixed(3));

  return {
    pitchDeg,
    rollTiltDeg,
    uiIconRotationDeg: nextCardinal,
    isFlatLay,
    flatLayOffsetX: Object.is(fx, -0) ? 0 : fx,
    flatLayOffsetY: Object.is(fy, -0) ? 0 : fy,
    isLevelLocked,
  };
}
