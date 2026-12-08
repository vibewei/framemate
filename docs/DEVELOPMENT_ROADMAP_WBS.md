# FrameMate 拍搭 — 分阶段 · 分功能点原子级开发拆解计划 (WBS V1.0)

> [!IMPORTANT]
> **执行铁律（拒绝大爆炸式混改）**：
> 全项目严格拆解为 **6 大递进阶段 · 24 个原子功能点（`F01 ~ F24`）**。
> 推进过程中必须严格遵守 **「一次只开发 1 个功能点 → 独立分支 (`feat/f01-...`) → 仅改动该功能点声明的模块范围 → 通过单点验收标准 → 合并回 `main` 后再开启下一功能点」**，从根源上杜绝代码纠缠、回归破坏与进度失控。

---

## 一、 六大阶段递进依赖总图

```mermaid
flowchart LR
    P0["阶段 0 (F01-F03): 质量门禁与冰晶白玻璃令牌底座"] --> P1["阶段 1 (F04-F08): 核心相机壳层与 AF/AE/变焦专业手势"]
    P1 --> P2["阶段 2 (F09-F12): 四大题材构图、6轴陀螺仪与防拉伸叠拍"]
    P2 --> P3["阶段 3 (F13-F16): 四屏设置中心与内置双向光学相册 (发布 v0.1.0)"]
    P3 --> P4["阶段 4 (F17-F20): 原生基座、60fps Skia监看与胶片异步冲洗 (发布 v0.2.0)"]
    P4 --> P5["阶段 5 (F21-F24): 原生实况照片全链路与 0MB 离线 Vision AI (发布 v0.3.0)"]
```

---

## 二、 24 个原子功能点（Feature Points）逐项拆解与验收矩阵

### 阶段 0：工程防错护栏与冰晶白玻璃设计底座（共 3 个功能点 · 零业务耦合）

| 功能点编号 | 单一功能点名称 | 前置依赖 | 关联 UI 画板 | 严格限定的文件改动边界 | 单点完成验收标准 (DoD) |
| :---: | :--- | :---: | :---: | :--- | :--- |
| **`F01`** | **自动化测试框架与快速 PR CI 门禁搭建** | 无 | 工程基建 | `package.json`, `jest.config.js`, `.github/workflows/ci-quality.yml`, `build-ios-dev-client.yml` | `npm test` 与 `npm run typecheck` 本地跑通；GitHub PR 自动触发 30s 快速检查；重型 macOS `.ipa` 打包改为仅手动/Tag 触发。 |
| **`F02`** | **四大核心纯数学与状态算法抽离及单测全覆盖** | `F01` | 底层算法 | `src/utils/imuMath.ts`, `src/utils/aspectRatio.ts`, `src/services/sceneCoachEngine.ts`, `__tests__/*.test.ts` | 陀螺仪 3D 重力无死锁解算、画幅防拉伸匹配、`AI ✨` 开关零泄漏状态机、配方 JSON 防损解析全部抽为纯函数，Jest 覆盖率 `≥ 90%` 全绿。 |
| **`F03`** | **冰晶白透液态玻璃设计令牌与四大原子容器** | `F01` | 全局材质 | `src/theme/tokens.ts`, `src/components/glass/*` | 100% 落地 V2.2 材质令牌；封装 `LiquidGlassPill`、`LiquidGlassDock`、`LiquidGlassSheet`、`OutOfFrameFrostedMatte`，自带强光可读暗影与 `≥ 44pt` 热区。 |

---

### 阶段 1：基础光学相机壳层与专业触控手势（共 5 个功能点 · `Expo Go` 真机即刻可验）

