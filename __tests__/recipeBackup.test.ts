import {
  mergeRecipesIdempotent,
  parseAndValidateRecipesBackup,
  serializeRecipesBackup,
} from '../src/utils/recipeBackup';
import { ShotRecipe } from '../src/types/camera';

const SAMPLE_RECIPE: ShotRecipe = {
  id: 'custom_101',
  title: '武康路街拍全身显高',
  tip: '2x · +5°',
  category: 'portrait',
  aspectRatio: '4:3',
  overlayMode: 'subject_contour',
  recommendedZoom: 2,
  lockPhysicalLens: false,
  targetPitchDeg: 5,
  filmFilterId: 'clean_portrait',
  createdAt: 1700001234,
};

describe('recipeBackup — JSON Export/Import Resilience & Idempotency', () => {
  it('roundtrips valid ShotRecipe backups losslessly and merges without duplicate IDs', () => {
    const json = serializeRecipesBackup([SAMPLE_RECIPE]);
    const parsed = parseAndValidateRecipesBackup(json);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.recipes).toHaveLength(1);
      expect(parsed.recipes[0].title).toBe('武康路街拍全身显高');

      const mergedOnce = mergeRecipesIdempotent([SAMPLE_RECIPE], parsed.recipes);
      expect(mergedOnce).toHaveLength(1); // idempotent!
    }
  });

  it('gracefully rejects malformed JSON or corrupted recipe records without throwing', () => {
    expect(parseAndValidateRecipesBackup('').ok).toBe(false);
    expect(parseAndValidateRecipesBackup('{bad json').ok).toBe(false);
    expect(
      parseAndValidateRecipesBackup(
        JSON.stringify({ recipes: [{ id: '', category: 'invalid_cat' }] })
      ).ok
    ).toBe(false);
  });
});
