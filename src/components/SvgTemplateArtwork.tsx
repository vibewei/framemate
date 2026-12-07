import React from 'react';
import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';

interface SvgTemplateArtworkProps {
  templateId: string;
  strokeColor: string;
  opacity?: number;
}

/**
 * Vector composition silhouettes & structural guides across all 4 photography domains
 * (ViewBox normalized to 300 x 400 so it adapts cleanly inside any framed viewfinder)
 */
export const SvgTemplateArtwork: React.FC<SvgTemplateArtworkProps> = ({
  templateId,
  strokeColor,
  opacity = 0.85,
}) => {
  const dash = '6, 5';

  const renderContent = () => {
    switch (templateId) {
      // 1. 街拍全身显腿长
      case 'portrait_full_legs':
        return (
          <G opacity={opacity}>
            {/* Ankle safety margin line at 95% bottom */}
            <Line x1="20" y1="382" x2="280" y2="382" stroke="#FFD60A" strokeWidth="1.2" strokeDasharray="4,4" />
            {/* Head & shoulders at upper third */}
            <Circle cx="150" cy="108" r="22" stroke={strokeColor} strokeWidth="2.4" fill="none" />
            <Path
              d="M116 156 C122 138, 178 138, 184 156 L176 232 L192 376 M124 232 L114 376 M116 156 L96 226 M184 156 L204 218"
              stroke={strokeColor}
              strokeWidth="2.4"
              strokeLinecap="round"
              fill="none"
            />
          </G>
        );

      // 2. 咖啡馆窗边半身
      case 'portrait_cafe_half':
        return (
          <G opacity={opacity}>
            {/* Table foreground line */}
            <Line x1="10" y1="305" x2="290" y2="325" stroke={strokeColor} strokeWidth="2" strokeDasharray={dash} />
            {/* Cup on table */}
            <Ellipse cx="92" cy="296" rx="22" ry="9" stroke={strokeColor} strokeWidth="1.8" fill="none" />
            <Path d="M70 296 L75 325 C80 332, 104 332, 109 325 L114 296" stroke={strokeColor} strokeWidth="1.8" fill="none" />
            {/* Upper-right thirds portrait */}
            <Circle cx="182" cy="132" r="34" stroke={strokeColor} strokeWidth="2.5" fill="none" />
            <Path
              d="M126 220 C134 176, 230 176, 240 220 L248 316 M126 220 L146 298 L172 174"
              stroke={strokeColor}
              strokeWidth="2.4"
              strokeLinecap="round"
              fill="none"
            />
          </G>
        );

      // 3. 双人互动合照框
      case 'portrait_couple':
        return (
          <G opacity={opacity}>
            <Circle cx="116" cy="136" r="24" stroke={strokeColor} strokeWidth="2.4" fill="none" />
            <Circle cx="184" cy="148" r="22" stroke={strokeColor} strokeWidth="2.4" fill="none" />
            <Path
              d="M74 205 C82 170, 146 170, 154 205 L154 370 M74 205 L70 370"
              stroke={strokeColor}
              strokeWidth="2.2"
              fill="none"
            />
            <Path
              d="M148 214 C156 180, 214 180, 224 214 L228 370"
              stroke={strokeColor}
              strokeWidth="2.2"
              fill="none"
            />
          </G>
        );

      // 4. 地标建筑对称仰拍
      case 'arch_symmetry_up':
        return (
          <G opacity={opacity}>
            {/* Central symmetry spine */}
            <Line x1="150" y1="16" x2="150" y2="384" stroke={strokeColor} strokeWidth="2" strokeDasharray="8,5" />
            {/* Converging spire & tower tiers */}
            <Path
              d="M150 34 L122 120 L92 380 M150 34 L178 120 L208 380 M112 180 L188 180 M102 270 L198 270"
              stroke={strokeColor}
              strokeWidth="2.3"
              fill="none"
            />
            <Line x1="35" y1="380" x2="128" y2="75" stroke={strokeColor} strokeWidth="1.2" strokeDasharray={dash} />
            <Line x1="265" y1="380" x2="172" y2="75" stroke={strokeColor} strokeWidth="1.2" strokeDasharray={dash} />
          </G>
        );

      // 5. 山海三分天际线
      case 'land_thirds_horizon':
        return (
          <G opacity={opacity}>
            {/* Lower-third horizon */}
            <Line x1="0" y1="266" x2="300" y2="266" stroke={strokeColor} strokeWidth="2.4" />
            {/* Distant mountain peaks */}
            <Path
              d="M0 266 L68 198 L124 242 L198 168 L262 232 L300 212"
              stroke={strokeColor}
              strokeWidth="2"
              strokeDasharray={dash}
              fill="none"
            />
            {/* Foreground leading curve */}
            <Path d="M22 390 Q118 320 185 266" stroke={strokeColor} strokeWidth="2.2" fill="none" />
          </G>
        );

      // 6. 街巷纵深引导线
      case 'street_tunnel':
        return (
          <G opacity={opacity}>
            <Line x1="0" y1="0" x2="150" y2="205" stroke={strokeColor} strokeWidth="1.8" strokeDasharray={dash} />
            <Line x1="300" y1="0" x2="150" y2="205" stroke={strokeColor} strokeWidth="1.8" strokeDasharray={dash} />
            <Line x1="0" y1="400" x2="150" y2="205" stroke={strokeColor} strokeWidth="2.2" />
            <Line x1="300" y1="400" x2="150" y2="205" stroke={strokeColor} strokeWidth="2.2" />
            <Rect x="128" y="182" width="44" height="72" rx="8" stroke={strokeColor} strokeWidth="2.2" fill="none" />
          </G>
        );

      // 7. 90° 桌面俯拍三角摆盘
      case 'food_flatlay_90':
        return (
          <G opacity={opacity}>
            {/* Hero main plate */}
            <Circle cx="132" cy="236" r="72" stroke={strokeColor} strokeWidth="2.5" fill="none" />
            <Circle cx="132" cy="236" r="52" stroke={strokeColor} strokeWidth="1.2" strokeDasharray={dash} fill="none" />
            {/* Coffee cup upper right */}
            <Circle cx="222" cy="118" r="34" stroke={strokeColor} strokeWidth="2.2" fill="none" />
            {/* Side pastry upper left */}
            <Circle cx="82" cy="108" r="26" stroke={strokeColor} strokeWidth="2" strokeDasharray={dash} fill="none" />
            {/* Golden triangle connector */}
            <Path d="M132 236 L222 118 L82 108 Z" stroke={strokeColor} strokeWidth="1" strokeDasharray="4,6" fill="none" />
          </G>
        );

      // 8. 45° 黄金立体食欲角
      case 'food_hero_45':
        return (
          <G opacity={opacity}>
            {/* 45-deg perspective oval plate */}
            <Ellipse cx="150" cy="252" rx="98" ry="56" stroke={strokeColor} strokeWidth="2.6" fill="none" />
            <Ellipse cx="150" cy="248" rx="70" ry="38" stroke={strokeColor} strokeWidth="1.3" strokeDasharray={dash} fill="none" />
            {/* Drink glass behind */}
            <Ellipse cx="218" cy="132" rx="26" ry="12" stroke={strokeColor} strokeWidth="2" fill="none" />
            <Path d="M192 132 L198 188 C204 196, 232 196, 238 188 L244 132" stroke={strokeColor} strokeWidth="2" fill="none" />
          </G>
        );

      // 9. 下午茶双杯对角留白
      case 'food_diagonal_cups':
        return (
          <G opacity={opacity}>
            <Line x1="35" y1="365" x2="265" y2="85" stroke={strokeColor} strokeWidth="1.2" strokeDasharray={dash} />
            <Ellipse cx="112" cy="272" rx="46" ry="28" stroke={strokeColor} strokeWidth="2.4" fill="none" />
            <Ellipse cx="206" cy="158" rx="38" ry="22" stroke={strokeColor} strokeWidth="2.2" fill="none" />
          </G>
        );

      // 10. 猫狗低机位平视抓拍
      case 'pet_eye_level':
        return (
          <G opacity={opacity}>
            {/* Pet head & pointed ears silhouette */}
            <Path
              d="M98 182 L86 118 L128 148 Q150 140 172 148 L214 118 L202 182 C212 222, 188 258, 150 258 C112 258, 88 222, 98 182 Z"
              stroke={strokeColor}
              strokeWidth="2.5"
              fill="none"
            />
            {/* Eye-level alignment line */}
            <Line x1="40" y1="194" x2="260" y2="194" stroke={strokeColor} strokeWidth="1.3" strokeDasharray={dash} />
            <Circle cx="128" cy="194" r="6" stroke={strokeColor} strokeWidth="2" fill="none" />
            <Circle cx="172" cy="194" r="6" stroke={strokeColor} strokeWidth="2" fill="none" />
            {/* Body curve */}
            <Path d="M104 252 Q88 318 96 368 M196 252 Q212 318 204 368" stroke={strokeColor} strokeWidth="2" strokeDasharray={dash} fill="none" />
          </G>
        );

      // 11. 花卉花蕊微距特写
      case 'macro_flower_center':
        return (
          <G opacity={opacity}>
            <Circle cx="150" cy="200" r="24" stroke={strokeColor} strokeWidth="2.5" fill="none" />
            <Circle cx="150" cy="200" r="78" stroke={strokeColor} strokeWidth="1.8" strokeDasharray={dash} fill="none" />
            <Line x1="150" y1="164" x2="150" y2="236" stroke={strokeColor} strokeWidth="1.4" />
            <Line x1="114" y1="200" x2="186" y2="200" stroke={strokeColor} strokeWidth="1.4" />
          </G>
        );

      // 12. 枝叶花卉对角虚化
      case 'macro_branch_diag':
      default:
        return (
          <G opacity={opacity}>
            <Path d="M24 368 Q112 260 198 142" stroke={strokeColor} strokeWidth="2.4" fill="none" />
            <Circle cx="198" cy="142" r="38" stroke={strokeColor} strokeWidth="2.4" fill="none" />
            <Circle cx="136" cy="222" r="24" stroke={strokeColor} strokeWidth="1.8" strokeDasharray={dash} fill="none" />
          </G>
        );
    }
  };

  return (
    <Svg width="100%" height="100%" viewBox="0 0 300 400" preserveAspectRatio="xMidYMid meet">
      {renderContent()}
    </Svg>
  );
};
