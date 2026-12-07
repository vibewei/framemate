import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BUILT_IN_RECIPES, FILM_FILTERS } from '../templates/builtInTemplates';
import { useCameraStore } from '../store/useCameraStore';
import {
  ConcreteSceneCategory,
  GridOverlayType,
  PeakingColor,
  ReferenceOverlayMode,
  ShotRecipe,
} from '../types/camera';

export type DrawerPanelType = 'none' | 'templates' | 'filters' | 'pro_controls';

interface TemplateAndFilterDrawerProps {
  activePanel: DrawerPanelType;
  currentPitchDeg: number;
  onClose: () => void;
  onPickReferenceFromAlbum: () => void;
  onExportRecipesBackup: () => void;
}

const CATEGORY_TABS: { key: ConcreteSceneCategory | 'custom'; label: string }[] = [
  { key: 'portrait', label: '人像打卡' },
  { key: 'architecture_landscape', label: '风光建筑' },
  { key: 'food_stilllife', label: '美食静物' },
  { key: 'pet_macro', label: '宠物微距' },
  { key: 'custom', label: '我的收藏' },
];

const GRID_OPTIONS: { key: GridOverlayType; label: string }[] = [
  { key: 'thirds', label: '九宫格' },
  { key: 'golden_spiral', label: '黄金螺旋' },
  { key: 'perspective_arch', label: '建筑透视' },
  { key: 'diagonal', label: '对角三角' },
  { key: 'ruler', label: '网格标尺' },
  { key: 'none', label: '无网格' },
];

const PEAKING_COLORS: { color: PeakingColor; label: string }[] = [
  { color: '#34C759', label: '翠绿' },
  { color: '#FF3B30', label: '荧光红' },
  { color: '#FFD60A', label: '明黄' },
  { color: '#0A84FF', label: '电光蓝' },
];

