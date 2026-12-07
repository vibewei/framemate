import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  GestureResponderEvent,
  Image,
  LayoutChangeEvent,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library';
import * as Speech from 'expo-speech';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import {
  opticalZoomToNormalized,
  useCameraStore,
} from '../store/useCameraStore';
import {
  BUILT_IN_RECIPES,
  FILM_FILTERS,
  SCENE_LABELS,
} from '../templates/builtInTemplates';
import { useImuOrientation } from '../sensors/useImuOrientation';
import { evaluateSceneCoaching } from '../services/sceneCoachEngine';
import { CompositionGridOverlay } from '../components/CompositionGridOverlay';
import { ReferenceAndTemplateOverlay } from '../components/ReferenceAndTemplateOverlay';
import { SelfieAssistOverlay } from '../components/SelfieAssistOverlay';
import { ProMonitorOverlay } from '../components/ProMonitorOverlay';
import {
  DrawerPanelType,
  TemplateAndFilterDrawer,
} from '../components/TemplateAndFilterDrawer';
import { PostShotCompareModal } from '../components/PostShotCompareModal';
import { RotatableIcon } from '../components/RotatableIcon';
import {
  AspectRatioOption,
  CameraMainMode,
  SceneCategory,
  SelfieFillColor,
} from '../types/camera';

const ASPECT_RATIO_NUMBERS: Record<AspectRatioOption, number> = {
  '4:3': 3 / 4, // width / height in portrait container
  '1:1': 1,
  '3:2': 2 / 3,
  '16:9': 9 / 16,
};

const FOCAL_STEPS: { zoom: number; mm: string }[] = [
  { zoom: 0.5, mm: '13mm' },
  { zoom: 1, mm: '24mm' },
  { zoom: 2, mm: '48mm' },
  { zoom: 3, mm: '77mm' },
];

