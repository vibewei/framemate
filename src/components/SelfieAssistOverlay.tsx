import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { SelfieFillColor } from '../types/camera';

interface SelfieAssistOverlayProps {
  visible: boolean;
  facing: 'front' | 'back';
  fillColor: SelfieFillColor;
  eyeGazeEnabled: boolean;
  countdownRemaining: number | null;
}

const FILL_COLOR_MAP: Record<Exclude<SelfieFillColor, 'off'>, string> = {
  cool_white: '#F2F8FF', // 冷白清透光
  warm_sunset: '#FFD29D', // 暖阳日落光
  peach_pink: '#FFC4DA', // 蜜桃粉柔光
};

export const SelfieAssistOverlay: React.FC<SelfieAssistOverlayProps> = ({
  visible,
  facing,
  fillColor,
  eyeGazeEnabled,
  countdownRemaining,
}) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!visible || facing !== 'front' || !eyeGazeEnabled) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.32,
          duration: 650,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.95,
          duration: 650,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [visible, facing, eyeGazeEnabled, pulseAnim]);

  if (!visible && countdownRemaining === null) return null;

  const showRingLight = facing === 'front' && fillColor !== 'off';
  const ringHex = fillColor !== 'off' ? FILL_COLOR_MAP[fillColor] : 'transparent';

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {/* 1. Multi-Color-Temp Screen Soft Fill-Light Ring Border (暗光前置自拍柔光环) */}
      {showRingLight && (
        <View
          style={[
            styles.softLightRing,
            {
              borderColor: ringHex,
              shadowColor: ringHex,
            },
          ]}
        />
      )}

      {/* 2. Eye-Gaze Focal Dot right under iPhone Dynamic Island / Front Lens (眼神防飘引导光点) */}
      {facing === 'front' && eyeGazeEnabled && (
        <View style={styles.gazeAnchor}>
          <Animated.View
            style={[
              styles.gazeOuterRing,
              {
                transform: [{ scale: pulseAnim }],
                borderColor: countdownRemaining !== null ? '#34C759' : '#FFD60A',
              },
            ]}
          />
          <View
            style={[
              styles.gazeCoreDot,
              { backgroundColor: countdownRemaining !== null ? '#34C759' : '#FFD60A' },
            ]}
          />
          <Text style={styles.gazeLabel}>
            {countdownRemaining !== null ? `看镜头 ${countdownRemaining}…` : '视线看这里 ✨'}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  softLightRing: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderWidth: 28,
    borderRadius: 38,
    opacity: 0.92,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.95,
    shadowRadius: 24,
  },
  gazeAnchor: {
    position: 'absolute',
    top: 8,
    alignSelf: 'center',
    alignItems: 'center',
  },
  gazeOuterRing: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
  },
  gazeCoreDot: {
    position: 'absolute',
    top: 7,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  gazeLabel: {
    marginTop: 3,
    color: '#FFE57F',
    fontSize: 10,
    fontWeight: '700',
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
    overflow: 'hidden',
  },
});