export const TemplateAndFilterDrawer: React.FC<TemplateAndFilterDrawerProps> = ({
  activePanel,
  currentPitchDeg,
  onClose,
  onPickReferenceFromAlbum,
  onExportRecipesBackup,
}) => {
  const store = useCameraStore();
  const [selectedCat, setSelectedCat] = useState<ConcreteSceneCategory | 'custom'>('portrait');
  const [recipeNameInput, setRecipeNameInput] = useState('');
  const [showSaveInput, setShowSaveInput] = useState(false);

  if (activePanel === 'none') return null;

  const filteredRecipes: ShotRecipe[] =
    selectedCat === 'custom'
      ? store.customRecipes
      : BUILT_IN_RECIPES.filter((r) => r.category === selectedCat);

  const handleSaveRecipe = () => {
    store.saveCurrentAsCustomRecipe(recipeNameInput, currentPitchDeg);
    setRecipeNameInput('');
    setShowSaveInput(false);
    setSelectedCat('custom');
  };

  return (
    <View style={styles.drawerContainer}>
      {/* Header */}
      <View style={styles.drawerHeader}>
        <Text style={styles.drawerTitle}>
          {activePanel === 'templates'
            ? '全题材构图与参考图叠拍'
            : activePanel === 'filters'
            ? '全题材光学/胶片色彩（不影响原始测光）'
            : 'PRO 专业监看与手动参数'}
        </Text>
        <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Ionicons name="chevron-down-circle" size={24} color="rgba(255,255,255,0.8)" />
        </TouchableOpacity>
      </View>

      {/* PANEL 1: TEMPLATES & REFERENCE OVERLAY */}
      {activePanel === 'templates' && (
        <View>
          {/* Imported Reference Quick Controls */}
          <View style={styles.refActionRow}>
            <TouchableOpacity
              style={styles.importBtn}
              onPress={onPickReferenceFromAlbum}
            >
              <Ionicons name="image-outline" size={16} color="#000" />
              <Text style={styles.importBtnText}>
                {store.importedReference ? '更换同款网图' : '导入相册网图叠拍'}
              </Text>
            </TouchableOpacity>

            {store.importedReference && (
              <>
                <TouchableOpacity
                  style={styles.secondaryActionBtn}
                  onPress={() => setShowSaveInput((v) => !v)}
                >
                  <Ionicons name="bookmark-outline" size={14} color="#FFD60A" />
                  <Text style={styles.secondaryActionText}>存为配方</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.secondaryActionBtn}
                  onPress={() => store.setImportedReference(null)}
                >
                  <Ionicons name="close-circle-outline" size={15} color="#FF453A" />
                  <Text style={[styles.secondaryActionText, { color: '#FF453A' }]}>清除叠图</Text>
                </TouchableOpacity>
              </>
            )}
          </View>

          {/* Save Custom Recipe Input Row */}
          {showSaveInput && (
            <View style={styles.saveInputRow}>
              <TextInput
                value={recipeNameInput}
                onChangeText={setRecipeNameInput}
                placeholder="输入机位名称（如：外滩对称仰拍）"
                placeholderTextColor="rgba(255,255,255,0.4)"
                style={styles.textInput}
              />
              <TouchableOpacity style={styles.confirmSaveBtn} onPress={handleSaveRecipe}>
                <Text style={styles.confirmSaveText}>保存</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Reference Overlay Mode & Opacity Controls when a photo is loaded */}
          {store.importedReference && (
            <View style={styles.refTunerBox}>
              <View style={styles.tunerRow}>
                {(['subject_contour', 'structure_edges', 'onion_skin'] as ReferenceOverlayMode[]).map(
                  (m) => {
                    const active = store.importedReference?.overlayMode === m;
                    const label =
                      m === 'subject_contour'
                        ? '主体轮廓'
                        : m === 'structure_edges'
                        ? '建筑结构线'
                        : '原图半透明';
                    return (
                      <TouchableOpacity
                        key={m}
                        onPress={() => store.updateReferenceOverlay({ overlayMode: m })}
                        style={[styles.modeChip, active && styles.modeChipActive]}
                      >
                        <Text style={[styles.modeChipText, active && styles.modeChipTextActive]}>
                          {label}
                        </Text>
                      </TouchableOpacity>
                    );
                  }
                )}
              </View>

              <View style={styles.tunerRow}>
                <Text style={styles.tunerLabel}>透明度</Text>
                {[0.25, 0.48, 0.72].map((op) => (
                  <TouchableOpacity
                    key={op}
                    onPress={() => store.updateReferenceOverlay({ opacity: op })}
                    style={[
                      styles.smallStepBtn,
                      Math.abs((store.importedReference?.opacity ?? 0.48) - op) < 0.05 &&
                        styles.smallStepBtnActive,
                    ]}
                  >
                    <Text style={styles.smallStepText}>{`${Math.round(op * 100)}%`}</Text>
                  </TouchableOpacity>
                ))}

                <TouchableOpacity
                  onPress={() =>
                    store.updateReferenceOverlay({
                      mirrored: !store.importedReference?.mirrored,
                    })
                  }
                  style={[
                    styles.smallStepBtn,
                    store.importedReference.mirrored && styles.smallStepBtnActive,
                  ]}
                >
                  <Text style={styles.smallStepText}>镜像翻转</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() =>
                    store.updateReferenceOverlay({
                      scale:
                        store.importedReference!.scale >= 1.25
                          ? 0.85
                          : Number((store.importedReference!.scale + 0.15).toFixed(2)),
                    })
                  }
                  style={styles.smallStepBtn}
                >
                  <Text style={styles.smallStepText}>
                    {`缩放 ${Math.round(store.importedReference.scale * 100)}%`}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Category Tabs */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.catScroll}
            contentContainerStyle={styles.catScrollContent}
          >
            {CATEGORY_TABS.map((tab) => {
              const active = selectedCat === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  onPress={() => setSelectedCat(tab.key)}
                  style={[styles.catTab, active && styles.catTabActive]}
                >
                  <Text style={[styles.catTabText, active && styles.catTabTextActive]}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Recipe Cards Carousel */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.recipeList}
          >
            <TouchableOpacity
              onPress={() => store.selectRecipe(null)}
              style={[
                styles.recipeCard,
                !store.activeRecipeId && !store.importedReference && styles.recipeCardActive,
              ]}
            >
              <Text style={styles.recipeCardTitle}>无模板纯净拍</Text>
              <Text style={styles.recipeCardMeta}>仅保留网格与水平仪</Text>
            </TouchableOpacity>

            {filteredRecipes.map((recipe) => {
              const isSelected = store.activeRecipeId === recipe.id;
              return (
                <TouchableOpacity
                  key={recipe.id}
                  onPress={() => store.selectRecipe(recipe)}
                  onLongPress={() => {
                    if (!recipe.isBuiltIn) store.deleteCustomRecipe(recipe.id);
                  }}
                  style={[styles.recipeCard, isSelected && styles.recipeCardActive]}
                >
                  <Text style={styles.recipeCardTitle} numberOfLines={1}>
                    {recipe.title}
                  </Text>
                  <Text style={styles.recipeCardMeta} numberOfLines={1}>
                    {`${recipe.recommendedZoom}x · ${recipe.aspectRatio}${
                      typeof recipe.targetPitchDeg === 'number'
                        ? ` · ${recipe.targetPitchDeg > 0 ? '+' : ''}${recipe.targetPitchDeg}°`
                        : ''
                    }`}
                  </Text>
                </TouchableOpacity>
              );
            })}

            {selectedCat === 'custom' && store.customRecipes.length > 0 && (
              <TouchableOpacity
                onPress={onExportRecipesBackup}
                style={[styles.recipeCard, { borderColor: '#FFD60A' }]}
              >
                <Text style={[styles.recipeCardTitle, { color: '#FFD60A' }]}>导出 JSON 备份</Text>
                <Text style={styles.recipeCardMeta}>防 7 天自签重装丢失</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </View>
      )}

      {/* PANEL 2: 6 ALL-SCENE FILM FILTERS */}
      {activePanel === 'filters' && (
        <View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.recipeList}
          >
            {FILM_FILTERS.map((f) => {
              const active = store.activeFilterId === f.id;
              return (
                <TouchableOpacity
                  key={f.id}
                  onPress={() => store.setActiveFilter(f.id)}
                  style={[styles.filterCard, active && styles.recipeCardActive]}
                >
                  <View
                    style={[
                      styles.filterSwatch,
                      {
                        backgroundColor:
                          f.id === 'native_optical'
                            ? '#3A3A3C'
                            : f.id === 'arch_mono'
                            ? '#8E8E93'
                            : f.tintColor,
                      },
                    ]}
                  />
                  <Text style={styles.recipeCardTitle}>{f.name}</Text>
                  <Text style={styles.recipeCardMeta} numberOfLines={1}>
                    {f.subtitle}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {store.activeFilterId !== 'native_optical' && (
            <View style={[styles.tunerRow, { marginTop: 10 }]}>
              <Text style={styles.tunerLabel}>滤镜浓度</Text>
              {[0.4, 0.75, 1.0].map((val) => (
                <TouchableOpacity
                  key={val}
                  onPress={() => store.setFilterIntensity(val)}
                  style={[
                    styles.smallStepBtn,
                    Math.abs(store.filterIntensity - val) < 0.08 && styles.smallStepBtnActive,
                  ]}
                >
                  <Text style={styles.smallStepText}>{`${Math.round(val * 100)}%`}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      )}

      {/* PANEL 3: PRO MONITORING & MANUAL CAMERA DIALS */}
      {activePanel === 'pro_controls' && (
        <View style={styles.proPanelWrap}>
          {/* Monitoring Switches */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.proSwitchRow}>
            <TouchableOpacity
              onPress={store.toggleHistogram}
              style={[styles.modeChip, store.histogramEnabled && styles.modeChipActive]}
            >
              <Text style={[styles.modeChipText, store.histogramEnabled && styles.modeChipTextActive]}>
                实时直方图
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={store.toggleZebra}
              style={[styles.modeChip, store.zebraEnabled && styles.modeChipActive]}
            >
              <Text style={[styles.modeChipText, store.zebraEnabled && styles.modeChipTextActive]}>
                {`斑马纹 ${store.zebraThreshold}%`}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={store.toggleFocusPeaking}
              style={[styles.modeChip, store.focusPeakingEnabled && styles.modeChipActive]}
            >
              <Text style={[styles.modeChipText, store.focusPeakingEnabled && styles.modeChipTextActive]}>
                峰值对焦
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={store.toggleAutoStraighten}
              style={[styles.modeChip, store.autoStraightenEnabled && styles.modeChipActive]}
            >
              <Text style={[styles.modeChipText, store.autoStraightenEnabled && styles.modeChipTextActive]}>
                ±4°自动扶正
              </Text>
            </TouchableOpacity>

            {store.focusPeakingEnabled &&
              PEAKING_COLORS.map((p) => (
                <TouchableOpacity
                  key={p.color}
                  onPress={() => store.setPeakingColor(p.color)}
                  style={[
                    styles.colorDotBtn,
                    { backgroundColor: p.color },
                    store.peakingColor === p.color && styles.colorDotSelected,
                  ]}
                />
              ))}
          </ScrollView>

          {/* Grid Selector */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.proSwitchRow}>
            {GRID_OPTIONS.map((g) => {
              const active = store.gridType === g.key;
              return (
                <TouchableOpacity
                  key={g.key}
                  onPress={() => {
                    if (active && g.key === 'golden_spiral') {
                      store.cycleSpiralOrientation();
                    } else {
                      store.setGridType(g.key);
                    }
                  }}
                  style={[styles.smallStepBtn, active && styles.smallStepBtnActive]}
                >
                  <Text style={styles.smallStepText}>
                    {g.key === 'golden_spiral' && active
                      ? `黄金螺旋 ↻${store.spiralOrientation + 1}`
                      : g.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Manual MF (auto-wakes Focus Peaking!), ISO, Shutter, WB */}
          <View style={styles.manualDialGrid}>
            <View style={styles.dialRow}>
              <Text style={styles.tunerLabel}>MF 手动对焦 (联动峰值)</Text>
              {[0.1, 0.35, 0.65, 1.0].map((d) => (
                <TouchableOpacity
                  key={d}
                  onPressIn={() => store.updateProParams({ mfDistance: d, isDraggingMF: true })}
                  onPressOut={() =>
                    setTimeout(() => store.updateProParams({ isDraggingMF: false }), 750)
                  }
                  style={[
                    styles.smallStepBtn,
                    Math.abs(store.proParams.mfDistance - d) < 0.1 && styles.smallStepBtnActive,
                  ]}
                >
                  <Text style={styles.smallStepText}>
                    {d <= 0.15 ? '微距' : d >= 0.95 ? '无限远' : `${Math.round(d * 100)}%`}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.dialRow}>
              <Text style={styles.tunerLabel}>ISO / 快门 / 色温</Text>
              {[100, 400, 1600].map((iso) => (
                <TouchableOpacity
                  key={iso}
                  onPress={() => store.updateProParams({ iso })}
                  style={[
                    styles.smallStepBtn,
                    store.proParams.iso === iso && styles.smallStepBtnActive,
                  ]}
                >
                  <Text style={styles.smallStepText}>{`ISO ${iso}`}</Text>
                </TouchableOpacity>
              ))}
              {['Auto', '1/500', '1/60'].map((sh) => (
                <TouchableOpacity
                  key={sh}
                  onPress={() => store.updateProParams({ shutterSpeed: sh })}
                  style={[
                    styles.smallStepBtn,
                    store.proParams.shutterSpeed === sh && styles.smallStepBtnActive,
                  ]}
                >
                  <Text style={styles.smallStepText}>{sh}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  drawerContainer: {
    backgroundColor: 'rgba(18, 18, 22, 0.94)',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 12,
    borderTopWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  drawerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  drawerTitle: {
    color: '#F2F2F7',
    fontSize: 13,
    fontWeight: '700',
  },
  refActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  importBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFD60A',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    gap: 5,
  },
  importBtnText: {
    color: '#000',
    fontSize: 12,
    fontWeight: '700',
  },
  secondaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    gap: 4,
  },
  secondaryActionText: {
    color: '#FFD60A',
    fontSize: 11,
    fontWeight: '600',
  },
  saveInputRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  textInput: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    color: '#FFF',
    fontSize: 12,
  },
  confirmSaveBtn: {
    backgroundColor: '#34C759',
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: 10,
  },
  confirmSaveText: {
    color: '#000',
    fontSize: 12,
    fontWeight: '700',
  },
  refTunerBox: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 12,
    padding: 8,
    marginBottom: 8,
    gap: 6,
  },
  tunerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  tunerLabel: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 11,
    marginRight: 4,
  },
  modeChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  modeChipActive: {
    backgroundColor: '#34C759',
  },
  modeChipText: {
    color: '#E5E5EA',
    fontSize: 11,
    fontWeight: '600',
  },
  modeChipTextActive: {
    color: '#000000',
    fontWeight: '700',
  },
  smallStepBtn: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  smallStepBtnActive: {
    backgroundColor: 'rgba(255, 214, 10, 0.28)',
    borderWidth: 1,
    borderColor: '#FFD60A',
  },
  smallStepText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '600',
  },
  catScroll: {
    marginBottom: 8,
  },
  catScrollContent: {
    gap: 6,
  },
  catTab: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  catTabActive: {
    backgroundColor: '#FFFFFF',
  },
  catTabText: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 12,
    fontWeight: '600',
  },
  catTabTextActive: {
    color: '#000000',
    fontWeight: '700',
  },
  recipeList: {
    gap: 8,
    paddingVertical: 2,
  },
  recipeCard: {
    width: 124,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  recipeCardActive: {
    borderColor: '#34C759',
    backgroundColor: 'rgba(52, 199, 89, 0.16)',
  },
  recipeCardTitle: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 3,
  },
  recipeCardMeta: {
    color: 'rgba(255,255,255,0.58)',
    fontSize: 10,
  },
  filterCard: {
    width: 104,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    padding: 9,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
  },
  filterSwatch: {
    width: 26,
    height: 26,
    borderRadius: 13,
    marginBottom: 6,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  proPanelWrap: {
    gap: 8,
  },
  proSwitchRow: {
    gap: 7,
    alignItems: 'center',
  },
  colorDotBtn: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  colorDotSelected: {
    borderWidth: 2.5,
    borderColor: '#FFF',
  },
  manualDialGrid: {
    gap: 6,
    marginTop: 2,
  },
  dialRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
});
