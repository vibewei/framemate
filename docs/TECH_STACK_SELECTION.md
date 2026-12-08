# FrameMate 拍搭 — 技术选型与架构决策说明书 (ADR & Tech Stack V1.0)

> [!IMPORTANT]
> **文档定位**：本文档作为项目在进入实质功能重构与原生能力接入前的**技术选型唯一基线（Architecture Decision Records, ADR）**。针对「42 张冰晶白透液态玻璃全产品 UI」、「四大题材构图导拍」、「60fps 专业监看着色器」、「`◎ 实况照片` 与内置双向同步相册」以及「Windows + iPhone（无 Mac）永久 \$0 成本」约束，对 9 大核心技术域给出横向对比、拍板结论、淘汰理由、开源许可证合规审计及性能包体积预算。

---

## 一、 选型四大刚性评估准则

任何第三方库、原生模块或工具链在引入工程前，必须同时通过以下四条红线审查：

1. **永久 \$0 成本红线（Zero-Bill Forever）**：
   - 开发构建、真机签名调试、视觉 AI 推理、照片冲洗存储全链路不得依赖任何按量计费云服务、付费 API Token 或强制付费开发者订阅。
2. **Windows + iPhone（无 Mac）双轨可演进红线**：
   - 选型必须支持 **「轨道 A（`Expo Go` 免编译秒级扫码调 UI 与交互）+ 轨道 B（免费云编译自定义原生基座跑 C++ JSI 着色器与 iOS 原生桥接）」**，严禁引入导致日常 UI 迭代被迫每次等待 10 分钟云打包的重耦合方案。
3. **60fps 光学实时性与 48MP 内存安全红线**：
   - 取景预览、白玻璃高斯模糊、陀螺仪水平仪与手势动画必须运行在 GPU / 原生 UI 线程（零 JS 桥接序列化拷贝）；离屏处理 24MP/48MP 原片必须控制在 iOS 单进程内存安全水位内，严防闪退（OOM）。
4. **商业开源许可证纯净红线（License Compliance）**：
   - 仅允许引入 **`MIT`、`Apache-2.0`、`BSD-3-Clause`、`ISC`** 及苹果官方系统内置框架（`iOS SDK`），**严禁引入 `GPL` / `AGPL` / 商业限制性许可证组件**，保障未来随时可合规上架 App Store 商业化。

---

## 二、 九大核心技术域横向对比与 ADR 决策记录

```mermaid
flowchart TD
    UI["视图与液态白玻璃层: React Native 0.88 + Expo Blur (UIVisualEffectView) + Reanimated 120Hz"]
    State["状态与持久化层: Zustand 精细订阅 + 双轨存储适配器 + FileSystem JSON 备份"]
    Cam["双轨相机核心层: Expo Camera (轨道A) / VisionCamera v4 物理多摄与微距锁 (轨道B)"]
    GPU["60fps 着色与异步冲洗层: React Native Skia (SKSL 峰值/斑马纹/建筑边缘/胶片 LUT)"]
    IOS["iOS 0MB 原生增强桥接层 (Expo Modules Swift): Apple Vision ANE + PHLivePhoto + ImageIO EXIF"]
    CICD["质量与零成本交付层: TypeScript Strict + Jest + GitHub Actions + SideStore 无线自签"]

    UI --> State
    UI --> Cam
    Cam --> GPU
    Cam --> IOS
    GPU --> IOS
    CICD --> UI
```

---

### ADR-01：跨平台应用框架与工程演进模式

