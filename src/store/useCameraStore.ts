import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AspectRatioOption,
  CameraMainMode,
  CapturedShotRecord,
  GridOverlayType,
  ImportedReferenceState,
  PeakingColor,
  ProManualParams,
  ReferenceOverlayMode,
  SceneCategory,
  SelfieFillColor,
  ShotRecipe,
  SpiralOrientation,
} from '../types/camera';
import { BUILT_IN_RECIPES } from '../templates/builtInTemplates';

export function detectClosestAspectRatio(width: number, height: number): AspectRatioOption {
  if (!width || !height) return '4:3';
  // Normalize to portrait ratio (shortSide / longSide)
  const shortSide = Math.min(width, height);
  const longSide = Math.max(width, height);
  const ratio = shortSide / longSide;

  const candidates: { key: AspectRatioOption; val: number }[] = [
    { key: '1:1', val: 1.0 },
    { key: '4:3', val: 3 / 4 }, // 0.75
    { key: '3:2', val: 2 / 3 }, // 0.667
    { key: '16:9', val: 9 / 16 }, // 0.5625
  ];

  let best = candidates[1];
  let minDiff = Math.abs(ratio - best.val);
  for (const c of candidates) {
    const diff = Math.abs(ratio - c.val);
    if (diff < minDiff) {
      minDiff = diff;
      best = c;
    }
  }
  return best.key;
}

/**
 * Maps human optical focal multipliers (0.5x / 1x / 2x / 3x) to expo-camera's normalized 0..1 zoom
 */
export function opticalZoomToNormalized(optical: number): number {
  if (optical <= 0.5) return 0;
  if (optical <= 1) return 0;
  if (optical <= 2) return 0.16;
  if (optical <= 3) return 0.32;
  return Math.min(0.65, (optical - 1) * 0.16);
}

interface CameraStoreState {
  // Core Mode & Plug-in AI Switch
  mainMode: CameraMainMode;
  aiEnabled: boolean; // Top "AI ✨" switch: false = 0-AI pure optical/IMU tool mode; true = smart offline assist
  autoServoEnabled: boolean;
  manualZoomOverride: boolean;

  // Scene & Aspect Ratio
  sceneCategory: SceneCategory;
  detectedAutoScene: Exclude<SceneCategory, 'auto'>;
  aspectRatio: AspectRatioOption;

  // Hardware Camera Controls
  facing: 'back' | 'front';
  opticalZoom: number; // 0.5 | 1 | 2 | 3
  evBias: number; // -2.0 ~ +2.0
  flashMode: 'off' | 'on' | 'auto';
  timerSeconds: 0 | 3 | 10;
  lockPhysicalLens: boolean; // 防 iPhone 微距自动乱跳镜头锁
  frontMirror: boolean;
  autoStraightenEnabled: boolean; // ±4° 成片自动水平扶正

  // Reference & Templates ("拍万物同款")
  activeRecipeId: string | null;
  importedReference: ImportedReferenceState | null;
  friendLockActive: boolean; // 帮拍防误触锁定模式

  // Selfie Tools
  selfieFillColor: SelfieFillColor;
  eyeGazeGuideEnabled: boolean;
  palmGestureShutterEnabled: boolean;
  voiceCoachEnabled: boolean;

  // Composition & Pro Monitoring
  gridType: GridOverlayType;
  spiralOrientation: SpiralOrientation;
  levelEnabled: boolean;
  focusPeakingEnabled: boolean;
  peakingColor: PeakingColor;
  zebraEnabled: boolean;
  zebraThreshold: 95 | 70;
  histogramEnabled: boolean;
  proParams: ProManualParams;

  // Film Color Filters (applied after raw exposure checks!)
  activeFilterId: string;
  filterIntensity: number; // 0..1

  // Async Queue & Post-Review
  processingQueueCount: number;
  recentShots: CapturedShotRecord[];
  customRecipes: ShotRecipe[];

  // Actions
  setMainMode: (mode: CameraMainMode) => void;
  toggleAiEnabled: () => void;
  toggleAutoServo: () => void;
  setSceneCategory: (cat: SceneCategory) => void;
  setDetectedAutoScene: (cat: Exclude<SceneCategory, 'auto'>) => void;
  setAspectRatio: (ratio: AspectRatioOption) => void;
  toggleFacing: () => void;
  setOpticalZoom: (zoom: number, isManualUserAction?: boolean) => void;
  resetManualZoomOverride: () => void;
  setEvBias: (ev: number) => void;
  cycleFlashMode: () => void;
  cycleTimer: () => void;
  toggleLockPhysicalLens: () => void;
  toggleAutoStraighten: () => void;

