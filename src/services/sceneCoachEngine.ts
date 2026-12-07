import { ImuOrientationState } from '../sensors/useImuOrientation';
import { ConcreteSceneCategory, ShotRecipe } from '../types/camera';

export interface CoachingEvaluation {
  effectiveScene: ConcreteSceneCategory;
  isPoseAndAngleAligned: boolean;
  isNearAligned: boolean;
  headlineHint: string;
  evSuggestion: number | null; // Smart EV rescue hint (e.g., -0.7 for sky highlight protection)
  targetAutoZoom: number | null; // Lossless auto-zoom servo target (capped <= 2.5x)
  shouldAutoWakePeaking: boolean;
}

/**
 * Evaluates current camera telemetry & active recipe.
 * Strictly honors the `aiEnabled` switch:
 * - When `aiEnabled === false` (0-AI Pure Tool Mode): zero inference/auto-servo overhead, pure geometric level status.
 * - When `aiEnabled === true` (Local Offline Smart Boost): multi-scene angle coaching, lossless auto-zoom target, & EV advice.
 */
export function evaluateSceneCoaching(params: {
  aiEnabled: boolean;
  autoServoEnabled: boolean;
  manualZoomOverride: boolean;
  sceneCategory: 'auto' | ConcreteSceneCategory;
  detectedAutoScene: ConcreteSceneCategory;
  activeRecipe: ShotRecipe | null;
  hasImportedRef: boolean;
  currentZoom: number;
  currentEv: number;
  imu: ImuOrientationState;
}): CoachingEvaluation {
  const {
    aiEnabled,
    autoServoEnabled,
    manualZoomOverride,
    sceneCategory,
    detectedAutoScene,
    activeRecipe,
    hasImportedRef,
    currentZoom,
    currentEv,
    imu,
  } = params;

  // Determine active scene (if AI off, never auto-hop scenes)
  let effectiveScene: ConcreteSceneCategory =
    sceneCategory === 'auto'
      ? aiEnabled
        ? inferSceneFromPitchHeuristic(imu, detectedAutoScene)
        : detectedAutoScene
      : sceneCategory;

  if (activeRecipe) {
    effectiveScene = activeRecipe.category;
  }

  const targetPitch = activeRecipe?.targetPitchDeg;
  const rollOk = imu.isFlatLay
    ? Math.hypot(imu.flatLayOffsetX, imu.flatLayOffsetY) < 0.045
    : Math.abs(imu.rollTiltDeg) <= 1.6;
  const rollNear = imu.isFlatLay
    ? Math.hypot(imu.flatLayOffsetX, imu.flatLayOffsetY) < 0.09
    : Math.abs(imu.rollTiltDeg) <= 3.8;

  const pitchDiff = typeof targetPitch === 'number' ? imu.pitchDeg - targetPitch : 0;
  const pitchOk = typeof targetPitch === 'number' ? Math.abs(pitchDiff) <= 5.5 : true;
  const pitchNear = typeof targetPitch === 'number' ? Math.abs(pitchDiff) <= 11 : true;

  const isPoseAndAngleAligned = rollOk && pitchOk;
  const isNearAligned = !isPoseAndAngleAligned && rollNear && pitchNear;

  // Pure Tool Mode (`AI 关`): lightweight pure level/template feedback only
  if (!aiEnabled) {
    let pureHint = '纯工具模式 · 零 AI 省电运行中';
    if (imu.isFlatLay) {
      pureHint = rollOk ? '⊕ 90° 俯拍双十字已水平对齐' : '移动手机使双十字准星重合';
    } else if (!rollOk) {
      pureHint = imu.rollTiltDeg > 0 ? '↺ 手机向左微倾扶平地平线' : '↻ 手机向右微倾扶平地平线';
    } else if (activeRecipe && !pitchOk && typeof targetPitch === 'number') {
      pureHint =
        pitchDiff < 0
          ? `↑ 镜头稍微上仰至 ${targetPitch > 0 ? '+' : ''}${targetPitch}°`
          : `↓ 镜头稍微下俯至 ${targetPitch}°`;
    } else if (activeRecipe || hasImportedRef) {
      pureHint = '✓ 水平与机位倾角已就位';
    }

    return {
      effectiveScene,
      isPoseAndAngleAligned,
      isNearAligned,
      headlineHint: pureHint,
      evSuggestion: null,
      targetAutoZoom: null,
      shouldAutoWakePeaking: false,
    };
  }

  // Smart Offline AI Boost Mode (`AI 开 ✨`)
  let headlineHint = '✨ 构图与水平已对齐，可随时抓拍';
  let evSuggestion: number | null = null;
  let targetAutoZoom: number | null = null;
  let shouldAutoWakePeaking = false;

  // Lossless Auto-Zoom Servo (capped at 2.5x lossless range, only when phone is held steady and user hasn't overridden)
  if (autoServoEnabled && !manualZoomOverride && imu.isDeviceSteady) {
    if (activeRecipe && Math.abs(currentZoom - activeRecipe.recommendedZoom) >= 0.4) {
      targetAutoZoom = Math.min(2.5, activeRecipe.recommendedZoom);
    } else if (effectiveScene === 'food_stilllife' && currentZoom < 1.8 && !activeRecipe) {
      // Automatically glide to 2x in food mode to eliminate wide-angle plate distortion
      targetAutoZoom = 2.0;
    }
  }

  // Domain-specific smart guidance
  if (effectiveScene === 'architecture_landscape') {
    if (!rollOk) {
      headlineHint =
        imu.rollTiltDeg > 0 ? '↺ 向左微旋扶正建筑垂直轴线' : '↻ 向右微旋扶正天际线水平';
    } else if (imu.pitchDeg > 12 && currentEv > -0.2) {
      headlineHint = '🏛️ 仰拍建筑透视线已激活 · 建议 -0.5 EV 保天空云层';
      evSuggestion = -0.5;
    } else {
      headlineHint = '🏛️ 建筑水平与透视对称轴已对齐';
    }
  } else if (effectiveScene === 'food_stilllife') {
    if (imu.isFlatLay) {
      headlineHint = rollOk
        ? '☕ 90° 垂直桌面俯拍已锁定 · 2x 无畸变'
        : '⊕ 平移手机让中央双十字准星完全重合';
    } else if (Math.abs(imu.pitchDeg + 45) <= 7) {
      headlineHint = '🥐 已锁定 -45° 黄金立体食欲角';
    } else if (imu.pitchDeg > -32) {
      headlineHint = '↓ 镜头微俯至 -45° 美食角，或平放拍 90° 俯视图';
    } else {
      headlineHint = '☕ 餐盘靠近中央构图框，已锁定物理镜头防乱跳';
    }
  } else if (effectiveScene === 'pet_macro') {
    shouldAutoWakePeaking = true;
    if (imu.pitchDeg < -18 && activeRecipe?.id === 'tpl_pet_eye_level') {
      headlineHint = '🐾 手机放低至猫狗眼睛齐平高度，等待看镜头抓拍';
    } else {
      headlineHint = '🌸 微距物理镜头已锁死 · 局部峰值对焦已自动唤醒';
    }
  } else {
    // Portrait
    if (!rollOk) {
      headlineHint = '↺ 先扶平地平线（±4° 内出片也会自动微旋扶正）';
    } else if (imu.pitchDeg < -7) {
      headlineHint = '↓ 当前俯拍易显矮 · 请蹲低并将镜头微仰 +5° 显腿长';
    } else if (!pitchOk && typeof targetPitch === 'number') {
      headlineHint =
        pitchDiff < 0
          ? `↑ 镜头稍微抬高上仰至 +${targetPitch}°`
          : `↓ 镜头稍微压低至 ${targetPitch}°`;
    } else if (currentEv < 0.2 && activeRecipe?.id === 'tpl_portrait_cafe_half') {
      headlineHint = '☀️ 窗边逆光人像可微提 +0.4 EV 提亮面部肤色';
      evSuggestion = 0.4;
    } else {
      headlineHint = '✨ 人像姿态框与显高仰角已对齐 · 防闭眼监看就绪';
    }
  }

  return {
    effectiveScene,
    isPoseAndAngleAligned,
    isNearAligned,
    headlineHint,
    evSuggestion,
    targetAutoZoom,
    shouldAutoWakePeaking,
  };
}

/**
 * Zero-cost IMU pitch heuristic in Expo Go (seamlessly upgraded to Apple Vision VNClassifyImageRequest in Track B)
 */
function inferSceneFromPitchHeuristic(
  imu: ImuOrientationState,
  fallback: ConcreteSceneCategory
): ConcreteSceneCategory {
  if (imu.pitchDeg < -36) return 'food_stilllife';
  if (imu.pitchDeg > 13) return 'architecture_landscape';
  return fallback;
}
