# FrameMate 拍搭 — 全场景智能辅助拍照相机 (Milestone 1)

专为 **Windows 开发电脑 + iPhone 真机（无 Mac）+ 永久 $0 零账单** 打造的全题材辅助拍照相机。

- 📘 **完整产品需求与技术架构终版蓝图 (V3.3)**：[docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)
- ⚙️ **GitHub Actions 免费云端 iOS 无签名包构建流水线**：[.github/workflows/build-ios-dev-client.yml](./.github/workflows/build-ios-dev-client.yml)

## 已落地核心特性（阶段一底座）

- **「纯工具底座 + `AI ✨` 一键增强开关」双层解耦**：
  - 关闭 `AI` 时：零推理开销、极低功耗纯传感器与光学构图工具相机；
  - 开启 `AI ✨` 时：激活端侧离线多题材导拍提示、无损区间平滑自动变焦（双指捏合屏幕即刻退让手动接管）、逆光/天空防过曝一键 EV 救场与离线语音播报。
- **全题材四大场景 + 12 套内置矢量构图模板**：覆盖 **人像打卡 · 风光城市建筑 · 美食桌面静物 · 宠物花卉微距**。
- **无万向节死锁 6 轴陀螺仪融合引擎**：
  - 实时横滚角水平仪（归零触发线性马达微震动）；
  - 手机平放朝下自动切换 **90° 美食/静物俯拍双十字准星**；
  - 建筑模式联动俯仰角动态绘制 **双点透视汇聚防歪参考线**；
  - 横握手机拍风光时界面不黑屏翻转，所有图标 **原地 90° 丝滑阻尼旋转**。
- **防拉伸网图叠拍 + 帮拍防误触锁定**：从相册导入任意比例参考图自动匹配 `4:3 / 1:1 / 3:2 / 16:9` 画幅（绝不拉伸变形），支持一键切换 `主体轮廓 / 建筑结构线 / 原图半透明` 及「锁定机位交给朋友拍」。
- **自拍与专业监看套件**：多色温屏幕柔光补光框（冷白皮/暖日落/蜜桃粉）、灵动岛下方眼神防飘引导光点、6 款全题材光学/胶片色彩、实时直方图、双阈值斑马纹与联动 `MF` 滑块的峰值对焦。
- **零时滞异步冲洗 + 防丢图存储**：前台快门秒回弹不卡连拍，纯净成片直存 iPhone 系统「照片」图库，点击左下角缩略图可开启 **「参考图 vs 实拍成片」左右同屏 / 重叠擦除对比**，个人收藏配方支持一键导出 `.json` 备份。

---

## 在 Windows + iPhone 上免费真机运行指南

### 轨道 A：今日 30 秒在 iPhone 真机预览（无需编译）
1. 在你的 iPhone App Store 免费下载安装 **`Expo Go`**。
2. 确保 iPhone 与当前 Windows 电脑连接在 **同一个 Wi-Fi**（若校园网/路由器隔离，可在启动命令后加 `--tunnel`）。
3. 在工程目录下启动开发服务器：
   ```powershell
   cd C:\Users\MSN\.gemini\antigravity\scratch\framemate
   npx expo start
   ```
4. 打开 iPhone 系统自带「相机」扫描终端里出现的二维码，点击跳转到 `Expo Go` 即可真机体验！

### 轨道 B：免费云编译自定义原生基座 `.ipa`（阶段二解锁底层 GPU 帧着色器）
工程已内置 [`.github/workflows/build-ios-dev-client.yml`](./.github/workflows/build-ios-dev-client.yml)：将本仓库推送至 GitHub 后，可由 GitHub 免费的 `macos-latest` 云端构建出无签名 `.ipa`，下载到 Windows 后使用免费工具 **Sideloadly / SideStore** 配合普通 Apple ID 装入 iPhone，日常开发继续局域网秒级热更新。