| 候选方案 | 核心优势 | 在本项目约束下的致命短板 | 决策结论 |
| :--- | :--- | :--- | :---: |
| **React Native (`Expo SDK 58 Prebuild / CNG`)** | • 原生具备 `Expo Go` 免编译真机扫码预览（Windows 无 Mac 首日即可调 iPhone 真机）；<br>• `VisionCamera v4 + Skia` JSI 零拷贝相机着色生态业界最强；<br>• Expo Modules API 支持直接用少量 Swift 文件编写 iOS 原生插件，无需手维护庞大 `ios/` Xcode 工程。 | 需通过适配器隔离仅在原生基座可用的 JSI 插件，防止 `Expo Go` 顶层导入报错（架构可控）。 | **✅ 最终采用** |
| **Flutter (`Impeller` + 原生插件)** | `CustomPainter` 矢量绘制一致性极佳，Dart 编译快。 | • Windows 无 Mac 环境下**无法像 `Expo Go` 一样免编译直接跑 iPhone 真机**；<br>• `Texture` 外部相机流无法直接在 Dart 层挂载峰值对焦/斑马纹 Shader，必须双端手写原生 Metal/OpenGL 纹理桥接。 | ❌ 淘汰 |
| **Swift / SwiftUI 纯 iOS 原生** | 调用 `AVFoundation`、`PhotoKit`、`Vision` 最直接。 | **完全依赖 macOS + Xcode 本地编译**，在纯 Windows 开发机上无法编写调试，且未来无法复用到 Android。 | ❌ 淘汰 |

---

### ADR-02：相机硬件控制与实时帧管线

* **拍板选型**：**双轨 `CameraAdapter` 抽象层 —— 轨道 A 采用 `expo-camera`；轨道 B 采用 `react-native-vision-camera v4`**。
* **技术论证**：
  1. **多摄物理镜头与防跳微距锁**：`VisionCamera v4` 支持枚举物理镜头组合（`['ultra-wide-angle-camera', 'wide-angle-camera', 'telephoto-camera']`）。在美食与花卉微距模式下，可显式指定单物理 `wide-angle-camera` 或 `telephoto-camera` 设备并锁定最小对焦距离，从硬件层彻底根治 iPhone 凑近物体时自动跳切超广角裁切导致的构图偏移。
  2. **专业触控手势支持**：底层直接映射 `AVCaptureDevice` 的独立对焦点（`setFocusPointOfInterest`）与独立测光点（`setExposurePointOfInterest`），完美支撑画板 `B7` 的 **「翠绿 `□ AF 对焦框` 与珠光白 `☀️ AE 测光圆` 分离拖拽 + 长按 `AE/AF Lock`」**，以及 `ramp(toVideoZoomFactor:withRate:)` 丝滑无级自动变焦。
  3. **淘汰方案**：旧版 `react-native-camera`（已停止维护）、纯 WebRTC `getUserMedia`（无法调用原生 HDR 多帧合成 ISP、无法拍 48MP 与 Live Photo）。

---

### ADR-03：冰晶白透液态毛玻璃、矢量叠加与 120Hz 手势动效

针对 V4.0 UI 效果图确立的 **「冰晶白透液态玻璃风（VisionOS 质感）」**：

| 子职责 | 选定技术库 | 选型理由与替代方案淘汰分析 |
| :--- | :--- | :--- |
| **实时白色毛玻璃材质** | **`expo-blur` (`BlurView`, `tint="light"` / `systemUltraThinMaterialLight`)** | 在 iOS 上直接映射系统硬件合成器级别的 `UIVisualEffectView`，即使全屏相机 60fps 画面实时在底下流动，顶部胶囊、超取景框白磨砂遮幅与悬浮快门坞依然保持 **120Hz 零掉帧且极低 GPU 功耗**。<br>*(淘汰纯 CSS/JS 半透明色块：无背景高斯模糊质感廉价；淘汰全屏 Skia BackdropBlur 包裹所有按钮：图层重绘开销高于系统原生 `UIVisualEffectView`)*。 |
| **矢量构图模板与动态透视线** | **`react-native-svg`** | 12 套全题材构图轮廓、四向黄金螺旋、6 轴水平仪、90° 俯拍双十字与建筑双点透视线的几何重绘开销极小，轨道 A 与轨道 B 100% 通用。 |
| **手势与物理弹簧动画** | **`react-native-gesture-handler` + `react-native-reanimated`** | 所有手势（双指弧形变焦盘 `B8`、AF/AE 双环分离拖拽 `B7`、拍后擦除对比滑杆 `G6`、相册 48MP 无级缩放 `G3`、横握 90° 图标原地弹簧旋转 `H2`）均在 **UI 线程（Worklet）同步执行**，彻底摆脱 JS 线程偶发阻塞导致的掉帧。 |