| 功能点编号 | 单一功能点名称 | 前置依赖 | 关联 UI 画板 | 严格限定的文件改动边界 | 单点完成验收标准 (DoD) |
| :---: | :--- | :---: | :---: | :--- | :--- |
| **`F04`** | **冰晶启动页、双权限引导卡与被拒恢复流** | `F03` | `A1, A2, A4` | `src/components/onboarding/SplashView.tsx`, `PermissionGateCard.tsx` | 未授权相机/相册时展示白磨砂零上传隐私说明卡；被拒后提供一键跳系统设置恢复卡，拒绝相册仍可正常取景不卡死。 |
| **`F05`** | **全屏穿底取景窗、超取景框白磨砂遮幅与 90° 横拍转图标** | `F02, F03` | `Zone C, H2` | `src/components/camera/OpticalViewfinderStage.tsx`, `RotatableIcon.tsx` | 彻底移除上下死黑块实现画面穿底；切换 `4:3 / 1:1 / 3:2 / 16:9` 平滑过渡白磨砂遮幅；横握手机 90° 屏幕不闪黑、图标原地弹簧旋转。 |
| **`F06`** | **顶部全局玻璃胶囊栏与 `⌄` 下拉快捷控制托盘** | `F03, F05` | `Zone A, H1` | `src/components/camera/TopGlassBar.tsx`, `QuickControlTray.tsx` | 顶栏常驻 `✨AI`、`◎实况`、`画幅`、`⌄`、`⚙️`；点 `⌄` 下拉展开网格快选、闪光灯、3s/10s 定时、水平仪、48MP 档位与 EV 滑条。 |
| **`F07`** | **专业触控手势 ①：AF 对焦框与 AE 测光圆分离双环 + 锁定** | `F05` | `B7` | `src/components/camera/FocusExposureSplitReticle.tsx` | 单指点选出现对焦测光框，拖拽可将翠绿 `□ AF 对焦框` 与珠光白 `☀️ AE 测光圆` 分离独立定位，长按触发 `AE/AF 锁定` 徽章与震动。 |
| **`F08`** | **专业手势 ②：双指弧形变焦盘、拇指焦段条、悬浮快门坞与新手蒙版** | `F05, F06` | `B8, A3, Zone D/E` | `src/components/camera/ArcZoomRuler.tsx`, `ThumbFocalStrip.tsx`, `FloatingShutterDock.tsx`, `OnboardingCoachMarks.tsx` | 双指捏合展开带 `2.5x 无损上限线` 弧形刻度盘并自动退让 AUTO 变焦；落地 `.5/1/2x/3` 焦段槽、微距锁、悬浮水晶双环快门及首次 3 步聚光灯指引（每个组件文件严格 `≤ 350 行`）。 |

---

### 阶段 2：全题材几何构图、陀螺仪联动与参考网图叠拍系统（共 4 个功能点 · `Expo Go` 真机可验）

| 功能点编号 | 单一功能点名称 | 前置依赖 | 关联 UI 画板 | 严格限定的文件改动边界 | 单点完成验收标准 (DoD) |
| :---: | :--- | :---: | :---: | :--- | :--- |
| **`F09`** | **6 类构图网格与 6 轴陀螺仪水平仪/俯拍双十字/动态透视线** | `F02, F05` | `B3, B4, B5` | `src/components/overlays/CompositionGridOverlay.tsx`, `PitchScaleBar.tsx` | 九宫格、四向翻转黄金螺旋、对角线、边缘标尺正常切换；平视横条水平仪、平放 **90° 俯拍双十字**、**-45° 美食角刻度吸附**、**建筑仰拍动态双点透视线**全部精准跟手并在归零时触发微震动。 |
| **`F10`** | **四大题材胶囊轨与 12 套内置矢量构图模板库** | `F03, F09` | `Zone B, B1~B6, D1` | `src/components/camera/SceneCoachTrack.tsx`, `SvgTemplateArtwork.tsx`, `TemplateLibrarySheet.tsx` | 人像/风光建筑/美食/宠物微距 12 套矢量轮廓自适应画幅渲染；水平与目标倾角对齐时，轮廓线、提示胶囊与水晶快门内芯同步化为翡翠冰透绿。 |
| **`F11`** | **相册网图防拉伸叠拍工作台、机位配方命名保存与 JSON 备份** | `F03, F10` | `D2, D3, D5` | `src/components/reference/ReferenceOverlayLayer.tsx`, `ReferenceTunerSheet.tsx`, `SaveRecipeModal.tsx` | 导入任意长宽比网图自动匹配白磨砂遮幅 **100% 零拉伸变形**；支持透明度/缩放/镜像调节、一键打包焦段倾角存为配方、收藏夹管理与 `.json` 导出恢复。 |
| **`F12`** | **「🤝 帮拍防误触锁定」极简态与前后置自拍三件套** | `F08, F10` | `D4, E1, E3` | `src/components/overlays/FriendLockBullseye.tsx`, `SelfieSoftLightRing.tsx`, `RearVoiceCoachCard.tsx` | 开启帮拍锁定后冻结全部参数仅留中央变绿瞄准镜（长按 1.5s 解锁）；自拍模式点亮三色温磨砂柔光环、灵动岛下方呼吸眼神光点及后置盲拍离线语音导航。 |

