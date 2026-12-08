import { AspectRatioOption, ConcreteSceneCategory, ReferenceOverlayMode, ShotRecipe } from '../types/camera';

const VALID_CATEGORIES = new Set<ConcreteSceneCategory>([
  'portrait',
  'architecture_landscape',
  'food_stilllife',
  'pet_macro',
]);

const VALID_RATIOS = new Set<AspectRatioOption>(['4:3', '1:1', '16:9', '3:2']);

const VALID_OVERLAYS = new Set<ReferenceOverlayMode>([
  'subject_contour',
  'structure_edges',
  'onion_skin',
]);

export interface RecipesBackupEnvelope {
  app: 'FrameMate';
  schemaVersion: 1;
  exportedAt: string;
  recipes: ShotRecipe[];
}

export function serializeRecipesBackup(recipes: ShotRecipe[]): string {
  const envelope: RecipesBackupEnvelope = {
    app: 'FrameMate',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    recipes: Array.isArray(recipes) ? recipes : [],
  };
  return JSON.stringify(envelope, null, 2);
}

function isValidShotRecipe(item: unknown): item is ShotRecipe {
  if (!item || typeof item !== 'object') return false;
  const r = item as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    r.id.trim().length > 0 &&
    typeof r.title === 'string' &&
    r.title.trim().length > 0 &&
    typeof r.category === 'string' &&
    VALID_CATEGORIES.has(r.category as ConcreteSceneCategory) &&
    typeof r.aspectRatio === 'string' &&
    VALID_RATIOS.has(r.aspectRatio as AspectRatioOption) &&
    typeof r.overlayMode === 'string' &&
    VALID_OVERLAYS.has(r.overlayMode as ReferenceOverlayMode) &&
    typeof r.recommendedZoom === 'number' &&
    Number.isFinite(r.recommendedZoom) &&
    r.recommendedZoom >= 0.5 &&
    r.recommendedZoom <= 10 &&
    typeof r.lockPhysicalLens === 'boolean' &&
    typeof r.createdAt === 'number' &&
    Number.isFinite(r.createdAt)
  );
}

/**
 * Safely parses and validates a user-imported `.json` recipe backup file,
 * filtering out corrupted entries and never throwing uncaught exceptions.
 */
export function parseAndValidateRecipesBackup(
  rawJson: string
): { ok: true; recipes: ShotRecipe[] } | { ok: false; error: string } {
  if (typeof rawJson !== 'string' || rawJson.trim().length === 0) {
    return { ok: false, error: '备份文件内容为空' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: '备份文件不是合法的 JSON 格式' };
  }

  const candidateList: unknown[] | null = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as Record<string, unknown>).recipes)
    ? ((parsed as Record<string, unknown>).recipes as unknown[])
    : null;

  if (!candidateList) {
    return { ok: false, error: '未找到有效的机位配方列表字段 (recipes)' };
  }

  const validRecipes = candidateList.filter(isValidShotRecipe).map((r) => ({
    ...r,
    tip: typeof r.tip === 'string' ? r.tip : '',
    isBuiltIn: false,
  }));

  if (candidateList.length > 0 && validRecipes.length === 0) {
    return { ok: false, error: '备份文件中的配方数据字段残缺或已损坏' };
  }

  return { ok: true, recipes: validRecipes };
}

/**
 * Idempotently merges imported recipes into existing custom recipes without duplicate IDs.
 */
export function mergeRecipesIdempotent(
  existing: ShotRecipe[],
  incoming: ShotRecipe[]
): ShotRecipe[] {
  const seen = new Set(existing.map((r) => r.id));
  const fresh: ShotRecipe[] = [];
  for (const item of incoming) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      fresh.push(item);
    }
  }
  return [...fresh, ...existing];
}