---

### ADR-04：60fps 专业监看（峰值/斑马纹/直方图）与零磨皮胶片色彩引擎

* **拍板选型**：**`@shopify/react-native-skia`（配合 `VisionCamera` Skia Frame Processor + 离屏 `SkSurface`）**。
* **核心渲染架构优势**：
  1. **单次 Pass 保证“先测光、后调色”铁律**：在同一个自定义 `SKSL (Skia Shading Language)` 片元着色器中，先读取相机原始线性/YUV 亮度计算 **Sobel 边缘梯度（峰值对焦）** 与 **`95% / 70% IRE` 斑马纹掩码**，再乘以 **6 款全题材光学胶片色彩矩阵 / LUT**，最后叠加峰值/斑马纹视觉层输出到屏幕——确保即使开启高反差黑白滤镜，斑马纹与直方图依然 100% 反映真实传感器曝光。
  2. **0 AI 极速建筑结构线提取（画板 `D2`）**：对导入的建筑/风光参考网图直接运行 Skia `DoG (高斯差分) + Sobel` 边缘提取着色器，`< 5ms` 即可实时拖动滑杆调节结构线条疏密，无需跑任何重型分割模型。
  3. **淘汰方案**：`gl-react`（年久失修，与新架构 Fabric/JSI 兼容性差）、云端滤镜处理（侵犯隐私且有延迟和服务器成本）。

---

### ADR-05：端侧离线视觉 AI 引擎（永久 \$0 + 0 MB 安装包膨胀方案）

| 候选 AI 方案 | 运营成本 | 安装包体积增量 | 推理延迟与功耗 | 能力覆盖度与决策 |
| :--- | :---: | :---: | :---: | :--- |
| **iOS 原生 `Apple Vision.framework`（轻量 Expo Swift Bridge）** | **永久 \$0** | **0 MB** *(iOS 17+ 系统固件内置)* | **`< 8~12ms`** *(独占 Apple Neural Engine NPU，极省电)* | **✅ 主力采用**！系统原生免费提供：<br>• `VNGenerateForegroundInstanceMaskRequest`（**抠万物主体轮廓**：人、猫狗、餐盘、花卉全支持）；<br>• `VNClassifyImageRequest`（1300 类场景自动识别）；<br>• `VNDetectHumanBodyPoseRequest` + `VNFaceLandmarks2D`（人体 33 点/姿态与防闭眼微笑检测）；<br>• `VNDetectAnimalBodyPoseRequest`（**猫狗 25 点骨骼与正脸朝向追踪**）；<br>• `VNDetectHumanHandPoseRequest`（自拍 **隔空手掌 `✋` 识别**）；<br>• `VNDetectHorizonRequest`（自然地平线倾角）。 |
| **MediaPipe Tasks / `react-native-fast-tflite`** | \$0 | `+18 ~ 35 MB` *(需打包多个 `.tflite/.task` 模型)* | `15 ~ 28ms` | **🔄 作为跨平台接口备份**。通过定义统一的 TypeScript 接口 `IVisionEngine`，iOS 优先走 0MB 的 `AppleVisionEngine`，未来扩展 Android 时无缝挂载 `TFLiteVisionEngine`。 |
| **云端多模态视觉大模型 API (GPT-4o / Cloud VLM)** | **高危（按次扣费）** | 0 MB | `800 ~ 2500ms` *(无法跟手导拍)* | **❌ 彻底淘汰**。违背个人开发者永久零账单红线且需联网传图。 |