---

### 阶段 3：四屏全局设置家族与内置双向同步光学相册（共 4 个功能点 · 交付 M1 `v0.1.0` 基线！）

| 功能点编号 | 单一功能点名称 | 前置依赖 | 关联 UI 画板 | 严格限定的文件改动边界 | 单点完成验收标准 (DoD) |
| :---: | :--- | :---: | :---: | :--- | :--- |
| **`F13`** | **四屏冰晶白磨砂相机全局设置中心** | `F03, F06` | `H3, H4, H5, H6` | `src/screens/settings/SettingsHomeModal.tsx`, `QualityLiveSubpage.tsx`, `AiButtonsSubpage.tsx`, `DiagBackupSubpage.tsx` | 一级导航主页与三大独立二级页流畅切换；全部配置项双向绑定持久化 Store；四项权限实时健康绿灯自检面板与临时缓存清理正常工作。 |
| **`F14`** | **内置光学相册 ①：系统图库双向同步分类照片墙与多选管理** | `F03, F08` | `G1, G2` | `src/screens/album/OpticalAlbumModal.tsx`, `AlbumGridItem.tsx`, `AlbumBatchBar.tsx` | 前台零卡顿拍照直存系统相册并实时映射至内置相册墙；支持 `全部/◎实况/同款/★收藏` 筛选及多选批量系统分享、加星收藏、删除。 |
| **`F15`** | **内置光学相册 ②：48MP 无级缩放检视、上滑光学档案与一键复刻同机位** | `F14` | `G3, G4` | `src/screens/album/PhotoDetailViewer.tsx`, `ExifArchiveSheet.tsx` | 单张大图支持双指无级放大检视细节；上滑展示镜头焦距/ISO/快门/地图卡片，点击 **「✨ 套用此照片焦段与倾角再拍一张」** 精准回填取景器配方。 |
| **`F16`** | **内置光学相册 ③：双模同款对比页与极简光学参数打卡水印边框** | `F11, F15` | `G6, G7` | `src/screens/album/ReferenceCompareView.tsx`, `OpticalWatermarkExporter.tsx` | 支持「左右双屏并排 ⇄ 中间把手滑动擦除」对比参考图与实拍成片；支持套用「经典光学白边 / 冰晶透明参数栏」生成带真实 EXIF 铭牌的新图存入相册（**通过 L3 真机全量核对表，打 `v0.1.0` Tag！**）。 |

---

### 阶段 4：原生开发基座、60fps Skia 着色器与胶片异步冲洗（共 4 个功能点 · 交付 M2 `v0.2.0`！）