  selectRecipe: (recipe: ShotRecipe | null) => void;
  setImportedReference: (
    payload: { uri: string; width: number; height: number } | null
  ) => void;
  updateReferenceOverlay: (patch: Partial<ImportedReferenceState>) => void;
  toggleFriendLock: () => void;

  setSelfieFillColor: (color: SelfieFillColor) => void;
  toggleEyeGazeGuide: () => void;
  togglePalmGestureShutter: () => void;
  toggleVoiceCoach: () => void;

  setGridType: (grid: GridOverlayType) => void;
  cycleSpiralOrientation: () => void;
  toggleLevel: () => void;
  toggleFocusPeaking: () => void;
  setPeakingColor: (color: PeakingColor) => void;
  toggleZebra: () => void;
  toggleZebraThreshold: () => void;
  toggleHistogram: () => void;
  updateProParams: (patch: Partial<ProManualParams>) => void;

  setActiveFilter: (id: string) => void;
  setFilterIntensity: (val: number) => void;

  incrementQueue: () => void;
  decrementQueueAndAddShot: (shot: CapturedShotRecord) => void;
  saveCurrentAsCustomRecipe: (title: string, currentPitchDeg: number) => ShotRecipe | null;
  deleteCustomRecipe: (id: string) => void;
  importCustomRecipesJson: (recipes: ShotRecipe[]) => void;
}

