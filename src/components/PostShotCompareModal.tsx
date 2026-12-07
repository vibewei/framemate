import React, { useState } from 'react';
import {
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CapturedShotRecord } from '../types/camera';
import { SvgTemplateArtwork } from './SvgTemplateArtwork';

interface PostShotCompareModalProps {
  visible: boolean;
  recentShots: CapturedShotRecord[];
  onClose: () => void;
}

export const PostShotCompareModal: React.FC<PostShotCompareModalProps> = ({
  visible,
  recentShots,
  onClose,
}) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [compareMode, setCompareMode] = useState<'side_by_side' | 'overlay_wipe'>('side_by_side');
  const [overlayAlpha, setOverlayAlpha] = useState(0.48);

  if (!visible || recentShots.length === 0) return null;

  const shot = recentShots[Math.min(selectedIndex, recentShots.length - 1)];
  const hasRefTarget = Boolean(shot.referenceUri || shot.svgTemplateId);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          {/* Top Header */}
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.title}>拍后同款对齐检视</Text>
              <Text style={styles.subBadge}>
                {shot.savedToLibrary
                  ? '✓ 已无损直存 iPhone 系统相册（免疫自签重装丢图）'
                  : '本地预览缓存（未授权相册写入）'}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color="#FFF" />
            </TouchableOpacity>
          </View>

          {/* Compare Mode Switcher when a Reference or SVG Template was active */}
          {hasRefTarget && (
            <View style={styles.modeSwitchRow}>
              <TouchableOpacity
                onPress={() => setCompareMode('side_by_side')}
                style={[
                  styles.switchPill,
                  compareMode === 'side_by_side' && styles.switchPillActive,
                ]}
              >
                <Text
                  style={[
                    styles.switchText,
                    compareMode === 'side_by_side' && styles.switchTextActive,
                  ]}
                >
                  左右同屏对比
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setCompareMode('overlay_wipe')}
                style={[
                  styles.switchPill,
                  compareMode === 'overlay_wipe' && styles.switchPillActive,
                ]}
              >
                <Text
                  style={[
                    styles.switchText,
                    compareMode === 'overlay_wipe' && styles.switchTextActive,
                  ]}
                >
                  重叠叠影核对
                </Text>
              </TouchableOpacity>

              {compareMode === 'overlay_wipe' &&
                [0.25, 0.5, 0.8].map((a) => (
                  <TouchableOpacity
                    key={a}
                    onPress={() => setOverlayAlpha(a)}
                    style={[
                      styles.alphaStep,
                      Math.abs(overlayAlpha - a) < 0.06 && styles.alphaStepActive,
                    ]}
                  >
                    <Text style={styles.alphaStepText}>{`${Math.round(a * 100)}%`}</Text>
                  </TouchableOpacity>
                ))}
            </View>
          )}

          {/* Main Visual Comparison Stage */}
          <View style={styles.stageContainer}>
            {hasRefTarget && compareMode === 'side_by_side' ? (
              <View style={styles.sideBySideRow}>
                {/* Left: Reference Target */}
                <View style={styles.halfPane}>
                  <Text style={styles.paneTag}>参考目标</Text>
                  {shot.referenceUri ? (
                    <Image
                      source={{ uri: shot.referenceUri }}
                      resizeMode="contain"
                      style={styles.fullImg}
                    />
                  ) : shot.svgTemplateId ? (
                    <View style={styles.svgRefBox}>
                      <SvgTemplateArtwork
                        templateId={shot.svgTemplateId}
                        strokeColor="#34C759"
                        opacity={0.9}
                      />
                    </View>
                  ) : null}
                </View>

                {/* Right: Actual Shot */}
                <View style={styles.halfPane}>
                  <Text style={[styles.paneTag, { backgroundColor: '#34C759', color: '#000' }]}>
                    实拍成片
                  </Text>
                  <Image
                    source={{ uri: shot.uri }}
                    resizeMode="contain"
                    style={[
                      styles.fullImg,
                      shot.autoStraightenedDeg !== 0 && {
                        transform: [{ rotate: `${shot.autoStraightenedDeg}deg` }],
                      },
                    ]}
                  />
                </View>
              </View>
            ) : (
              /* Single / Overlay Wipe View */
              <View style={styles.singleStage}>
                <Image
                  source={{ uri: shot.uri }}
                  resizeMode="contain"
                  style={[
                    styles.fullImg,
                    shot.autoStraightenedDeg !== 0 && {
                      transform: [{ rotate: `${shot.autoStraightenedDeg}deg` }],
                    },
                  ]}
                />
                {hasRefTarget && compareMode === 'overlay_wipe' && (
                  <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                    {shot.referenceUri ? (
                      <Image
                        source={{ uri: shot.referenceUri }}
                        resizeMode="contain"
                        style={[styles.fullImg, { opacity: overlayAlpha }]}
                      />
                    ) : shot.svgTemplateId ? (
                      <SvgTemplateArtwork
                        templateId={shot.svgTemplateId}
                        strokeColor="#34C759"
                        opacity={overlayAlpha}
                      />
                    ) : null}
                  </View>
                )}
              </View>
            )}
          </View>

          {/* Preserved EXIF & Auto-Straighten Telemetry Card */}
          <View style={styles.exifBox}>
            <Text style={styles.exifLine}>{shot.exifSummary}</Text>
            {shot.autoStraightenedDeg !== 0 && (
              <Text style={styles.straightenTag}>
                {`✓ 已触发 ±4° 智能地平线扶正（微调 ${shot.autoStraightenedDeg > 0 ? '+' : ''}${
                  shot.autoStraightenedDeg
                }°）`}
              </Text>
            )}
          </View>

          {/* Recent Session Thumbnails Strip */}
          {recentShots.length > 1 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.thumbStrip}
            >
              {recentShots.map((item, idx) => (
                <TouchableOpacity
                  key={item.id}
                  onPress={() => setSelectedIndex(idx)}
                  style={[styles.thumbItem, idx === selectedIndex && styles.thumbItemSelected]}
                >
                  <Image source={{ uri: item.uri }} style={styles.thumbImg} />
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.86)',
    justifyContent: 'flex-end',
  },
  sheet: {
    height: '88%',
    backgroundColor: '#121216',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 16,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
  subBadge: {
    color: '#34C759',
    fontSize: 11,
    marginTop: 2,
    fontWeight: '600',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeSwitchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  switchPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  switchPillActive: {
    backgroundColor: '#FFD60A',
  },
  switchText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
  },
  switchTextActive: {
    color: '#000',
    fontWeight: '700',
  },
  alphaStep: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  alphaStepActive: {
    borderWidth: 1,
    borderColor: '#34C759',
  },
  alphaStepText: {
    color: '#FFF',
    fontSize: 11,
  },
  stageContainer: {
    flex: 1,
    backgroundColor: '#070709',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 10,
  },
  sideBySideRow: {
    flex: 1,
    flexDirection: 'row',
    gap: 4,
  },
  halfPane: {
    flex: 1,
    backgroundColor: '#0B0B0E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  paneTag: {
    position: 'absolute',
    top: 8,
    left: 8,
    zIndex: 5,
    backgroundColor: 'rgba(0,0,0,0.7)',
    color: '#FFF',
    fontSize: 10,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    overflow: 'hidden',
  },
  svgRefBox: {
    width: '88%',
    height: '88%',
    borderWidth: 1,
    borderColor: 'rgba(52,199,89,0.25)',
    borderRadius: 12,
  },
  singleStage: {
    flex: 1,
  },
  fullImg: {
    width: '100%',
    height: '100%',
  },
  exifBox: {
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 8,
  },
  exifLine: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 11,
    fontWeight: '600',
  },
  straightenTag: {
    color: '#34C759',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 3,
  },
  thumbStrip: {
    gap: 8,
    paddingVertical: 4,
  },
  thumbItem: {
    width: 48,
    height: 48,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  thumbItemSelected: {
    borderColor: '#FFD60A',
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
});