| 功能点编号 | 单一功能点名称 | 前置依赖 | 关联 UI 画板 | 严格限定的文件改动边界 | 单点完成验收标准 (DoD) |
| :---: | :--- | :---: | :---: | :--- | :--- |
| **`F17`** | **双轨相机原生适配器 (`VisionCamera v4`)、物理微距锁与音量键拦截** | `F16` | 硬件基座 | `src/camera-adapter/*`, `modules/ios-hardware-buttons/*` | GitHub Actions 免费云打包无签名 `.ipa` + Windows 自签刷入 iPhone 跑通局域网热更新；物理镜头微距防跳锁死生效；物理音量 `+/-` 键静默触发快门/连拍/变焦且不弹系统音量条。 |
| **`F18`** | **Skia 60fps 原始感光 RGB/Luma 直方图、双档斑马纹与四色峰值着色器** | `F17` | `F1` | `src/shaders/monitor.sksl`, `src/components/pro/LiveRawHistogram.tsx` | 预览保持 60fps 满帧；直方图与 95%/70% 流动斑马纹严格基于套滤镜前的原始感光数据实时渲染；支持翠绿/红/黄/蓝四色峰值边缘勾勒。 |
| **`F19`** | **PRO 精密光学刻度拨盘（`MF` 联动 `2.5x` 峰值放大窗）与建筑线稿着色器** | `F18` | `F2, F3, D2` | `src/components/pro/OpticalDialRuler.tsx`, `FocusLoupePiP.tsx`, `src/shaders/structure_edges.sksl` | 按住拖动 `MF` 刻度尺时中央自动浮现 `2.5x` 峰值放大圆窗；ISO/快门/白平衡 K 值尺精准驱动硬件；建筑参考网图 `<5ms` GPU 实时提取几何结构线并可调疏密。 |
| **`F20`** | **6 款零磨皮光学胶片色卡、串行异步冲洗、`±4°` 自动扶正与 EXIF 无损回写** | `F18` | `F4, B8` | `src/shaders/film_luts.sksl`, `src/photo-pipeline/asyncDevelopQueue.ts`, `modules/ios-imageio-exif/*` | 6 款胶片色实时预览与离屏高清渲染一致；后台串行队列（并发锁=1，峰值内存 `<280MB`）完成滤镜 + `±4°` 地平线微旋扶正 + ImageIO 原始 EXIF/GPS 100% 无损写回（**打 `v0.2.0` Tag！**）。 |

---

### 阶段 5：iOS 原生 `◎ 实况照片` 与 `0MB Apple Vision` 离线智能增强（共 4 个功能点 · 交付 M3 `v0.3.0`！）

| 功能点编号 | 单一功能点名称 | 前置依赖 | 关联 UI 画板 | 严格限定的文件改动边界 | 单点完成验收标准 (DoD) |
| :---: | :--- | :---: | :---: | :--- | :--- |
| **`F21`** | **iOS 原生 `◎ 实况照片 (PHLivePhoto)` 前后 1.5s 采集与端稳防糊提示** | `F17` | `C1, C2` | `modules/ios-live-photo/LivePhotoCapture.swift`, `src/components/camera/LiveCaptureBadge.tsx` | 顶栏三态开关驱动原生 `.HEIC + 3.0s .MOV` 配对采集并写入系统相册，在苹果自带相册与小红书直接点亮官方 `◎ 实况` 徽标；拍后亮起 1.5s 端稳胶囊。 |
| **`F22`** | **实况照片 Taptic 回放、15 帧重选未闭眼封面与手持丝绸长曝光合成** | `F15, F21` | `C3, C4, C5` | `modules/ios-live-photo/LivePhotoEditor.swift`, `src/screens/album/LiveKeyframePicker.tsx` | 内置相册长按 Taptic 回放音画；支持 15 帧时间轴滑动替换主封面；CoreImage 亚像素对齐堆栈一键合成手持瀑布/车流「丝绸长曝光」特效。 |
| **`F23`** | **`Apple Vision` 0MB 离线桥接 ①：抠万物发光轮廓与 `1.5s` 防抖自动识景** | `F17` | `D2, B1~B6` | `modules/ios-vision-bridge/SubjectMaskAndScene.swift` | 零模型包体积膨胀：相册参考图一键精准抠出人/猫狗/餐盘/花朵发光外轮廓；实时取景 `1.5s` 稳态自动切换四大题材导拍规则；关闭 `AI ✨` 时 NPU 占用瞬归 `0%`。 |
| **`F24`** | **`Apple Vision` 0MB 离线桥接 ②：无损自动变焦伺服、防废片/手势快门、连拍挑片与温控保护** | `F20, F23` | `B2, B6, E2, G5, A4` | `modules/ios-vision-bridge/PoseFaceHand.swift`, `src/auto-servo/*`, `src/screens/album/BurstSmartPicker.tsx` | 端稳自动无损平滑变焦（`≤2.5x / Pro 5.0x`，捏合屏幕立即退让）+ 逆光/天空自动 EV；人像防眨眼微笑抓拍、猫狗看镜头抓拍、隔空手掌 `✋` 3s 快门、连拍簇 AI 绿点挑片及夏季高温自动降帧全面闭环（**打 `v0.3.0` 正式版 Tag！**）。 |
