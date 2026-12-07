import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Text as SvgText } from 'react-native-svg';
import { GridOverlayType, SpiralOrientation } from '../types/camera';
import { ImuOrientationState } from '../sensors/useImuOrientation';

interface CompositionGridOverlayProps {
  width: number;
  height: number;
  gridType: GridOverlayType;
  spiralOrientation: SpiralOrientation;
  levelEnabled: boolean;
  imu: ImuOrientationState;
  dimmed?: boolean; // Visual de-confliction: automatically dims grid when adjusting focus or pose
}

export const CompositionGridOverlay: React.FC<CompositionGridOverlayProps> = ({
  width,
  height,
  gridType,
  spiralOrientation,
  levelEnabled,
  imu,
  dimmed = false,
}) => {
  if (width <= 0 || height <= 0) return null;

  const gridAlpha = dimmed ? 0.16 : 0.42;
  const gridStroke = `rgba(255, 255, 255, ${gridAlpha})`;

  const renderGrid = () => {
    switch (gridType) {
      case 'thirds':
        return (
          <G>
            <Line x1={width / 3} y1={0} x2={width / 3} y2={height} stroke={gridStroke} strokeWidth={1} />
            <Line x1={(width * 2) / 3} y1={0} x2={(width * 2) / 3} y2={height} stroke={gridStroke} strokeWidth={1} />
            <Line x1={0} y1={height / 3} x2={width} y2={height / 3} stroke={gridStroke} strokeWidth={1} />
            <Line x1={0} y1={(height * 2) / 3} x2={width} y2={(height * 2) / 3} stroke={gridStroke} strokeWidth={1} />
          </G>
        );

      case 'diagonal':
        return (
          <G>
            <Line x1={0} y1={0} x2={width} y2={height} stroke={gridStroke} strokeWidth={1} />
            <Line x1={width} y1={0} x2={0} y2={height} stroke={gridStroke} strokeWidth={1} />
            <Line x1={0} y1={height / 2} x2={width} y2={height / 2} stroke={`rgba(255,255,255,${gridAlpha * 0.6})`} strokeWidth={0.8} strokeDasharray="5,5" />
            <Line x1={width / 2} y1={0} x2={width / 2} y2={height} stroke={`rgba(255,255,255,${gridAlpha * 0.6})`} strokeWidth={0.8} strokeDasharray="5,5" />
          </G>
        );

      case 'golden_spiral': {
        // 4-orientation Fibonacci Golden Spiral transform
        const scaleX = spiralOrientation === 1 || spiralOrientation === 2 ? -1 : 1;
        const scaleY = spiralOrientation === 2 || spiralOrientation === 3 ? -1 : 1;
        const tx = scaleX === -1 ? width : 0;
        const ty = scaleY === -1 ? height : 0;
        const phiX = width * 0.618;
        const phiY = height * 0.618;

        return (
          <G transform={`translate(${tx}, ${ty}) scale(${scaleX}, ${scaleY})`}>
            {/* Golden Phi subdivisions */}
            <Line x1={phiX} y1={0} x2={phiX} y2={height} stroke={gridStroke} strokeWidth={1} />
            <Line x1={phiX} y1={phiY} x2={width} y2={phiY} stroke={gridStroke} strokeWidth={1} />
            <Line x1={phiX + (width - phiX) * 0.382} y1={phiY} x2={phiX + (width - phiX) * 0.382} y2={height} stroke={gridStroke} strokeWidth={0.9} />
            {/* Smooth Fibonacci spiral curve */}
            <Path
              d={`M 0 ${height} Q 0 0 ${phiX} 0 Q ${width} 0 ${width} ${phiY} Q ${width} ${height} ${phiX + (width - phiX) * 0.382} ${height} Q ${phiX} ${height} ${phiX} ${phiY + (height - phiY) * 0.382}`}
              stroke={`rgba(255, 214, 10, ${dimmed ? 0.28 : 0.72})`}
              strokeWidth={1.8}
              fill="none"
            />
            <Circle
              cx={phiX + (width - phiX) * 0.28}
              cy={phiY + (height - phiY) * 0.28}
              r={5}
              stroke={`rgba(255, 214, 10, ${dimmed ? 0.3 : 0.85})`}
              strokeWidth={1.6}
              fill="none"
            />
          </G>
        );
      }

      case 'perspective_arch': {
        // Dynamic 2-point vertical convergence lines driven by IMU pitchDeg!
        // When tilting upward (+5° ~ +35°) at a skyscraper, guides converge toward upper vanishing point
        const clampedPitch = Math.max(-25, Math.min(35, imu.pitchDeg));
        const convergenceOffset = (clampedPitch / 35) * (width * 0.22);
        const leftTopX = width * 0.22 + convergenceOffset;
        const leftBotX = width * 0.22 - convergenceOffset * 0.35;
        const rightTopX = width * 0.78 - convergenceOffset;
        const rightBotX = width * 0.78 + convergenceOffset * 0.35;

        return (
          <G>
            {/* Central vertical symmetry line */}
            <Line
              x1={width / 2}
              y1={16}
              x2={width / 2}
              y2={height - 16}
              stroke="rgba(10, 132, 255, 0.65)"
              strokeWidth={1.3}
              strokeDasharray="7,5"
            />
            {/* Dynamic IMU converging building perspective guides */}
            <Line
              x1={leftTopX}
              y1={0}
              x2={leftBotX}
              y2={height}
              stroke="rgba(52, 199, 89, 0.68)"
              strokeWidth={1.6}
            />
            <Line
              x1={rightTopX}
              y1={0}
              x2={rightBotX}
              y2={height}
              stroke="rgba(52, 199, 89, 0.68)"
              strokeWidth={1.6}
            />
            {/* Lower-third skyline reference */}
            <Line
              x1={0}
              y1={(height * 2) / 3}
              x2={width}
              y2={(height * 2) / 3}
              stroke={gridStroke}
              strokeWidth={1}
              strokeDasharray="4,4"
            />
          </G>
        );
      }

      case 'ruler': {
        const ticks: React.ReactNode[] = [];
        for (let i = 1; i < 10; i++) {
          const x = (width * i) / 10;
          const y = (height * i) / 10;
          const major = i === 5;
          ticks.push(
            <Line
              key={`tx-${i}`}
              x1={x}
              y1={0}
              x2={x}
              y2={major ? 16 : 9}
              stroke={major ? '#FFD60A' : gridStroke}
              strokeWidth={major ? 1.6 : 1}
            />,
            <Line
              key={`bx-${i}`}
              x1={x}
              y1={height}
              x2={x}
              y2={height - (major ? 16 : 9)}
              stroke={major ? '#FFD60A' : gridStroke}
              strokeWidth={major ? 1.6 : 1}
            />,
            <Line
              key={`ly-${i}`}
              x1={0}
              y1={y}
              x2={major ? 16 : 9}
              y2={y}
              stroke={major ? '#FFD60A' : gridStroke}
              strokeWidth={major ? 1.6 : 1}
            />,
            <Line
              key={`ry-${i}`}
              x1={width}
              y1={y}
              x2={width - (major ? 16 : 9)}
              y2={y}
              stroke={major ? '#FFD60A' : gridStroke}
              strokeWidth={major ? 1.6 : 1}
            />
          );
        }
        return (
          <G>
            {ticks}
            <Line x1={width / 2 - 14} y1={height / 2} x2={width / 2 + 14} y2={height / 2} stroke={gridStroke} strokeWidth={1.2} />
            <Line x1={width / 2} y1={height / 2 - 14} x2={width / 2} y2={height / 2 + 14} stroke={gridStroke} strokeWidth={1.2} />
          </G>
        );
      }

      case 'none':
      default:
        return null;
    }
  };

  const renderElectronicLevel = () => {
    if (!levelEnabled) return null;

    const cx = width / 2;
    const cy = height / 2;

    // Mode A: 90° Overhead Flat-Lay Dual Crosshairs (桌面美食/静物垂直俯拍双十字准星)
    if (imu.isFlatLay) {
      const bubbleX = cx + imu.flatLayOffsetX * 140;
      const bubbleY = cy - imu.flatLayOffsetY * 140;
      const color = imu.isLevelLocked ? '#34C759' : '#FFD60A';

      return (
        <G>
          {/* Fixed white target crosshair */}
          <Circle cx={cx} cy={cy} r={24} stroke="rgba(255,255,255,0.45)" strokeWidth={1.2} fill="none" />
          <Line x1={cx - 16} y1={cy} x2={cx + 16} y2={cy} stroke="rgba(255,255,255,0.7)" strokeWidth={1.5} />
          <Line x1={cx} y1={cy - 16} x2={cx} y2={cy + 16} stroke="rgba(255,255,255,0.7)" strokeWidth={1.5} />

          {/* Moving gravity crosshair */}
          <Line x1={bubbleX - 16} y1={bubbleY} x2={bubbleX + 16} y2={bubbleY} stroke={color} strokeWidth={2.2} />
          <Line x1={bubbleX} y1={bubbleY - 16} x2={bubbleX} y2={bubbleY + 16} stroke={color} strokeWidth={2.2} />
          <Circle cx={bubbleX} cy={bubbleY} r={5} fill={color} />
        </G>
      );
    }

    // Mode B: Virtual 3D Horizon Bar + Right-edge Pitch Indicator
    const barHalfLen = 58;
    const color = imu.isLevelLocked ? '#34C759' : 'rgba(255, 214, 10, 0.9)';

    return (
      <G>
        {/* Fixed outer reference ticks */}
        <Line x1={cx - 82} y1={cy} x2={cx - 66} y2={cy} stroke="rgba(255,255,255,0.6)" strokeWidth={1.6} />
        <Line x1={cx + 66} y1={cy} x2={cx + 82} y2={cy} stroke="rgba(255,255,255,0.6)" strokeWidth={1.6} />

        {/* Tilting virtual horizon bar */}
        <G transform={`rotate(${-imu.rollTiltDeg}, ${cx}, ${cy})`}>
          <Line
            x1={cx - barHalfLen}
            y1={cy}
            x2={cx - 10}
            y2={cy}
            stroke={color}
            strokeWidth={imu.isLevelLocked ? 2.4 : 1.8}
            strokeLinecap="round"
          />
          <Line
            x1={cx + 10}
            y1={cy}
            x2={cx + barHalfLen}
            y2={cy}
            stroke={color}
            strokeWidth={imu.isLevelLocked ? 2.4 : 1.8}
            strokeLinecap="round"
          />
          <Circle cx={cx} cy={cy} r={3} fill={color} />
        </G>

        {/* Compact Pitch Degree Scale on Right Edge */}
        <SvgText
          x={width - 14}
          y={cy + 4}
          fill={Math.abs(imu.pitchDeg + 45) < 4 ? '#34C759' : 'rgba(255,255,255,0.75)'}
          fontSize="11"
          fontWeight="600"
          textAnchor="end"
        >
          {`${imu.pitchDeg > 0 ? '+' : ''}${Math.round(imu.pitchDeg)}°`}
        </SvgText>
      </G>
    );
  };

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width={width} height={height}>
        {renderGrid()}
        {renderElectronicLevel()}
      </Svg>
    </View>
  );
};
