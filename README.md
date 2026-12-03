# 枫叶祈愿所

React + TypeScript + Vite + pnpm。一个轻量的 IRCC 三拜仪式。

## 开发

需要 Node.js 22.12+ 和 pnpm 10.33.2。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

默认开发地址 http://127.0.0.1:5173，以终端输出为准。

```sh
pnpm build
pnpm preview
```

无法启动本地服务时，可生成内嵌图片和音乐的单文件预览：

```sh
pnpm preview:file
```

直接用浏览器打开 `qa/preview.html`。

## 当前体验

- 移除左上角品牌图标与文字，加拿大国旗贴齐页面左上角、保持水平，按原比例铺满左半屏宽度；人物持香位于右侧，面向国旗。取消倾斜画框与周围小装饰。
- 点击人物或键盘 Enter / Space，自动完成一拜、再拜、三拜，约 9.6 秒。
- 九张透明关键姿势通过 WebGL 网格连续补间，以头部位置引导上半身移动，画布下方固定。requestAnimationFrame 同步动作与三拜进度，慢起、俯身、停顿、缓起。预先解码全部图片；预乘透明度混合避免普通交叉淡化的透明度下陷。WebGL 不可用或初始化失败时，在独立画布上降级为 Canvas 加法交叉淡化；上下文丢失时显示直身图，仪式计时继续。
- 动画进行中忽略重复触发；礼成后可再次点击。
- 第三拜完成后，全屏枫叶雨：桌面 210 片、手机 110 片，大小、落速与翻转各异。Canvas 覆盖视口且不接收鼠标事件，结束或重新祈愿时停止动画并释放监听。减少动态效果模式只显示直身人物和阶段文字，不播放枫叶雨。
- 不要求填写或选择心愿；大家在心中默念。不新增记录，也不删除旧版已有的浏览器记录。
- 加拿大国歌《O Canada》器乐录音作为循环背景音乐，第一次点击人物时开始播放。右上角可以播放 / 暂停，暂停后再次祈愿保持安静。
- 播放失败时提供重试提示，仪式仍可完成。
- 手机和短屏响应式布局、可见键盘焦点、实时阶段播报、减少动态效果支持。

## 文件

- `src/main.tsx`：简化界面、三拜状态与音频控制。
- `src/styles.css`：左右分区布局、响应式和整体人物阴影。
- `src/PrayerCharacter.tsx`：图片预加载、动画时钟、画布切换与资源清理。
- `src/prayer-renderer.ts`：WebGL 补间绘制与独立 Canvas 降级；跨着色器参数使用一致的显式精度。
- `src/bow-motion.ts`：姿势网格、缓动曲线和三拜时钟。
- `src/MapleRain.tsx`：全屏 Canvas 枫叶雨与清理逻辑。
- `public/assets/prayer-incense.png`：1024 × 1536 高清透明直身人物。
- `public/assets/prayer-bow-{05,10,20,30,40,52,60,65}.png`：八张独立俯身与过渡帧，画布尺寸与透明通道和原图相同。
- `public/assets/bow-prompts.json`、`public/assets/bow-inbetween-prompts.json`：内置 image_gen 的完整生成提示。
- `src/bow-sequence.json`：网站、单文件预览和动作对照页共用的九帧列表。深拜停留约 0.7 秒，三拜总时长为 9.6 秒。
- `tests/bow-motion.test.mjs`：三拜时序、补间网格无翻折、固定脚部和帧边界连续性检查；运行 `pnpm test`。
- `public/assets/o-canada.ogg`：随站点托管的国歌曲目，播放不依赖第三方服务。
- `public/assets/ATTRIBUTION.md`：音频来源与素材说明。
- `scripts/make-preview.mjs`：由生产构建生成单文件预览。

## 验证与部署

本次 `pnpm preview:file` 通过 TypeScript 和 Vite 生产构建。`pnpm test` 的八项检查通过，覆盖 WebGL 不可用、上下文异常、编译失败、链接失败的回退，以及跨着色器精度一致性；同时验证三拜时序与深拜停顿、全部相邻姿势的中间网格无翻折及固定脚部、运动边界连续性。九张图片和国歌已内嵌至预览文件。

新版浏览器启动受当前环境限制，尚未完成 WebGL 实际播放、手机布局截图和动态观感验收。数学连续性检查不代表已完成视觉验收；独立生成的姿势细节仍可能存在轻微变化。

当前执行环境不能监听本地端口，也无法解析 Sites Git 仓库域名，线上发布尚未完成。`.openai/hosting.json` 仅保存已创建的项目标识。

透明纹理上传参考：[MDN pixelStorei](https://developer.mozilla.org/en-US/docs/Web/API/WebGLRenderingContext/pixelStorei)。

加载修复：旧版顶点与片元着色器中共享参数的默认精度不同，存在链接失败路径；初始化异常与图片加载异常共用提示，导致显示“人物加载失败”。现已统一共享声明精度，并在初始化失败时使用独立 2D 画布继续仪式。参考 [WebKit 精度一致性检查](https://bugs.webkit.org/show_bug.cgi?id=125546)。

## Vercel 部署

项目已包含 `vercel.json`：Vite、`pnpm build`、输出目录 `dist`。安装依赖保留自动检测，使用已提交的 `pnpm-lock.yaml`；不要把安装命令覆盖成不指定版本的 `pnpm install`。

1. 将此项目推送到 GitHub，然后在 Vercel 导入该仓库。
2. 当前 Git 仓库根目录就是本机的 `mvp/`，因此导入这个仓库时 Root Directory 留为 `.`。如果以后改为提交整个上层目录，则选择 `mvp`。
3. Node.js 选择 22.x。要严格使用 `packageManager` 指定的 pnpm 10.33.2，在项目环境变量中设置 `ENABLE_EXPERIMENTAL_COREPACK=1`。
4. 点击 Deploy。现在无需数据库或业务密钥。

当前配置仅准备完成，尚未发布，也未关联 Git 远程仓库。以后添加后端时再配置 API 与数据库；当前没有设置覆盖所有请求的重写规则。

参考：[Vercel 构建设置](https://vercel.com/docs/builds/configure-a-build)、[包管理器检测](https://vercel.com/docs/package-managers)。
