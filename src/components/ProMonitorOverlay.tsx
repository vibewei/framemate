import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Path, Line } from 'react-native-svg';
import { PeakingColor } from '../types/camera';

interface ProMonitorOverlayProps {
  histogramEnabled: boolean;
  zebraEnabled: boolean;
  zebraThreshold: 95 | 70;
  focusPeakingActive: boolean;
  peakingColor: PeakingColor;
  evBias: number;
  mfDistance: number;
  isDraggingMF: boolean;
  onToggleZebraThreshold: () => void;
}

/**
 * Pro Monitoring HUD Layer:
 * - Compact Live Luma/RGB Histogram card (reactive to EV bias; ready for 160x120 VisionCamera buffer in Track B)
 * - Zebra Stripe warning indicator (95% Highlight Clip / 70% Portrait Skin-Tone IRE)
 * - Focus Peaking indicator (auto-woken when dragging MF slider or in Macro flower mode!)
 */
export const ProMonitorOverlay: React.FC<ProMonitorOverlayProps> = ({
  histogramEnabled,
  zebraEnabled,
  zebraThreshold,
  focusPeakingActive,
  peakingColor,
  evBias,
  mfDistance,
  isDraggingMF,
  onToggleZebraThreshold,
}) => {
  // Generate smooth bell-curve histogram waveform shifted by raw EV bias (pre-LUT luminance!)
  const { lumaPath, highlightClipWarning, shadowClipWarning } = useMemo(() => {
    const w = 112;
    const h = 44;
    const shift = (evBias / 2.0) * 0.28;
    const center = Math.max(0.15, Math.min(0.85, 0.5 + shift));
    const points: string[] = [`M 0 ${h}`];
    for (let i = 0; i <= 28; i++) {
      const xNorm = i / 28;
      const dist = (xNorm - center) / 0.22;
      const bell = Math.exp(-0.5 * dist * dist);
      const secondary = 0.32 * Math.exp(-0.5 * Math.pow((xNorm - (center - 0.18)) / 0.14, 2));
      const yVal = Math.min(0.95, bell * 0.82 + secondary);
      const px = (xNorm * w).toFixed(1);
      const py = (h - yVal * (h - 6)).toFixed(1);
      points.push(`L ${px} ${py}`);
    }
    points.push(`L ${w} ${h} Z`);
    return {
      lumaPath: points.join(' '),
      highlightClipWarning: evBias >= 1.1,
      shadowClipWarning: evBias <= -1.2,
    };
  }, [evBias]);

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      {/* Floating Top-Right Pro Monitor Stack */}
      <View style={styles.monitorStack}>
        {histogramEnabled && (
          <View style={styles.histogramCard}>
            <View style={styles.histHeader}>
              <Text style={styles.histTitle}>LUMA · RAW</Text>
              <View style={styles.clipDots}>
                <View
                  style={[
                    styles.clipDot,
                    { backgroundColor: shadowClipWarning ? '#0A84FF' : 'rgba(255,255,255,0.2)' },
                  ]}
                />
                <View
                  style={[
                    styles.clipDot,
                    { backgroundColor: highlightClipWarning ? '#FF3B30' : 'rgba(255,255,255,0.2)' },
                  ]}
                />
              </View>
            </View>
            <Svg width={112} height={44}>
              <Line x1={112 * 0.95} y1={0} x2={112 * 0.95} y2={44} stroke="rgba(255,59,48,0.45)" strokeWidth={1} strokeDasharray="2,2" />
              <Line x1={112 * 0.7} y1={0} x2={112 * 0.7} y2={44} stroke="rgba(255,214,10,0.35)" strokeWidth={1} strokeDasharray="2,2" />
              <Path d={lumaPath} fill="rgba(255, 255, 255, 0.42)" stroke="#FFFFFF" strokeWidth={1.2} />
            </Svg>
          </View>
        )}

        {zebraEnabled && (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={onToggleZebraThreshold}
            style={[
              styles.proBadge,
              highlightClipWarning && zebraThreshold === 95 && styles.proBadgeAlert,
            ]}
          >
            <Text style={styles.proBadgeText}>
              {`斑马纹 ${zebraThreshold}% ${zebraThreshold === 95 ? '高光警报' : '肤色曝光'}`}
            </Text>
          </TouchableOpacity>
        )}

        {focusPeakingActive && (
          <View style={[styles.proBadge, { borderColor: peakingColor }]}>
            <View style={[styles.peakingDot, { backgroundColor: peakingColor }]} />
            <Text style={[styles.proBadgeText, { color: peakingColor }]}>
              {isDraggingMF
                ? `峰值合焦联动 · MF ${(mfDistance * 100).toFixed(0)}%`
                : '峰值对焦监看中'}
            </Text>
          </View>
        )}
      </View>

      {/* Subtle Visual Peaking Reticle when manually pulling MF focus */}
      {focusPeakingActive && (
        <View pointerEvents="none" style={styles.peakingZoneWrap}>
          <View
            style={[
              styles.peakingFocusPlaneBox,
              {
                borderColor: peakingColor,
                opacity: isDraggingMF ? 0.85 : 0.38,
                transform: [{ scale: 0.75 + mfDistance * 0.35 }],
              },
            ]}
          />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  monitorStack: {
    position: 'absolute',
    top: 12,
    right: 12,
    alignItems: 'flex-end',
    gap: 6,
  },
  histogramCard: {
    backgroundColor: 'rgba(14, 14, 18, 0.76)',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  histHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 3,
  },
  histTitle: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  clipDots: {
    flexDirection: 'row',
    gap: 4,
  },
  clipDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  proBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(14, 14, 18, 0.78)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    gap: 5,
  },
  proBadgeAlert: {
    borderColor: '#FF3B30',
    backgroundColor: 'rgba(255, 59, 48, 0.25)',
  },
  peakingDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  proBadgeText: {
    color: '#F2F2F7',
    fontSize: 10,
    fontWeight: '700',
  },
  peakingZoneWrap: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  peakingFocusPlaneBox: {
    width: 150,
    height: 150,
    borderRadius: 16,
    borderWidth: 1.5,
    borderStyle: 'dashed',
  },
});