---

### ADR-06：`◎ 实况照片 (Live Photo)` 采集、15 帧重选封面与丝绸长曝光方案

针对画板 `C1 ~ C5` 的完整实况照片体验，市面上**没有任何现成跨平台 RN 插件**能完整支持，必须通过 **自定义轻量 Expo Module (`modules/ios-live-photo`)** 原生桥接苹果官方媒体栈：

1. **实况音画同步采集（`C1 / C2`）**：
   - 在原生 `AVCaptureSession` 中同时挂载 `AVCapturePhotoOutput` 与 `AVCaptureMovieFileOutput`（启用 `isLivePhotoCaptureEnabled = true`），按下快门时自动封装带有相同 `AssetIdentifier` 元数据对的 `.HEIC` 主图 + 前后共 `3.0s` `.MOV` 动态短片，通过 `PHPhotoLibrary` 原子写入系统相册——在苹果自带相册与小红书发布页**原生点亮官方 `◎ 实况` 标志**！
2. **相册内 Taptic 动态回放与 15 帧重选未闭眼封面（`C3 / C4`）**：
   - 桥接 iOS 原生 `PHLivePhotoView` 组件实现官方同款按压震动回放；
   - 使用 `AVAssetImageGenerator` 抽取 `.MOV` 前后 3 秒的 15 张高帧缩略图，配合 `Vision` 眨眼评分自动标出最佳睁眼推荐帧（绿点），选定新时间点后重新生成主静态帧替换封面。
3. **手持「丝绸长曝光」慢门特效合成（`C5`）**：
   - 调用 `VNTranslationalImageRegistrationRequest` / `CIAffineTransform` 对实况 3 秒内的约 45~90 帧图像做亚像素手持防抖对齐，再通过 `CoreImage / Metal` 时间域均值混合（Mean Stacking 柔化瀑布流水）或亮部最大值堆栈（Light Trail 夜晚车流光轨），免三脚架一键输出丝滑慢门长曝光大片！

---

### ADR-07：内置双向同步光学相册、48MP 无损 EXIF 回写与光学打卡边框

* **相册数据源（`G1 ~ G6`）**：**`expo-media-library` + iOS `PhotoKit (PHImageManager / PHFetchResult)`**。
  - **为什么不建 App 内部私有 SQLite 图片沙盒？** 因为免费 Apple ID 自签应用每 7 天需续签，一旦用户误卸载重装，沙盒目录会被 iOS 清空导致珍贵照片全丢！直接读写并监听系统 `PhotoKit` 图库（可按拍搭写入的 EXIF `Software = FrameMate` 或自定义系统相簿 `FrameMate 拍搭` 聚合筛选 `全部 / ◎实况 / 同款打卡 / ★收藏`），既拥有完整的内置相册体验，又具备 **100% 永久防丢图安全性**。
* **48MP 内存安全离屏冲洗与 EXIF/GPS 无损移植（`G4 / G7`）**：
  - 使用 iOS 原生 `ImageIO`（`CGImageSourceCopyPropertiesAtIndex` → Skia/CoreImage 离屏色彩与 `±4°` 微旋裁切 / 光学参数白边合成 → `CGImageDestinationAddImage` 原样灌回 `{Exif}`、`{TIFF}`、`{GPS}` 字典并以硬件编码器输出 `.HEIC` / `.JPG`），既不丢失任何一个快门/焦距/地图足迹字段，又比 JS 层 Base64 编解码省 80% 内存！

---

### ADR-08：状态管理、陀螺仪高频流隔离与本地持久化

1. **业务与设置状态**：**`Zustand v5`**。
   - 选择器细粒度订阅（Selector-based），代码量仅为 Redux Toolkit 的 1/5，完美管理四大设置子页（`H3~H6`）、模式状态与机位配方库。
