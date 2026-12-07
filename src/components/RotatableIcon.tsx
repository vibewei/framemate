import React, { useEffect, useRef } from 'react';
import { Animated, StyleProp, ViewStyle } from 'react-native';

interface RotatableIconProps {
  rotationDeg: 0 | 90 | -90 | 180;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/**
 * Rotates camera HUD icons smoothly in-place by 90°/-90° when shooting horizontal landscapes,
 * avoiding jarring full-screen orientation black-flashes (just like native iOS Camera).
 */
export const RotatableIcon: React.FC<RotatableIconProps> = ({
  rotationDeg,
  style,
  children,
}) => {
  const anim = useRef(new Animated.Value(rotationDeg)).current;

  useEffect(() => {
    Animated.spring(anim, {
      toValue: rotationDeg,
      damping: 18,
      stiffness: 180,
      mass: 0.7,
      useNativeDriver: true,
    }).start();
  }, [rotationDeg, anim]);

  const rotate = anim.interpolate({
    inputRange: [-180, -90, 0, 90, 180],
    outputRange: ['-180deg', '-90deg', '0deg', '90deg', '180deg'],
  });

  return (
    <Animated.View style={[style, { transform: [{ rotate }] }]}>
      {children}
    </Animated.View>
  );
};
