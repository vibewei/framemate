import { evaluateSceneCoaching } from '../src/services/sceneCoachEngine';
import { BUILT_IN_RECIPES } from '../src/templates/builtInTemplates';
import { ImuOrientationState } from '../src/sensors/useImuOrientation';

const BASE_IMU: ImuOrientationState = {
  pitchDeg: 5,
  rollTiltDeg: 0,
  uiIconRotationDeg: 0,
  isFlatLay: false,
  flatLayOffsetX: 0,
  flatLayOffsetY: 0,
  isLevelLocked: true,
  isDeviceSteady: true,
  sensorAvailable: true,
};

describe('sceneCoachEngine — Dual-Layer AI Switch Isolation & Lossless Auto-Zoom', () => {
  it('ZERO-LEAKAGE LAW: when aiEnabled=false, emits zero auto-zoom, zero EV rescue, zero peaking wake, and never auto-hops scene', () => {
    const skyscraperImu: ImuOrientationState = { ...BASE_IMU, pitchDeg: 22 };
    const res = evaluateSceneCoaching({
      aiEnabled: false,
      autoServoEnabled: true,
      manualZoomOverride: false,
      sceneCategory: 'auto',
      detectedAutoScene: 'portrait',
      activeRecipe: null,
      hasImportedRef: false,
      currentZoom: 1,
      currentEv: 0.5,
      imu: skyscraperImu,
    });

    expect(res.effectiveScene).toBe('portrait'); // did NOT auto-hop to architecture!
    expect(res.targetAutoZoom).toBeNull();
    expect(res.evSuggestion).toBeNull();
    expect(res.shouldAutoWakePeaking).toBe(false);
  });

  it('clamps Auto-Zoom Servo strictly within <=2.5x lossless range and yields immediately on manual pinch override', () => {
    const highZoomRecipe = {
      ...BUILT_IN_RECIPES[0],
      recommendedZoom: 6.0, // artificially high digital zoom
    };

    const autoRes = evaluateSceneCoaching({
      aiEnabled: true,
      autoServoEnabled: true,
      manualZoomOverride: false,
      sceneCategory: 'portrait',
      detectedAutoScene: 'portrait',
      activeRecipe: highZoomRecipe,
      hasImportedRef: false,
      currentZoom: 1.0,
      currentEv: 0,
      imu: BASE_IMU,
    });
    expect(autoRes.targetAutoZoom).toBe(2.5); // strictly capped at 2.5x lossless ceiling!

    // Once user touches/pinches screen (manualZoomOverride = true), Auto-Zoom yields immediately!
    const manualOverrideRes = evaluateSceneCoaching({
      aiEnabled: true,
      autoServoEnabled: true,
      manualZoomOverride: true,
      sceneCategory: 'portrait',
      detectedAutoScene: 'portrait',
      activeRecipe: highZoomRecipe,
      hasImportedRef: false,
      currentZoom: 1.4,
      currentEv: 0,
      imu: BASE_IMU,
    });
    expect(manualOverrideRes.targetAutoZoom).toBeNull();
  });

  it('suggests -0.5 EV sky highlight protection in upward architecture scene and wakes peaking in pet/macro scene', () => {
    const archRes = evaluateSceneCoaching({
      aiEnabled: true,
      autoServoEnabled: true,
      manualZoomOverride: false,
      sceneCategory: 'architecture_landscape',
      detectedAutoScene: 'architecture_landscape',
      activeRecipe: null,
      hasImportedRef: false,
      currentZoom: 1,
      currentEv: 0,
      imu: { ...BASE_IMU, pitchDeg: 18 },
    });
    expect(archRes.evSuggestion).toBe(-0.5);

    const macroRes = evaluateSceneCoaching({
      aiEnabled: true,
      autoServoEnabled: true,
      manualZoomOverride: false,
      sceneCategory: 'pet_macro',
      detectedAutoScene: 'pet_macro',
      activeRecipe: BUILT_IN_RECIPES.find((r) => r.id === 'tpl_pet_eye_level') || null,
      hasImportedRef: false,
      currentZoom: 2,
      currentEv: 0,
      imu: { ...BASE_IMU, pitchDeg: -22 },
    });
    expect(macroRes.shouldAutoWakePeaking).toBe(true);
    expect(macroRes.headlineHint).toContain('猫狗');
  });

  it('covers food 90° flat-lay, -45° hero angle, 2x auto-zoom, portrait cafe backlight EV, and pure-tool hints', () => {
    // Food 90° flat-lay & auto 2x zoom
    const foodFlat = evaluateSceneCoaching({
      aiEnabled: true,
      autoServoEnabled: true,
      manualZoomOverride: false,
      sceneCategory: 'auto',
      detectedAutoScene: 'portrait',
      activeRecipe: null,
      hasImportedRef: false,
      currentZoom: 1,
      currentEv: 0,
      imu: { ...BASE_IMU, pitchDeg: -88, isFlatLay: true, flatLayOffsetX: 0.08 },
    });
    expect(foodFlat.effectiveScene).toBe('food_stilllife');
    expect(foodFlat.targetAutoZoom).toBe(2.0);

    // Food -45° hero angle
    const food45 = evaluateSceneCoaching({
      aiEnabled: true,
      autoServoEnabled: false,
      manualZoomOverride: false,
      sceneCategory: 'food_stilllife',
      detectedAutoScene: 'food_stilllife',
      activeRecipe: null,
      hasImportedRef: false,
      currentZoom: 2,
      currentEv: 0,
      imu: { ...BASE_IMU, pitchDeg: -45 },
    });
    expect(food45.headlineHint).toContain('-45°');

    // Portrait downward tilt warning & cafe +0.4 EV rescue
    const portDown = evaluateSceneCoaching({
      aiEnabled: true,
      autoServoEnabled: false,
      manualZoomOverride: false,
      sceneCategory: 'portrait',
      detectedAutoScene: 'portrait',
      activeRecipe: BUILT_IN_RECIPES[0],
      hasImportedRef: false,
      currentZoom: 2,
      currentEv: 0,
      imu: { ...BASE_IMU, pitchDeg: -12 },
    });
    expect(portDown.headlineHint).toContain('显腿长');

    const cafeRecipe = BUILT_IN_RECIPES.find((r) => r.id === 'tpl_portrait_cafe_half')!;
    const portCafe = evaluateSceneCoaching({
      aiEnabled: true,
      autoServoEnabled: false,
      manualZoomOverride: false,
      sceneCategory: 'portrait',
      detectedAutoScene: 'portrait',
      activeRecipe: cafeRecipe,
      hasImportedRef: false,
      currentZoom: 2,
      currentEv: 0,
      imu: { ...BASE_IMU, pitchDeg: 0 },
    });
    expect(portCafe.evSuggestion).toBe(0.4);

    // Pure tool mode (`aiEnabled: false`) flat-lay & roll tilt feedback
    const pureTilt = evaluateSceneCoaching({
      aiEnabled: false,
      autoServoEnabled: false,
      manualZoomOverride: false,
      sceneCategory: 'portrait',
      detectedAutoScene: 'portrait',
      activeRecipe: BUILT_IN_RECIPES[0],
      hasImportedRef: true,
      currentZoom: 2,
      currentEv: 0,
      imu: { ...BASE_IMU, rollTiltDeg: 4.2 },
    });
    expect(pureTilt.headlineHint).toContain('地平线');
  });
});