2. **60Hz 高频传感器与手势流隔离铁律（性能关键点！）**：
   - **严禁将 60Hz 陀螺仪原始浮点数每帧写入全局 React State / Zustand 触发整树重渲染**！高频连续动画值（水平仪倾角、双十字准星偏移、双指捏合实时焦段）优先通过 Reanimated `SharedValue` 或局部订阅叶子画布组件更新，仅在跨越语义阈值（如“进入/离开水平锁定”、“横竖握持跨越 90° 边界”）时才触发离散 React 状态更新。
3. **双轨持久化与配方备份**：
   - 轨道 A（`Expo Go`）默认走 `@react-native-async-storage/async-storage`；配置与个人机位配方库通过 `expo-file-system` 新版 `File / Paths` API + `expo-sharing` 支持一键导出/导入 `.json` 文件（`D5 / H6`）。

---

### ADR-09：自动化质量门禁与 Windows → iPhone 免费自签工具链选型

#### 1. 测试与静态检查工具栈
* **类型与代码规范**：`TypeScript 6.0 (strict: true)` + `ESLint (eslint-config-expo)`。
* **核心算法单元测试**：`Jest` + `jest-expo`（专门针对纯函数化的 6 轴三维重力向量解算、防拉伸画幅匹配、`AI ✨` 开关零泄漏导拍状态机、JSON 配方备份防损解析执行毫秒级回归测试）。

#### 2. Windows 端免费刷入无签名 `.ipa` 工具对比（配合 GitHub Actions `macos-latest` 产物）

| 免费自签装机工具 | Windows 兼容性 | 7 天免费证书续签体验 | 推荐定位 |
| :--- | :---: | :--- | :--- |
| **SideStore（首推）** | ✅ 首次在 Windows 用 USB 引导安装一次 | **极佳**！之后无需开电脑，直接在 iPhone 上连 Wi-Fi 即可后台一键刷新 7 天有效期（含全部自定义原生模块）。 | **✅ 轨道 B 长期主力装机方案** |
| **Sideloadly** | ✅ Windows 单文件极简客户端 | 极简稳定：把 GitHub Actions 下载的 `FrameMate-Unsigned.ipa` 拖入窗口输普通免费 Apple ID 1 分钟刷入手机；每 7 天连电脑或局域网重刷一次。 | **✅ 轨道 B 最快首次刷机验证工具** |
| **Expo Go（App Store 直下）** | ✅ 无需任何签名，Windows 敲 `npx expo start` 扫码即跑 | **永久不过期**！支持阶段一全部白玻璃 UI、陀螺仪、相册叠图与设置流程调试。 | **✅ 轨道 A 日常 UI 极速开发底座** |

---

## 三、 全量依赖清单、包体积预算与开源许可证合规审计表

> **审计结论**：全栈依赖 **100% 为 `MIT` 或 `Apache-2.0` 宽松商业友好协议**，无任何 `GPL` 传染风险或付费 SDK 依赖。

