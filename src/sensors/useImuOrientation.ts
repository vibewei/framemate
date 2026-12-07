import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { DeviceMotion } from 'expo-sensors';
import * as Haptics from 'expo-haptics';

export interface ImuOrientationState {
  /** Camera optical pitch: -90° (flat-lay downward), -45° (food angle), 0° (level horizon), +15° (looking up at building) */
  pitchDeg: number;
  /** Deviation from nearest cardinal horizontal/vertical horizon (-45° .. +45°); 0° = dead level */
  rollTiltDeg: number;
  /** Nearest cardinal UI rotation for in-place icon rotation without screen flash (0 | 90 | -90 | 180) */
  uiIconRotationDeg: 0 | 90 | -90 | 180;
  /** True when camera points steeply downward (< -76°), morphing level into 90° flat-lay dual crosshairs */
  isFlatLay: boolean;
  /** 2D normalized offset (-1..1) for flat-lay dual crosshair alignment */
  flatLayOffsetX: number;
  flatLayOffsetY: number;
  /** True when horizon roll error is within ±0.8° (or flat-lay bubble centered) */
  isLevelLocked: boolean;
  /** True when angular velocity is low (< 0.25 rad/s for > 350ms), safe for Auto-Zoom servo & anti-blur shutter */
  isDeviceSteady: boolean;
  sensorAvailable: boolean;
}

const RAD_TO_DEG = 180 / Math.PI;

export function useImuOrientation(enabled: boolean = true): ImuOrientationState {
  const [state, setState] = useState<ImuOrientationState>({
    pitchDeg: 0,
    rollTiltDeg: 0,
    uiIconRotationDeg: 0,
    isFlatLay: false,
    flatLayOffsetX: 0,
    flatLayOffsetY: 0,
    isLevelLocked: true,
    isDeviceSteady: true,
    sensorAvailable: false,
  });

  const smoothUx = useRef(0);
  const smoothUy = useRef(1);
  const smoothUz = useRef(0);
  const currentCardinalRef = useRef<0 | 90 | -90 | 180>(0);
  const wasLevelRef = useRef(false);
  const steadySinceRef = useRef<number>(Date.now());
  const lastHapticAtRef = useRef<number>(0);

  useEffect(() => {
    if (!enabled || Platform.OS === 'web') {
      return;
    }

    let sub: { remove: () => void } | null = null;
    let isMounted = true;

    (async () => {
      try {
        const available = await DeviceMotion.isAvailableAsync();
        if (!available || !isMounted) return;

        // ~30-60Hz smooth update interval
        DeviceMotion.setUpdateInterval(32);

        sub = DeviceMotion.addListener((packet) => {
          if (!packet.rotation) return;
          const { beta, gamma } = packet.rotation;
          if (typeof beta !== 'number' || typeof gamma !== 'number') return;

          // Compute 3D sky-up unit vector in device coordinates from Euler (beta, gamma)
          // Gimbal-lock free across portrait, landscape, and -90° flat-lay!
          const rawUx = -Math.cos(beta) * Math.sin(gamma);
          const rawUy = Math.sin(beta);
          const rawUz = Math.cos(beta) * Math.cos(gamma);

          // Low-pass exponential smoothing (alpha = 0.22)
          const alpha = 0.22;
          smoothUx.current += alpha * (rawUx - smoothUx.current);
          smoothUy.current += alpha * (rawUy - smoothUy.current);
          smoothUz.current += alpha * (rawUz - smoothUz.current);

          const ux = smoothUx.current;
          const uy = smoothUy.current;
          const uz = Math.max(-1, Math.min(1, smoothUz.current));

          // Camera optical axis pitch (-90° = straight down at table, 0° = horizon, +20° = skyward)
          const pitchDeg = -Math.asin(uz) * RAD_TO_DEG;
          const isFlatLay = pitchDeg < -76;

          // Screen-plane gravity angle for UI icon rotation & horizon roll tilt
          let rollTiltDeg = 0;
          let nextCardinal = currentCardinalRef.current;

          if (!isFlatLay) {
            const screenAngleDeg = Math.atan2(ux, uy) * RAD_TO_DEG; // 0 = portrait, ±90 = landscape, ±180 = upside down

            // Hysteresis of 15° around 45° boundaries prevents icon jitter at diagonal angles
            const diffFromCurrent = normalizeAngle180(screenAngleDeg - currentCardinalRef.current);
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
              currentCardinalRef.current = nextCardinal;
            }

            const targetScreenAxis =
              nextCardinal === -90 ? 90 : nextCardinal === 90 ? -90 : nextCardinal;
            rollTiltDeg = normalizeAngle180(screenAngleDeg - targetScreenAxis);
          }

          // Check angular velocity for steadiness (anti-shake & Auto-Zoom damping)
          const rr = packet.rotationRate;
          const omega = rr
            ? Math.hypot(rr.alpha || 0, rr.beta || 0, rr.gamma || 0) * (Math.PI / 180)
            : 0;
          const now = Date.now();
          if (omega > 0.35) {
            steadySinceRef.current = now;
          }
          const isDeviceSteady = now - steadySinceRef.current > 350;

          const isLevelLocked = isFlatLay
            ? Math.hypot(ux, uy) < 0.035
            : Math.abs(rollTiltDeg) <= 0.8;

          // Subtle Taptic micro-tick when locking onto 0° level (throttled to avoid buzz spam)
          if (isLevelLocked && !wasLevelRef.current && now - lastHapticAtRef.current > 900) {
            lastHapticAtRef.current = now;
            Haptics.selectionAsync().catch(() => {});
          }
          wasLevelRef.current = isLevelLocked;

          if (isMounted) {
            setState({
              pitchDeg: Number(pitchDeg.toFixed(1)),
              rollTiltDeg: Number(rollTiltDeg.toFixed(1)),
              uiIconRotationDeg: nextCardinal,
              isFlatLay,
              flatLayOffsetX: Number(ux.toFixed(3)),
              flatLayOffsetY: Number(uy.toFixed(3)),
              isLevelLocked,
              isDeviceSteady,
              sensorAvailable: true,
            });
          }
        });
      } catch {
        // Sensor unavailable on desktop simulator
      }
    })();

    return () => {
      isMounted = false;
      if (sub) sub.remove();
    };
  }, [enabled]);

  return state;
}

function normalizeAngle180(deg: number): number {
  let a = ((deg + 180) % 360 + 360) % 360 - 180;
  return a;
}