export const useCameraStore = create<CameraStoreState>()(
  persist(
    (set, get) => ({
      mainMode: 'coach',
      aiEnabled: true,
      autoServoEnabled: true,
      manualZoomOverride: false,

      sceneCategory: 'auto',
      detectedAutoScene: 'portrait',
      aspectRatio: '4:3',

      facing: 'back',
      opticalZoom: 1,
      evBias: 0,
      flashMode: 'off',
      timerSeconds: 0,
      lockPhysicalLens: false,
      frontMirror: true,
      autoStraightenEnabled: true,

      activeRecipeId: BUILT_IN_RECIPES[0].id,
      importedReference: null,
      friendLockActive: false,

      selfieFillColor: 'off',
      eyeGazeGuideEnabled: true,
      palmGestureShutterEnabled: true,
      voiceCoachEnabled: false,

      gridType: 'thirds',
      spiralOrientation: 0,
      levelEnabled: true,
      focusPeakingEnabled: false,
      peakingColor: '#34C759',
      zebraEnabled: false,
      zebraThreshold: 95,
      histogramEnabled: false,
      proParams: {
        mfDistance: 0.5,
        isDraggingMF: false,
        iso: 100,
        shutterSpeed: 'Auto',
        wbKelvin: 5200,
      },

      activeFilterId: 'native_optical',
      filterIntensity: 0.75,

      processingQueueCount: 0,
      recentShots: [],
      customRecipes: [],

      setMainMode: (mode) => {
        const current = get();
        if (current.friendLockActive) return;
        if (mode === 'coach') {
          set({
            mainMode: 'coach',
            facing: 'back',
            selfieFillColor: 'off',
            levelEnabled: true,
            histogramEnabled: false,
            zebraEnabled: false,
            focusPeakingEnabled: false,
          });
        } else if (mode === 'selfie') {
          set({
            mainMode: 'selfie',
            facing: 'front',
            opticalZoom: 1,
            eyeGazeGuideEnabled: true,
            histogramEnabled: false,
            zebraEnabled: false,
            focusPeakingEnabled: false,
          });
        } else if (mode === 'pro') {
          set({
            mainMode: 'pro',
            selfieFillColor: 'off',
            histogramEnabled: true,
            zebraEnabled: true,
            focusPeakingEnabled: true,
            levelEnabled: true,
          });
        }
      },

      toggleAiEnabled: () =>
        set((s) => {
          const next = !s.aiEnabled;
          return {
            aiEnabled: next,
            // When AI is turned off, switch 'auto' scene capsule cleanly to concrete manual category
            sceneCategory: !next && s.sceneCategory === 'auto' ? s.detectedAutoScene : s.sceneCategory,
            voiceCoachEnabled: next ? s.voiceCoachEnabled : false,
          };
        }),

      toggleAutoServo: () =>
        set((s) => ({
          autoServoEnabled: !s.autoServoEnabled,
          manualZoomOverride: false,
        })),

      setSceneCategory: (cat) =>
        set((s) => {
          // Auto-enable perspective grid for architecture, lens lock for food/macro
          const concrete = cat === 'auto' ? s.detectedAutoScene : cat;
          return {
            sceneCategory: cat,
            lockPhysicalLens:
              concrete === 'food_stilllife' || concrete === 'pet_macro' ? true : s.lockPhysicalLens,
            gridType:
              concrete === 'architecture_landscape' && s.gridType === 'thirds'
                ? 'perspective_arch'
                : s.gridType,
          };
        }),

      setDetectedAutoScene: (cat) => set({ detectedAutoScene: cat }),

      setAspectRatio: (ratio) => {
        if (get().friendLockActive) return;
        set({ aspectRatio: ratio });
      },

      toggleFacing: () => {
        const s = get();
        if (s.friendLockActive) return;
        const nextFacing = s.facing === 'back' ? 'front' : 'back';
        set({
          facing: nextFacing,
          opticalZoom: 1,
          // In Selfie mode, flipping to rear camera automatically enables offline voice navigation!
          voiceCoachEnabled:
            s.mainMode === 'selfie' && nextFacing === 'back' && s.aiEnabled
              ? true
              : s.voiceCoachEnabled,
          selfieFillColor: nextFacing === 'back' ? 'off' : s.selfieFillColor,
        });
      },

      setOpticalZoom: (zoom, isManualUserAction = true) => {
        if (get().friendLockActive && isManualUserAction) return;
        set((s) => ({
          opticalZoom: Number(zoom.toFixed(1)),
          manualZoomOverride: isManualUserAction ? true : s.manualZoomOverride,
        }));
      },

      resetManualZoomOverride: () => set({ manualZoomOverride: false }),

      setEvBias: (ev) => set({ evBias: Math.max(-2, Math.min(2, Number(ev.toFixed(1)))) }),

      cycleFlashMode: () =>
        set((s) => ({
          flashMode: s.flashMode === 'off' ? 'auto' : s.flashMode === 'auto' ? 'on' : 'off',
        })),

      cycleTimer: () =>
        set((s) => ({
          timerSeconds: s.timerSeconds === 0 ? 3 : s.timerSeconds === 3 ? 10 : 0,
        })),

      toggleLockPhysicalLens: () => set((s) => ({ lockPhysicalLens: !s.lockPhysicalLens })),

      toggleAutoStraighten: () => set((s) => ({ autoStraightenEnabled: !s.autoStraightenEnabled })),

      selectRecipe: (recipe) => {
        if (get().friendLockActive) return;
        if (!recipe) {
          set({ activeRecipeId: null });
          return;
        }
        set((s) => ({
          activeRecipeId: recipe.id,
          importedReference: recipe.referenceImageUri
            ? {
                uri: recipe.referenceImageUri,
                naturalWidth: 1200,
                naturalHeight: 1600,
                detectedAspectRatio: recipe.aspectRatio,
                opacity: 0.45,
                overlayMode: recipe.overlayMode,
                edgeDetailLevel: recipe.edgeDetailLevel ?? 0.5,
                scale: 1,
                translateX: 0,
                translateY: 0,
                mirrored: false,
              }
            : null,
          aspectRatio: recipe.aspectRatio,
          opticalZoom: recipe.recommendedZoom,
          manualZoomOverride: false,
          lockPhysicalLens: recipe.lockPhysicalLens,
          activeFilterId: recipe.filmFilterId ?? s.activeFilterId,
          sceneCategory: s.aiEnabled && s.sceneCategory === 'auto' ? 'auto' : recipe.category,
          detectedAutoScene: recipe.category,
        }));
      },

      setImportedReference: (payload) => {
        if (!payload) {
          set({ importedReference: null });
          return;
        }
        // Anti-stretch safeguard: automatically detect closest native frame aspect ratio!
        const matchedRatio = detectClosestAspectRatio(payload.width, payload.height);
        const currentScene =
          get().sceneCategory === 'auto' ? get().detectedAutoScene : get().sceneCategory;
        const defaultOverlay: ReferenceOverlayMode = !get().aiEnabled
          ? 'onion_skin'
          : currentScene === 'architecture_landscape'
          ? 'structure_edges'
          : 'subject_contour';

        set({
          activeRecipeId: null,
          aspectRatio: matchedRatio,
          importedReference: {
            uri: payload.uri,
            naturalWidth: payload.width,
            naturalHeight: payload.height,
            detectedAspectRatio: matchedRatio,
            opacity: 0.48,
            overlayMode: defaultOverlay,
            edgeDetailLevel: 0.6,
            scale: 1,
            translateX: 0,
            translateY: 0,
            mirrored: false,
          },
        });
      },

      updateReferenceOverlay: (patch) =>
        set((s) => ({
          importedReference: s.importedReference ? { ...s.importedReference, ...patch } : null,
        })),

      toggleFriendLock: () => set((s) => ({ friendLockActive: !s.friendLockActive })),

      setSelfieFillColor: (color) => set({ selfieFillColor: color }),
      toggleEyeGazeGuide: () => set((s) => ({ eyeGazeGuideEnabled: !s.eyeGazeGuideEnabled })),
      togglePalmGestureShutter: () =>
        set((s) => ({ palmGestureShutterEnabled: !s.palmGestureShutterEnabled })),
      toggleVoiceCoach: () => set((s) => ({ voiceCoachEnabled: !s.voiceCoachEnabled })),

      setGridType: (grid) => set({ gridType: grid }),
      cycleSpiralOrientation: () =>
        set((s) => ({ spiralOrientation: ((s.spiralOrientation + 1) % 4) as SpiralOrientation })),
      toggleLevel: () => set((s) => ({ levelEnabled: !s.levelEnabled })),
      toggleFocusPeaking: () => set((s) => ({ focusPeakingEnabled: !s.focusPeakingEnabled })),
      setPeakingColor: (color) => set({ peakingColor: color }),
      toggleZebra: () => set((s) => ({ zebraEnabled: !s.zebraEnabled })),
      toggleZebraThreshold: () =>
        set((s) => ({ zebraThreshold: s.zebraThreshold === 95 ? 70 : 95 })),
      toggleHistogram: () => set((s) => ({ histogramEnabled: !s.histogramEnabled })),
      updateProParams: (patch) =>
        set((s) => ({
          proParams: { ...s.proParams, ...patch },
        })),

      setActiveFilter: (id) => set({ activeFilterId: id }),
      setFilterIntensity: (val) => set({ filterIntensity: Math.max(0, Math.min(1, val)) }),

      incrementQueue: () => set((s) => ({ processingQueueCount: s.processingQueueCount + 1 })),

      decrementQueueAndAddShot: (shot) =>
        set((s) => ({
          processingQueueCount: Math.max(0, s.processingQueueCount - 1),
          recentShots: [shot, ...s.recentShots].slice(0, 20),
        })),

      saveCurrentAsCustomRecipe: (title, currentPitchDeg) => {
        const s = get();
        const concreteCategory =
          s.sceneCategory === 'auto' ? s.detectedAutoScene : s.sceneCategory;
        const newRecipe: ShotRecipe = {
          id: `custom_${Date.now()}`,
          title: title.trim() || `我的机位配方 #${s.customRecipes.length + 1}`,
          tip: `焦段 ${s.opticalZoom}x · 俯仰 ${currentPitchDeg >= 0 ? '+' : ''}${Math.round(
            currentPitchDeg
          )}°`,
          category: concreteCategory,
          aspectRatio: s.aspectRatio,
          overlayMode: s.importedReference?.overlayMode ?? 'onion_skin',
          edgeDetailLevel: s.importedReference?.edgeDetailLevel ?? 0.5,
          referenceImageUri: s.importedReference?.uri,
          recommendedZoom: s.opticalZoom,
          lockPhysicalLens: s.lockPhysicalLens,
          targetPitchDeg: Math.round(currentPitchDeg),
          filmFilterId: s.activeFilterId,
          isBuiltIn: false,
          createdAt: Date.now(),
        };
        set({
          customRecipes: [newRecipe, ...s.customRecipes],
          activeRecipeId: newRecipe.id,
        });
        return newRecipe;
      },

      deleteCustomRecipe: (id) =>
        set((s) => ({
          customRecipes: s.customRecipes.filter((r) => r.id !== id),
          activeRecipeId: s.activeRecipeId === id ? null : s.activeRecipeId,
        })),

      importCustomRecipesJson: (recipes) =>
        set((s) => {
          const existingIds = new Set(s.customRecipes.map((r) => r.id));
          const fresh = recipes.filter((r) => r && r.id && !existingIds.has(r.id));
          return { customRecipes: [...fresh, ...s.customRecipes] };
        }),
    }),
    {
      name: 'framemate-camera-storage-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        aiEnabled: state.aiEnabled,
        autoServoEnabled: state.autoServoEnabled,
        aspectRatio: state.aspectRatio,
        gridType: state.gridType,
        levelEnabled: state.levelEnabled,
        autoStraightenEnabled: state.autoStraightenEnabled,
        activeFilterId: state.activeFilterId,
        filterIntensity: state.filterIntensity,
        customRecipes: state.customRecipes,
      }),
    }
  )
);