| 依赖包 / 模块名称 | 所属轨道 | 核心用途 | 开源许可证 | 预估原生包体积增量 |
| :--- | :---: | :--- | :---: | :---: |
| `expo` (`~58.1`) & `react-native` (`0.88`) | A + B | 跨平台核心运行时与 Expo Modules Swift 插件桥接底座 | `MIT` | 基础框架底座 |
| `expo-blur` | A + B | iOS 原生 `UIVisualEffectView` 冰晶白透液态毛玻璃渲染 | `MIT` | `< 0.1 MB` (系统内置) |
| `expo-camera` | A (兜底) | 轨道 A 在 `Expo Go` 中的免编译真机取景与拍照适配器 | `MIT` | `< 0.3 MB` |
| `expo-sensors` & `expo-haptics` | A + B | 60Hz `DeviceMotion` 6 轴姿态解算 + 三级 Taptic 线性马达震动 | `MIT` | `< 0.2 MB` |
| `expo-media-library` & `expo-image-picker` | A + B | 系统 `PhotoKit` 相册双向同步、参考网图导入与防丢直存 | `MIT` | `< 0.3 MB` |
| `expo-file-system` & `expo-sharing` | A + B | 个人机位配方库 `.json` 备份导出/恢复与临时缓存清理 | `MIT` | `< 0.2 MB` |
| `expo-speech` | A + B | 调用 iOS `AVSpeechSynthesizer` 0MB 离线免费中文语音导拍 | `MIT` | `< 0.1 MB` (系统内置) |
| `react-native-svg` | A + B | 12 套全题材矢量构图模板、四向黄金螺旋、水平仪与动态透视线 | `MIT` | `~0.6 MB` |
| `react-native-reanimated` & `gesture-handler` | A + B | 120Hz UI 线程双指变焦弧盘、AF/AE 分离手势、90° 弹簧转图标 | `MIT` | `~1.4 MB` |
| `zustand` & `@react-native-async-storage/async-storage` | A + B | 细粒度响应式状态管理与设置/配方本地持久化 | `MIT` | `< 0.1 MB` |
| `react-native-vision-camera` (`v4`) | 仅轨道 B | 物理多摄锁定防跳微距、硬件阻尼变焦、JSI 零拷贝实时帧处理器 | `MIT` | `~1.8 MB` |
| `@shopify/react-native-skia` | 仅轨道 B | 60fps 峰值对焦/斑马纹/建筑线稿/6款胶片色彩 SKSL 着色器与光学边框合成 | `MIT` | `~4.8 MB` |
| `modules/ios-vision-livephoto` *(自研 Swift 插件)* | 仅轨道 B | 桥接 iOS 系统 `Apple Vision` (抠万物/识景/姿态/防眨眼) + `PHLivePhoto` (实况采集/15帧选封面/丝绸长曝光) + `ImageIO` EXIF 回写 | 自研自有 (`Apple SDK`) | **`< 0.2 MB` (0MB 模型膨胀！)** |
| `jest` / `jest-expo` / `eslint` / `typescript` | 仅开发期 | L1 静态类型规范检查与 L2 核心几何/状态机单元测试（不打入安装包） | `MIT` / `Apache-2.0` | `0 MB` |

---

## 四、 核心性能、功耗与稳定性技术预算（Technical SLA）

开发与 PR 性能验收必须严守以下量化指标：

1. **安装包净增量控制**：得益于 100% 榨干 iOS 系统内置 `Apple Vision` 神经网络与 `UIVisualEffectView` 毛玻璃，整包编译后的 `.ipa` 体积严格控制在 **`< 25 MB`**（远小于同类塞入多个第三方大模型的 `150MB+` 相机软件）。
2. **帧率与快门响应指标**：
   - 取景预览、白玻璃滑动与陀螺仪水平仪跟随：**稳定 `60 FPS`**；
   - 前台快门按压反馈时滞：**`< 50 ms`**（耗时的 48MP 胶片着色、`±4°` 自动微旋扶正与 EXIF 回写 100% 走后台串行异步队列，限制并发数为 `1`，避免连续狂按快门时同时在内存展开多张 48MP 位图导致 iOS 内存超限闪退！）。
3. **内存峰值红线**：
   - 常态取景内存占用 **`< 140 MB`**；后台冲洗单张 48MP 成片或合成实况丝绸长曝光时峰值内存 **`< 280 MB`**，冲洗完毕立即显式释放离屏 `SkImage / CGImage` 句柄。
4. **`AI ✨` 开关功耗隔离指标**：
   - 顶部切至 `AI 关 · 纯工具` 时，必须在 `100ms` 内彻底注销 `Vision` 帧处理器回调与语音监听器，使 NPU 占用率归 **`0%`**。
