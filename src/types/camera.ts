export type CameraMainMode = 'coach' | 'selfie' | 'pro';

export type SceneCategory =
  | 'auto'
  | 'portrait'
  | 'architecture_landscape'
  | 'food_stilllife'
  | 'pet_macro';

export type ConcreteSceneCategory = Exclude<SceneCategory, 'auto'>;

export type AspectRatioOption = '4:3' | '1:1' | '16:9' | '3:2';

export type GridOverlayType =
  | 'none'
  | 'thirds'
  | 'golden_spiral'
  | 'diagonal'
  | 'perspective_arch'
  | 'ruler';

export type SpiralOrientation = 0 | 1 | 2 | 3;

export type SelfieFillColor = 'off' | 'cool_white' | 'warm_sunset' | 'peach_pink';

export type ReferenceOverlayMode = 'subject_contour' | 'structure_edges' | 'onion_skin';

export type PeakingColor = '#FF3B30' | '#34C759' | '#FFD60A' | '#0A84FF';

export interface FilmFilterPreset {
  id: string;
  name: string;
  subtitle: string;
  recommendedScene: ConcreteSceneCategory | 'all';
  tintColor: string;
  maxTintAlpha: number;
  contrastBoost: number;
  warmthShift: number;
  mono?: boolean;
}

export interface ImportedReferenceState {
  uri: string;
  naturalWidth: number;
  naturalHeight: number;
  detectedAspectRatio: AspectRatioOption;
  opacity: number;
  overlayMode: ReferenceOverlayMode;
  edgeDetailLevel: number;
  scale: number;
  translateX: number;
  translateY: number;
  mirrored: boolean;
}

export interface ShotRecipe {
  id: string;
  title: string;
  tip: string;
  category: ConcreteSceneCategory;
  aspectRatio: AspectRatioOption;
  overlayMode: ReferenceOverlayMode;
  edgeDetailLevel?: number;
  referenceImageUri?: string;
  svgTemplateId?: string;
  recommendedZoom: number; // 0.5 | 1 | 2 | 3
  targetSubjectScaleRatio?: number;
  lockPhysicalLens: boolean;
  targetPitchDeg?: number; // e.g., +15 arch up, -45 food hero, -88 flat-lay, +5 leg-lengthening
  filmFilterId?: string;
  isBuiltIn?: boolean;
  createdAt: number;
}

export interface CapturedShotRecord {
  id: string;
  uri: string;
  savedToLibrary: boolean;
  timestamp: number;
  aspectRatio: AspectRatioOption;
  zoomLabel: string;
  rollAtCaptureDeg: number;
  pitchAtCaptureDeg: number;
  autoStraightenedDeg: number;
  filmFilterId: string;
  referenceUri?: string;
  svgTemplateId?: string;
  recipeTitle?: string;
  exifSummary: string;
}

export interface ProManualParams {
  mfDistance: number; // 0.0 (macro) ~ 1.0 (infinity)
  isDraggingMF: boolean;
  iso: number; // 50 ~ 3200
  shutterSpeed: string; // 'Auto' | '1/2000' | '1/500' | '1/125' | '1/60' | '1/15'
  wbKelvin: number; // 2800 ~ 7500
}
