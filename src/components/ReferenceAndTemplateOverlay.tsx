import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { ImportedReferenceState, ShotRecipe } from '../types/camera';
import { SvgTemplateArtwork } from './SvgTemplateArtwork';

interface ReferenceAndTemplateOverlayProps {
  activeRecipe: ShotRecipe | null;
  importedReference: ImportedReferenceState | null;
  isPoseAndAngleAligned: boolean;
  isNearAligned: boolean;
  friendLockActive: boolean;
}

export const ReferenceAndTemplateOverlay: React.FC<ReferenceAndTemplateOverlayProps> = ({
  activeRecipe,
  importedReference,
  isPoseAndAngleAligned,
  isNearAligned,
  friendLockActive,
}) => {
  const dynamicStroke = isPoseAndAngleAligned
    ? '#34C759' // Emerald Green when aligned!
    : isNearAligned
    ? '#FFD60A' // Amber when close
    : '#E2F6FF'; // Crisp Ice Cyan default

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {/* 1. Imported Album Reference Photo (100% Aspect-Ratio-Safe 'contain', NEVER stretched!) */}
      {importedReference && (
        <View style={styles.centerFill}>
          <Image
            source={{ uri: importedReference.uri }}
            resizeMode="contain"
            style={[
              styles.refImage,
              {
                opacity:
                  importedReference.overlayMode === 'onion_skin'
                    ? importedReference.opacity
                    : importedReference.opacity * 0.72,
                transform: [
                  { scaleX: (importedReference.mirrored ? -1 : 1) * importedReference.scale },
                  { scaleY: importedReference.scale },
                  { translateX: importedReference.translateX },
                  { translateY: importedReference.translateY },
                ],
              },
              importedReference.overlayMode === 'structure_edges' && styles.edgeStyleHint,
            ]}
          />

          {/* Neon Contour / Structural Alignment Frame Indicator */}
          {importedReference.overlayMode !== 'onion_skin' && (
            <View
              style={[
                styles.contourFrameBadge,
                { borderColor: dynamicStroke },
              ]}
            >
              <Text style={[styles.contourBadgeText, { color: dynamicStroke }]}>
                {importedReference.overlayMode === 'structure_edges'
                  ? '建筑几何透视对齐模式'
                  : '主体发光轮廓对齐模式'}
              </Text>
            </View>
          )}
        </View>
      )}

      {/* 2. Built-in Vector Composition Silhouette / Guide */}
      {!importedReference && activeRecipe?.svgTemplateId && (
        <View style={StyleSheet.absoluteFill}>
          <SvgTemplateArtwork
            templateId={activeRecipe.svgTemplateId}
            strokeColor={dynamicStroke}
            opacity={friendLockActive ? 0.95 : 0.82}
          />
        </View>
      )}

      {/* 3. Friend-Lock Foolproof Bullseye Ring ("帮拍防误触锁定" 极简瞄准环) */}
      {friendLockActive && (
        <View style={styles.friendLockContainer}>
          <View
            style={[
              styles.friendBullseye,
              {
                borderColor: isPoseAndAngleAligned ? '#34C759' : 'rgba(255, 214, 10, 0.85)',
                backgroundColor: isPoseAndAngleAligned
                  ? 'rgba(52, 199, 89, 0.12)'
                  : 'transparent',
              },
            ]}
          />
          <View
            style={[
              styles.friendHintPill,
              {
                backgroundColor: isPoseAndAngleAligned
                  ? 'rgba(52, 199, 89, 0.92)'
                  : 'rgba(20, 20, 24, 0.82)',
              },
            ]}
          >
            <Text style={styles.friendHintText}>
              {isPoseAndAngleAligned
                ? '构图与角度已完美对齐 · 请按快门！'
                : '帮拍锁定中：请移动手机直到框线变绿'}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  centerFill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  refImage: {
    width: '100%',
    height: '100%',
  },
  edgeStyleHint: {
    tintColor: undefined,
  },
  contourFrameBadge: {
    position: 'absolute',
    top: 12,
    alignSelf: 'center',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  contourBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  friendLockContainer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  friendBullseye: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 2.5,
    borderStyle: 'dashed',
  },
  friendHintPill: {
    position: 'absolute',
    bottom: 18,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  friendHintText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