export const CameraScreen: React.FC = () => {
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [mediaPermission, requestMediaPermission] = MediaLibrary.usePermissions();

  const store = useCameraStore();
  const imu = useImuOrientation(true);

  const cameraRef = useRef<CameraView | null>(null);
  const shutterFlashAnim = useRef(new Animated.Value(0)).current;
  const lastSpokenHintRef = useRef<{ text: string; time: number }>({ text: '', time: 0 });
  const pinchStartDistanceRef = useRef<number | null>(null);
  const pinchStartZoomRef = useRef<number>(1);

  const [stageBounds, setStageBounds] = useState({ width: 360, height: 480 });
  const [drawerPanel, setDrawerPanel] = useState<DrawerPanelType>('none');
  const [compareVisible, setCompareVisible] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);

  // Lookup active recipe & active film filter
  const activeRecipe = useMemo(() => {
    if (!store.activeRecipeId) return null;
    return (
      BUILT_IN_RECIPES.find((r) => r.id === store.activeRecipeId) ||
      store.customRecipes.find((r) => r.id === store.activeRecipeId) ||
      null
    );
  }, [store.activeRecipeId, store.customRecipes]);

  const activeFilmFilter = useMemo(
    () => FILM_FILTERS.find((f) => f.id === store.activeFilterId) ?? FILM_FILTERS[0],
    [store.activeFilterId]
  );

  // Evaluate scene coaching & auto-servo targets (0-AI overhead when `store.aiEnabled === false`!)
  const coaching = useMemo(
    () =>
      evaluateSceneCoaching({
        aiEnabled: store.aiEnabled,
        autoServoEnabled: store.autoServoEnabled,
        manualZoomOverride: store.manualZoomOverride,
        sceneCategory: store.sceneCategory,
        detectedAutoScene: store.detectedAutoScene,
        activeRecipe,
        hasImportedRef: Boolean(store.importedReference),
        currentZoom: store.opticalZoom,
        currentEv: store.evBias,
        imu,
      }),
    [
      store.aiEnabled,
      store.autoServoEnabled,
      store.manualZoomOverride,
      store.sceneCategory,
      store.detectedAutoScene,
      activeRecipe,
      store.importedReference,
      store.opticalZoom,
      store.evBias,
      imu,
    ]
  );

  // Smooth Hardware Auto-Zoom Servo (yields immediately if user pinches or taps manual zoom!)
  useEffect(() => {
    if (
      store.mainMode === 'pro' ||
      !store.aiEnabled ||
      !store.autoServoEnabled ||
      store.manualZoomOverride ||
      coaching.targetAutoZoom === null
    ) {
      return;
    }
    const timer = setTimeout(() => {
      store.setOpticalZoom(coaching.targetAutoZoom!, false);
    }, 450);
    return () => clearTimeout(timer);
  }, [
    coaching.targetAutoZoom,
    store.mainMode,
    store.aiEnabled,
    store.autoServoEnabled,
    store.manualZoomOverride,
  ]);

  // Offline iOS TTS Voice Navigation (only when `aiEnabled && voiceCoachEnabled`, throttled to 5.5s)
  useEffect(() => {
    if (!store.aiEnabled || !store.voiceCoachEnabled) return;
    const now = Date.now();
    const cleanText = coaching.headlineHint.replace(/[^\u4e00-\u9fa5a-zA-Z0-9°+-]/g, '');
    if (
      cleanText &&
      (cleanText !== lastSpokenHintRef.current.text ||
        now - lastSpokenHintRef.current.time > 7000) &&
      now - lastSpokenHintRef.current.time > 4500
    ) {
      lastSpokenHintRef.current = { text: cleanText, time: now };
      Speech.speak(cleanText, { language: 'zh-CN', rate: 1.06 });
    }
  }, [coaching.headlineHint, store.aiEnabled, store.voiceCoachEnabled]);

  // Compute non-stretched viewfinder frame dimensions matching 4:3 / 1:1 / 3:2 / 16:9
  const frameSize = useMemo(() => {
    const targetWOverH = ASPECT_RATIO_NUMBERS[store.aspectRatio];
    const availW = stageBounds.width;
    const availH = stageBounds.height;
    if (availW / availH > targetWOverH) {
      const h = availH;
      return { width: Math.round(h * targetWOverH), height: Math.round(h) };
    } else {
      const w = availW;
      return { width: Math.round(w), height: Math.round(w / targetWOverH) };
    }
  }, [stageBounds, store.aspectRatio]);

  const handleStageLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0) {
      setStageBounds({ width, height });
    }
  };

  // Pinch-to-Zoom manual override (immediately yields Auto-Zoom Servo!)
  const handleTouchMove = (e: GestureResponderEvent) => {
    if (store.friendLockActive) return;
    const touches = e.nativeEvent.touches;
    if (touches.length === 2) {
      const dx = touches[0].pageX - touches[1].pageX;
      const dy = touches[0].pageY - touches[1].pageY;
      const dist = Math.hypot(dx, dy);
      if (pinchStartDistanceRef.current === null) {
        pinchStartDistanceRef.current = dist;
        pinchStartZoomRef.current = store.opticalZoom;
      } else if (pinchStartDistanceRef.current > 10) {
        const ratio = dist / pinchStartDistanceRef.current;
        const nextZoom = Math.max(0.5, Math.min(5.0, pinchStartZoomRef.current * ratio));
        store.setOpticalZoom(nextZoom, true);
      }
    }
  };

  const handleTouchEnd = () => {
    pinchStartDistanceRef.current = null;
  };

  // Pick Reference Photo from iPhone Album (automatically matches aspect ratio to prevent stretching!)
  const handlePickReference = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 1,
      });
      if (!res.canceled && res.assets[0]) {
        const asset = res.assets[0];
        store.setImportedReference({
          uri: asset.uri,
          width: asset.width || 1200,
          height: asset.height || 1600,
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
    } catch {
      Alert.alert('相册读取失败', '请在系统设置中允许拍搭访问照片以导入参考网图。');
    }
  };

  // Export Custom Shot Recipes to JSON file (immunizes personal templates against 7-day sideload re-installs!)
  const handleExportRecipesBackup = async () => {
    try {
      const jsonPayload = JSON.stringify(
        {
          app: 'FrameMate',
          exportedAt: new Date().toISOString(),
          recipes: store.customRecipes,
        },
        null,
        2
      );
      const backupFile = new File(Paths.cache, 'framemate-recipes-backup.json');
      await backupFile.write(jsonPayload);
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(backupFile.uri, {
          mimeType: 'application/json',
          dialogTitle: '备份拍搭个人机位配方库',
        });
      } else {
        await Share.share({ message: jsonPayload });
      }
    } catch {
      Alert.alert('备份提示', '当前环境暂不支持文件分享。');
    }
  };

  // Zero-Lag Foreground Shutter + Background Async Processing & System Album Direct Save!
  const executeCaptureNow = useCallback(async () => {
    if (!cameraRef.current) return;

    // 1. Instant <30ms haptic & optical shutter blink (allows continuous shooting without spinner freeze!)
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    shutterFlashAnim.setValue(0.75);
    Animated.timing(shutterFlashAnim, {
      toValue: 0,
      duration: 160,
      useNativeDriver: true,
    }).start();

    const snapshotRoll = imu.rollTiltDeg;
    const snapshotPitch = imu.pitchDeg;
    const snapshotZoom = store.opticalZoom;
    const snapshotRatio = store.aspectRatio;
    const snapshotFilter = activeFilmFilter;
    const snapshotRefUri = store.importedReference?.uri;
    const snapshotSvgId = !store.importedReference ? activeRecipe?.svgTemplateId : undefined;
    const snapshotTitle = activeRecipe?.title;
    const shouldAutoStraighten =
      store.autoStraightenEnabled &&
      !imu.isFlatLay &&
      Math.abs(snapshotRoll) >= 0.4 &&
      Math.abs(snapshotRoll) <= 4.0;

    store.incrementQueue();

    // 2. Async background off-thread photo pipeline
    (async () => {
      try {
        const photo = await cameraRef.current?.takePictureAsync({
          quality: 1,
          exif: true,
          mirror: store.facing === 'front' && store.frontMirror,
        });

        if (!photo?.uri) {
          return;
        }

        // Save clean unpolluted photo immediately to iPhone System Photos Library!
        let savedToLibrary = false;
        try {
          let perm = mediaPermission;
          if (!perm?.granted) {
            perm = await requestMediaPermission();
          }
          if (perm?.granted) {
            await MediaLibrary.saveToLibraryAsync(photo.uri);
            savedToLibrary = true;
          }
        } catch {
          savedToLibrary = false;
        }

        // Extract preserved EXIF summary
        const exif = (photo.exif || {}) as Record<string, unknown>;
        const isoText = exif.ISOSpeedRatings ? `ISO ${exif.ISOSpeedRatings}` : `ISO ${store.proParams.iso}`;
        const focalText = `${snapshotZoom}x (${
          FOCAL_STEPS.find((f) => Math.abs(f.zoom - snapshotZoom) < 0.3)?.mm ?? '光学变焦'
        })`;
        const dimText =
          photo.width && photo.height ? `${photo.width}×${photo.height}` : snapshotRatio;
        const exifSummary = `${dimText} · ${focalText} · ${isoText} · 倾角 ${
          snapshotPitch > 0 ? '+' : ''
        }${snapshotPitch}° · 色彩: ${snapshotFilter.name}`;

        store.decrementQueueAndAddShot({
          id: `shot_${Date.now()}`,
          uri: photo.uri,
          savedToLibrary,
          timestamp: Date.now(),
          aspectRatio: snapshotRatio,
          zoomLabel: `${snapshotZoom}x`,
          rollAtCaptureDeg: snapshotRoll,
          pitchAtCaptureDeg: snapshotPitch,
          autoStraightenedDeg: shouldAutoStraighten ? Number((-snapshotRoll).toFixed(1)) : 0,
          filmFilterId: snapshotFilter.id,
          referenceUri: snapshotRefUri,
          svgTemplateId: snapshotSvgId,
          recipeTitle: snapshotTitle,
          exifSummary,
        });
      } catch {
        // Gracefully release queue item on interruption
        useCameraStore.setState((s) => ({
          processingQueueCount: Math.max(0, s.processingQueueCount - 1),
        }));
      }
    })();
  }, [
    imu,
    store,
    activeFilmFilter,
    activeRecipe,
    mediaPermission,
    requestMediaPermission,
    shutterFlashAnim,
  ]);

  const handleShutterPress = (forceCountdownSec?: number) => {
    if (countdown !== null) return;
    const waitSec = typeof forceCountdownSec === 'number' ? forceCountdownSec : store.timerSeconds;
    if (waitSec <= 0) {
      executeCaptureNow();
      return;
    }
    setCountdown(waitSec);
    let current = waitSec;
    const interval = setInterval(() => {
      current -= 1;
      if (current <= 0) {
        clearInterval(interval);
        setCountdown(null);
        executeCaptureNow();
      } else {
        Haptics.selectionAsync().catch(() => {});
        setCountdown(current);
      }
    }, 1000);
  };

  // Permission Onboarding Gate
  if (!cameraPermission) {
    return <View style={styles.blackScreen} />;
  }

  if (!cameraPermission.granted) {
    return (
      <SafeAreaView style={styles.permissionScreen}>
        <Ionicons name="aperture-outline" size={64} color="#FFD60A" />
        <Text style={styles.permTitle}>FrameMate 拍搭 · 全题材辅助相机</Text>
        <Text style={styles.permDesc}>
          开启摄像头权限以体验「人像 · 风光建筑 · 美食静物 · 宠物微距」实时构图导拍、防拉伸网图叠拍与 6 轴电子水平仪。所有识别均在手机本地离线完成，永久零费用。
        </Text>
        <TouchableOpacity style={styles.permButton} onPress={requestCameraPermission}>
          <Text style={styles.permButtonText}>开启相机取景器</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const cycleAspectRatio = () => {
    if (store.friendLockActive) return;
    const order: AspectRatioOption[] = ['4:3', '1:1', '3:2', '16:9'];
    const next = order[(order.indexOf(store.aspectRatio) + 1) % order.length];
    store.setAspectRatio(next);
  };

  const cycleSelfieFill = () => {
    const order: SelfieFillColor[] = ['off', 'cool_white', 'warm_sunset', 'peach_pink'];
    const next = order[(order.indexOf(store.selfieFillColor) + 1) % order.length];
    store.setSelfieFillColor(next);
  };

  const focusPeakingActive =
    store.focusPeakingEnabled ||
    store.proParams.isDraggingMF ||
    coaching.shouldAutoWakePeaking;

  const latestShot = store.recentShots[0] || null;

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      {/* 1. TOP CONTROL BAR: Plug-in `AI ✨` Switch + Hardware Quick Pills */}
      <View style={styles.topBar}>
        {/* Plug-in `AI ✨` Master Switch (Pure 0-AI Tool Mode <-> Offline Smart AI Boost) */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={store.toggleAiEnabled}
          style={[styles.aiSwitchPill, store.aiEnabled ? styles.aiPillOn : styles.aiPillOff]}
        >
          <Ionicons
            name={store.aiEnabled ? 'sparkles' : 'construct-outline'}
            size={13}
            color={store.aiEnabled ? '#000' : '#E5E5EA'}
          />
          <Text style={[styles.aiSwitchText, store.aiEnabled && styles.aiSwitchTextOn]}>
            {store.aiEnabled ? 'AI 增强 开' : 'AI 关 · 纯工具'}
          </Text>
        </TouchableOpacity>

        {/* Auto-Servo Switch (when AI is on and not in Pro Manual mode) */}
        {store.aiEnabled && store.mainMode !== 'pro' && (
          <TouchableOpacity
            onPress={() => {
              if (store.manualZoomOverride) {
                store.resetManualZoomOverride();
              } else {
                store.toggleAutoServo();
              }
            }}
            style={[
              styles.topIconPill,
              store.autoServoEnabled && !store.manualZoomOverride && styles.servoActivePill,
            ]}
          >
            <Text style={styles.topPillText}>
              {store.manualZoomOverride
                ? '手动接管中 (点此恢复自动)'
                : store.autoServoEnabled
                ? 'AUTO变焦✨'
                : 'AUTO关'}
            </Text>
          </TouchableOpacity>
        )}

        <View style={styles.topRightIcons}>
          <RotatableIcon rotationDeg={imu.uiIconRotationDeg}>
            <TouchableOpacity onPress={cycleAspectRatio} style={styles.topIconPill}>
              <Text style={styles.topPillText}>{store.aspectRatio}</Text>
            </TouchableOpacity>
          </RotatableIcon>

          <RotatableIcon rotationDeg={imu.uiIconRotationDeg}>
            <TouchableOpacity onPress={store.cycleTimer} style={styles.topIconPill}>
              <Text
                style={[
                  styles.topPillText,
                  store.timerSeconds > 0 && { color: '#FFD60A' },
                ]}
              >
                {store.timerSeconds > 0 ? `${store.timerSeconds}s` : '定时'}
              </Text>
            </TouchableOpacity>
          </RotatableIcon>

          <RotatableIcon rotationDeg={imu.uiIconRotationDeg}>
            <TouchableOpacity onPress={store.cycleFlashMode} style={styles.topIconPill}>
              <Ionicons
                name={
                  store.flashMode === 'on'
                    ? 'flash'
                    : store.flashMode === 'auto'
                    ? 'flash-outline'
                    : 'flash-off-outline'
                }
                size={16}
                color={store.flashMode === 'off' ? '#FFF' : '#FFD60A'}
              />
            </TouchableOpacity>
          </RotatableIcon>
        </View>
      </View>

      {/* 2. MULTI-SUBJECT CAPSULE BAR & SMART COACHING PILL */}
      {!store.friendLockActive && (
        <View style={styles.sceneAndHintWrap}>
          <View style={styles.sceneCapsuleBar}>
            {(
              [
                ...(store.aiEnabled ? (['auto'] as SceneCategory[]) : []),
                'portrait',
                'architecture_landscape',
                'food_stilllife',
                'pet_macro',
              ] as SceneCategory[]
            ).map((cat) => {
              const isSelected = store.sceneCategory === cat;
              const info = SCENE_LABELS[cat];
              return (
                <TouchableOpacity
                  key={cat}
                  onPress={() => store.setSceneCategory(cat)}
                  style={[styles.sceneChip, isSelected && styles.sceneChipSelected]}
                >
                  <Text
                    style={[
                      styles.sceneChipText,
                      isSelected && styles.sceneChipTextSelected,
                    ]}
                  >
                    {cat === 'auto'
                      ? `自动(${SCENE_LABELS[coaching.effectiveScene].short.slice(0, 2)})✨`
                      : info.short}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Actionable Real-Time Coaching Banner + One-Tap Smart EV Rescue */}
          <View style={styles.coachHintRow}>
            <View
              style={[
                styles.coachBanner,
                coaching.isPoseAndAngleAligned && styles.coachBannerAligned,
              ]}
            >
              <Text style={styles.coachBannerText} numberOfLines={1}>
                {coaching.headlineHint}
              </Text>
            </View>

            {coaching.evSuggestion !== null && (
              <TouchableOpacity
                onPress={() => store.setEvBias(coaching.evSuggestion!)}
                style={styles.evRescuePill}
              >
                <Text style={styles.evRescueText}>
                  {`一键 ${coaching.evSuggestion > 0 ? '+' : ''}${coaching.evSuggestion} EV`}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* 3. ASPECT-RATIO-MATCHED VIEWFINDER STAGE (Zero Stretch, Supports 2-Finger Pinch Override!) */}
      <View style={styles.stageOuter} onLayout={handleStageLayout}>
        <View
          style={[
            styles.viewfinderBox,
            { width: frameSize.width, height: frameSize.height },
          ]}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
        >
          <CameraView
            ref={cameraRef}
            style={StyleSheet.absoluteFill}
            facing={store.facing}
            zoom={opticalZoomToNormalized(store.opticalZoom)}
            flash={store.flashMode}
            mirror={store.facing === 'front' && store.frontMirror}
          />

          {/* Subtle Optical Film Filter Tint Layer (Visual WYSIWYG Preview, Pre-LUT Histogram intact!) */}
          {activeFilmFilter.id !== 'native_optical' && (
            <View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                {
                  backgroundColor: activeFilmFilter.tintColor,
                  opacity: activeFilmFilter.maxTintAlpha * store.filterIntensity,
                },
              ]}
            />
          )}

          {/* Layer A: Composition Grids + Dynamic IMU Architecture Perspective + 6-Axis Level / Flat-Lay Crosshair */}
          <CompositionGridOverlay
            width={frameSize.width}
            height={frameSize.height}
            gridType={store.gridType}
            spiralOrientation={store.spiralOrientation}
            levelEnabled={store.levelEnabled}
            imu={imu}
            dimmed={
              store.proParams.isDraggingMF ||
              store.friendLockActive ||
              Boolean(store.importedReference)
            }
          />

          {/* Layer B: Anti-Stretch Reference Overlay / 12 All-Scene Vector Templates / Friend-Lock Target */}
          <ReferenceAndTemplateOverlay
            activeRecipe={activeRecipe}
            importedReference={store.importedReference}
            isPoseAndAngleAligned={coaching.isPoseAndAngleAligned}
            isNearAligned={coaching.isNearAligned}
            friendLockActive={store.friendLockActive}
          />

          {/* Layer C: Pro Monitoring (Live Histogram + Zebra + Auto-Linked Focus Peaking) */}
          <ProMonitorOverlay
            histogramEnabled={store.histogramEnabled}
            zebraEnabled={store.zebraEnabled}
            zebraThreshold={store.zebraThreshold}
            focusPeakingActive={focusPeakingActive}
            peakingColor={store.peakingColor}
            evBias={store.evBias}
            mfDistance={store.proParams.mfDistance}
            isDraggingMF={store.proParams.isDraggingMF}
            onToggleZebraThreshold={store.toggleZebraThreshold}
          />

          {/* Layer D: Selfie Soft Light Ring + Dynamic Island Eye-Gaze Focal Dot */}
          <SelfieAssistOverlay
            visible={store.mainMode === 'selfie'}
            facing={store.facing}
            fillColor={store.selfieFillColor}
            eyeGazeEnabled={store.eyeGazeGuideEnabled}
            countdownRemaining={countdown}
          />

          {/* Countdown Big Center Number */}
          {countdown !== null && (
            <View pointerEvents="none" style={styles.countdownOverlay}>
              <Text style={styles.countdownDigit}>{countdown}</Text>
            </View>
          )}

          {/* Zero-Lag Shutter Blink Feedback */}
          <Animated.View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: '#FFFFFF', opacity: shutterFlashAnim },
            ]}
          />
        </View>
      </View>

      {/* 4. COLLAPSIBLE TEMPLATE / FILTER / PRO DRAWER */}
      <TemplateAndFilterDrawer
        activePanel={drawerPanel}
        currentPitchDeg={imu.pitchDeg}
        onClose={() => setDrawerPanel('none')}
        onPickReferenceFromAlbum={handlePickReference}
        onExportRecipesBackup={handleExportRecipesBackup}
      />

      {/* 5. FOCAL LENGTHS + ANTI-MACRO-JUMP LOCK + EV + MODE SPECIFIC QUICK ACTIONS */}
      {drawerPanel === 'none' && (
        <View style={styles.focalAndToolsBar}>
          {/* Optical Focal Multipliers (0.5x / 1x / 2x / 3x) */}
          {store.facing === 'back' && !store.friendLockActive && (
            <View style={styles.focalRow}>
              {FOCAL_STEPS.map((f) => {
                const active = Math.abs(store.opticalZoom - f.zoom) < 0.22;
                return (
                  <RotatableIcon key={f.zoom} rotationDeg={imu.uiIconRotationDeg}>
                    <TouchableOpacity
                      onPress={() => store.setOpticalZoom(f.zoom, true)}
                      style={[styles.focalCircle, active && styles.focalCircleActive]}
                    >
                      <Text style={[styles.focalText, active && styles.focalTextActive]}>
                        {active ? `${store.opticalZoom}x` : `${f.zoom}`}
                      </Text>
                    </TouchableOpacity>
                  </RotatableIcon>
                );
              })}

              {/* Anti-Macro-Jump Physical Lens Lock */}
              <TouchableOpacity
                onPress={store.toggleLockPhysicalLens}
                style={[
                  styles.toolMiniChip,
                  store.lockPhysicalLens && styles.toolMiniChipActive,
                ]}
              >
                <Ionicons
                  name={store.lockPhysicalLens ? 'lock-closed' : 'lock-open-outline'}
                  size={12}
                  color={store.lockPhysicalLens ? '#000' : '#FFF'}
                />
                <Text
                  style={[
                    styles.toolMiniText,
                    store.lockPhysicalLens && { color: '#000', fontWeight: '700' },
                  ]}
                >
                  微距锁
                </Text>
              </TouchableOpacity>

              {/* Quick EV Bias Stepper */}
              <TouchableOpacity
                onPress={() =>
                  store.setEvBias(store.evBias >= 1.0 ? -0.7 : Number((store.evBias + 0.5).toFixed(1)))
                }
                style={styles.toolMiniChip}
              >
                <Ionicons name="sunny-outline" size={13} color="#FFD60A" />
                <Text style={styles.toolMiniText}>
                  {`EV ${store.evBias > 0 ? '+' : ''}${store.evBias}`}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Context Quick Bar: Coach Friend-Lock / Selfie Ring & Palm Trigger / Pro Dials */}
          <View style={styles.quickContextRow}>
            {store.mainMode === 'coach' && (
              <>
                <TouchableOpacity
                  onPress={store.toggleFriendLock}
                  style={[
                    styles.contextBtn,
                    store.friendLockActive && styles.friendLockBtnActive,
                  ]}
                >
                  <Ionicons
                    name={store.friendLockActive ? 'lock-closed' : 'hand-right-outline'}
                    size={14}
                    color={store.friendLockActive ? '#000' : '#FFD60A'}
                  />
                  <Text
                    style={[
                      styles.contextBtnText,
                      store.friendLockActive && { color: '#000', fontWeight: '700' },
                    ]}
                  >
                    {store.friendLockActive ? '已锁定 · 点此解锁机位' : '帮拍防误触锁定'}
                  </Text>
                </TouchableOpacity>

                {!store.friendLockActive && store.aiEnabled && (
                  <TouchableOpacity
                    onPress={store.toggleVoiceCoach}
                    style={[
                      styles.contextBtn,
                      store.voiceCoachEnabled && styles.contextBtnOn,
                    ]}
                  >
                    <Ionicons
                      name={store.voiceCoachEnabled ? 'volume-high' : 'volume-mute-outline'}
                      size={14}
                      color="#FFF"
                    />
                    <Text style={styles.contextBtnText}>语音导拍</Text>
                  </TouchableOpacity>
                )}
              </>
            )}

            {store.mainMode === 'selfie' && (
              <>
                <TouchableOpacity
                  onPress={cycleSelfieFill}
                  style={[
                    styles.contextBtn,
                    store.selfieFillColor !== 'off' && styles.contextBtnOn,
                  ]}
                >
                  <Ionicons name="sunny" size={14} color="#FFD60A" />
                  <Text style={styles.contextBtnText}>
                    {store.selfieFillColor === 'off'
                      ? '柔光补光: 关'
                      : store.selfieFillColor === 'cool_white'
                      ? '柔光: 冷白皮'
                      : store.selfieFillColor === 'warm_sunset'
                      ? '柔光: 暖日落'
                      : '柔光: 蜜桃粉'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => handleShutterPress(3)}
                  style={styles.contextBtn}
                >
                  <Ionicons name="hand-left-outline" size={14} color="#34C759" />
                  <Text style={styles.contextBtnText}>手掌3s自拍</Text>
                </TouchableOpacity>

                {store.facing === 'back' && store.aiEnabled && (
                  <TouchableOpacity
                    onPress={store.toggleVoiceCoach}
                    style={[
                      styles.contextBtn,
                      store.voiceCoachEnabled && styles.contextBtnOn,
                    ]}
                  >
                    <Ionicons name="mic-outline" size={14} color="#FFF" />
                    <Text style={styles.contextBtnText}>后置盲拍语音</Text>
                  </TouchableOpacity>
                )}
              </>
            )}

            {store.mainMode === 'pro' && (
              <TouchableOpacity
                onPress={() => setDrawerPanel('pro_controls')}
                style={[styles.contextBtn, styles.contextBtnOn]}
              >
                <Ionicons name="options-outline" size={14} color="#FFD60A" />
                <Text style={styles.contextBtnText}>
                  {`MF ${(store.proParams.mfDistance * 100).toFixed(0)}% · ISO ${
                    store.proParams.iso
                  } · ${store.proParams.shutterSpeed}`}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* 6. BOTTOM SHUTTER DECK + THREE MAIN PHOTOGRAPHY MODES (`导拍 · 自拍 · 专业`) */}
      <View style={styles.bottomDeck}>
        {/* Main Mode Selector (`导拍 · 自拍 · 专业`) */}
        {!store.friendLockActive && (
          <View style={styles.modeTabsRow}>
            {(
              [
                { key: 'coach', label: '导拍' },
                { key: 'selfie', label: '自拍' },
                { key: 'pro', label: '专业' },
              ] as { key: CameraMainMode; label: string }[]
            ).map((m) => {
              const active = store.mainMode === m.key;
              return (
                <TouchableOpacity
                  key={m.key}
                  onPress={() => {
                    store.setMainMode(m.key);
                    setDrawerPanel('none');
                  }}
                  style={styles.modeTabBtn}
                >
                  <Text style={[styles.modeTabLabel, active && styles.modeTabLabelActive]}>
                    {m.label}
                  </Text>
                  {active && <View style={styles.modeActiveDot} />}
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Shutter Action Row */}
        <View style={styles.shutterRow}>
          {/* Bottom-Left Thumbnail -> Opens `参考图 vs 实拍成片` Side-by-Side / Wipe Comparison! */}
          <TouchableOpacity
            onPress={() => {
              if (latestShot) {
                setCompareVisible(true);
              } else {
                handlePickReference();
              }
            }}
            style={styles.thumbnailBox}
          >
            {latestShot ? (
              <>
                <Image source={{ uri: latestShot.uri }} style={styles.thumbnailImg} />
                <View style={styles.compareCornerBadge}>
                  <Text style={styles.compareCornerText}>对比</Text>
                </View>
              </>
            ) : (
              <Ionicons name="images-outline" size={22} color="rgba(255,255,255,0.75)" />
            )}
            {store.processingQueueCount > 0 && (
              <View style={styles.queueDot}>
                <Text style={styles.queueDotText}>{store.processingQueueCount}</Text>
              </View>
            )}
          </TouchableOpacity>

          {/* Templates / Reference Drawer Button */}
          {!store.friendLockActive && (
            <RotatableIcon rotationDeg={imu.uiIconRotationDeg}>
              <TouchableOpacity
                onPress={() =>
                  setDrawerPanel((p) => (p === 'templates' ? 'none' : 'templates'))
                }
                style={[
                  styles.sideDeckBtn,
                  drawerPanel === 'templates' && styles.sideDeckBtnActive,
                ]}
              >
                <Ionicons name="layers-outline" size={20} color="#FFF" />
                <Text style={styles.sideDeckLabel}>叠图库</Text>
              </TouchableOpacity>
            </RotatableIcon>
          )}

          {/* Primary Optical Shutter Ring (Turns Emerald Green when Aligned!) */}
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => handleShutterPress()}
            style={[
              styles.shutterOuter,
              coaching.isPoseAndAngleAligned && styles.shutterOuterAligned,
            ]}
          >
            <View
              style={[
                styles.shutterInner,
                coaching.isPoseAndAngleAligned && styles.shutterInnerAligned,
              ]}
            />
          </TouchableOpacity>

          {/* Film Filters / Pro Drawer Toggle */}
          {!store.friendLockActive && (
            <RotatableIcon rotationDeg={imu.uiIconRotationDeg}>
              <TouchableOpacity
                onPress={() => {
                  const target: DrawerPanelType =
                    store.mainMode === 'pro' ? 'pro_controls' : 'filters';
                  setDrawerPanel((p) => (p === target ? 'none' : target));
                }}
                style={[
                  styles.sideDeckBtn,
                  (drawerPanel === 'filters' || drawerPanel === 'pro_controls') &&
                    styles.sideDeckBtnActive,
                ]}
              >
                <Ionicons
                  name={
                    store.mainMode === 'pro' ? 'options-outline' : 'color-filter-outline'
                  }
                  size={20}
                  color={store.activeFilterId !== 'native_optical' ? '#FFD60A' : '#FFF'}
                />
                <Text style={styles.sideDeckLabel}>
                  {store.mainMode === 'pro' ? '参数' : '胶片色'}
                </Text>
              </TouchableOpacity>
            </RotatableIcon>
          )}

          {/* Front / Rear Camera Flip */}
          <RotatableIcon rotationDeg={imu.uiIconRotationDeg}>
            <TouchableOpacity
              onPress={store.toggleFacing}
              disabled={store.friendLockActive}
              style={[
                styles.flipBtn,
                store.friendLockActive && { opacity: 0.3 },
              ]}
            >
              <Ionicons name="camera-reverse-outline" size={24} color="#FFF" />
            </TouchableOpacity>
          </RotatableIcon>
        </View>
      </View>

      {/* Post-Shot Reference vs Captured Photo Comparison Modal */}
      <PostShotCompareModal
        visible={compareVisible}
        recentShots={store.recentShots}
        onClose={() => setCompareVisible(false)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000000',
  },
  blackScreen: {
    flex: 1,
    backgroundColor: '#000',
  },
  permissionScreen: {
    flex: 1,
    backgroundColor: '#0A0A0E',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  permTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    marginTop: 18,
    marginBottom: 10,
  },
  permDesc: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    marginBottom: 26,
  },
  permButton: {
    backgroundColor: '#FFD60A',
    paddingHorizontal: 26,
    paddingVertical: 13,
    borderRadius: 24,
  },
  permButtonText: {
    color: '#000000',
    fontSize: 15,
    fontWeight: '800',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  aiSwitchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 5,
  },
  aiPillOn: {
    backgroundColor: '#34C759',
  },
  aiPillOff: {
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  aiSwitchText: {
    color: '#E5E5EA',
    fontSize: 11,
    fontWeight: '700',
  },
  aiSwitchTextOn: {
    color: '#000000',
  },
  topRightIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  topIconPill: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 12,
  },
  servoActivePill: {
    backgroundColor: 'rgba(10, 132, 255, 0.32)',
    borderWidth: 1,
    borderColor: '#0A84FF',
  },
  topPillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  sceneAndHintWrap: {
    paddingHorizontal: 10,
    paddingBottom: 6,
    gap: 5,
  },
  sceneCapsuleBar: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 5,
  },
  sceneChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.09)',
  },
  sceneChipSelected: {
    backgroundColor: '#FFD60A',
  },
  sceneChipText: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 11,
    fontWeight: '600',
  },
  sceneChipTextSelected: {
    color: '#000000',
    fontWeight: '800',
  },
  coachHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  coachBanner: {
    backgroundColor: 'rgba(24, 24, 28, 0.85)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    maxWidth: '78%',
  },
  coachBannerAligned: {
    backgroundColor: 'rgba(52, 199, 89, 0.24)',
    borderColor: '#34C759',
  },
  coachBannerText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  evRescuePill: {
    backgroundColor: '#FFD60A',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
  },
  evRescueText: {
    color: '#000',
    fontSize: 10,
    fontWeight: '800',
  },
  stageOuter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000000',
  },
  viewfinderBox: {
    overflow: 'hidden',
    borderRadius: 14,
    backgroundColor: '#09090B',
  },
  countdownOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.22)',
  },
  countdownDigit: {
    color: '#FFFFFF',
    fontSize: 84,
    fontWeight: '900',
  },
  focalAndToolsBar: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    gap: 6,
  },
  focalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  focalCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  focalCircleActive: {
    backgroundColor: 'rgba(255, 214, 10, 0.24)',
    borderWidth: 1.5,
    borderColor: '#FFD60A',
  },
  focalText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  focalTextActive: {
    color: '#FFD60A',
  },
  toolMiniChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 12,
    gap: 3,
  },
  toolMiniChipActive: {
    backgroundColor: '#FFD60A',
  },
  toolMiniText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
  },
  quickContextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  contextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 14,
    gap: 5,
  },
  contextBtnOn: {
    backgroundColor: 'rgba(52, 199, 89, 0.28)',
    borderWidth: 1,
    borderColor: '#34C759',
  },
  friendLockBtnActive: {
    backgroundColor: '#FFD60A',
    paddingHorizontal: 16,
    paddingVertical: 7,
  },
  contextBtnText: {
    color: '#F2F2F7',
    fontSize: 11,
    fontWeight: '600',
  },
  bottomDeck: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    paddingTop: 2,
    backgroundColor: '#000000',
  },
  modeTabsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 28,
    marginBottom: 10,
  },
  modeTabBtn: {
    alignItems: 'center',
  },
  modeTabLabel: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1,
  },
  modeTabLabelActive: {
    color: '#FFD60A',
  },
  modeActiveDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#FFD60A',
    marginTop: 3,
  },
  shutterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  thumbnailBox: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  thumbnailImg: {
    width: '100%',
    height: '100%',
  },
  compareCornerBadge: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.68)',
    alignItems: 'center',
    paddingVertical: 1,
  },
  compareCornerText: {
    color: '#FFD60A',
    fontSize: 9,
    fontWeight: '700',
  },
  queueDot: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: '#34C759',
    borderRadius: 8,
    paddingHorizontal: 4,
  },
  queueDotText: {
    color: '#000',
    fontSize: 9,
    fontWeight: '800',
  },
  sideDeckBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  sideDeckBtnActive: {
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  sideDeckLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 10,
    marginTop: 2,
    fontWeight: '600',
  },
  shutterOuter: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterOuterAligned: {
    borderColor: '#34C759',
  },
  shutterInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#FFFFFF',
  },
  shutterInnerAligned: {
    backgroundColor: '#34C759',
  },
  flipBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
