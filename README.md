# Wild Pals 双语动物地图

项目采用 pnpm 11、TypeScript 严格模式、React 19 和 Three.js。Vite 用于开发和静态构建。运行时只需要浏览器和静态文件，不需要应用服务器、数据库、密钥或自建 API。

## 开发与验证

使用 Node.js 24 LTS 或本项目已测试的 Node.js 26，安装 package.json 指定的 pnpm 版本。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

- `pnpm typecheck` 执行类型检查。
- `pnpm build` 检查类型后生成 dist。
- `pnpm preview` 在本地预览 dist。
- `pnpm test` 在构建后运行，需要本机 Chrome。测试自动启动静态预览，接管音频播放回调，验证中英文三次朗读和地图操作。真实音色和发声仍需在目标设备试听。

## 静态部署

把 dist 中的内容上传到静态托管目录，用 HTTP 或 HTTPS 访问 index.html。资源使用相对路径，可部署到子目录。无需在生产环境运行 Node.js。语音使用随包发布的 mp3（src/audio），任何设备音色和音量一致，无需设备语音包，也不依赖联网或本机 TTS 服务。浏览器语音仅作为音频加载失败时的兜底。首次播放仍需用户点按，这是移动端自动播放策略的要求。

## 代码与素材

- src/main.tsx 管理 React 界面、语言、园区与交互状态。
- src/map.ts 管理 Three.js 相机、地图、命中测试、缩放和拖动。
- src/catalog.ts 管理 76 个中英文词条、六个园区和展馆环境。src/useSpeech.ts 播放 src/audio 中的预生成语音：动物名连读三次，介绍面板里的「听讲解」播一遍 src/audio/info 中的长介绍。缺文件时退回浏览器语音。
- scripts/normalize-pace.py 按每种语言的中位语速用 atempo 微调讲解音频（单次、上限约 ±30%，音高不变），.pace.json 记录已处理过的条目，重复运行不会叠加拉伸。
- scripts/narrate.py 用本机 Qwen3-TTS（~/AI/Qwen3-TTS）批量生成语音。运行 `~/AI/Qwen3-TTS/.venv/bin/python scripts/narrate.py` 只补缺失的条目，也可指定条目名如 `african-lion-en`。动物名写入 src/audio/{key}-{en|zh}.mp3，展馆简介写入 src/audio/info/{key}-{en|zh}.mp3。
- 首页显示 18 只代表动物。点击园区名称进入该区首个展馆，点击动物直接进入对应展馆。图鉴支持中英文搜索。可直接打开 `/#giant-panda` 和 `/#beluga-whale` 等地址。
- src/scenes 存放两张总览图、展馆背景、熊猫进食图和补全树枝后的考拉与长臂猿图。land、sea 和 woods 各含四个环境，渲染时通过纹理坐标选取。相近动物复用环境，独立加载各自的贴图。
- vite.config.ts 禁用 public 目录整体复制。src/catalog.ts 引入 public/assets/images 中的 512 和 1024 WebP，PNG 母图和 CSV 记录不进入 dist。发布前请复核素材许可和动物特征。
- docs 中保留双语图鉴、素材规范和 CSV 清单。素材扩充计划与当前运行版本分别管理。

## 观察视角和动物介绍

全部 76 个动物展馆按需加载 3D 模型。鼠标或单指左右拖动可连续旋转 360°，上下拖动调整俯仰，播放按钮控制自动旋转。「看原图」可切回二维图。模型加载失败时自动显示图片，支持滚轮或双指缩放，放大后可拖动平移。

河马、亚洲象、大熊猫、巨嘴鸟和鲸鲨的模型原件位于 public/assets/images。运行 `node scripts/prepare-models.mjs` 批量生成 src/models/*-web.glb，保留原始材质和贴图。脚本针对当前模型的缓冲布局编写。非洲狮、白犀牛和帝企鹅使用独立脚本生成。在项目根目录执行以下命令。

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python scripts/build-lion.py
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python scripts/build-emperor-penguin.py
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python scripts/build-white-rhino.py
```

非洲狮脚本会继续运行 `scripts/rig-lion.py`，生成带 24 根骨骼的 `art/african-lion.blend` 和网页 GLB。重新生成会覆盖这两个文件。在 Blender 的动作编辑器中选择 Idle（6 秒）或 Walk（1.4 秒）。网页用 Three.js AnimationMixer 播放内嵌动作，点击“行走”切换到原地步行，点击“站立”恢复待机。构建后可运行 `node scripts/check-lion.mjs` 检查蒙皮、骨骼关键帧、循环衔接、动作切换和手机布局。

三个脚本共用 scripts/project-animal.py，使用 Blender 5.3 细分 src/models 中对应的原始网格，把 PNG 原图投影到可见表面，并保留遮挡区域的原网格颜色。网页仅加载导出的 *-web.glb。

其余 68 种动物共用自动对齐流程。执行 `python3 scripts/build-missing.py` 按图鉴编号逐个生成，跳过已有网页模型和 Blender 文件的动物。可通过环境变量 `BLENDER` 指定可执行文件。单独重建剑羚可执行以下命令，将 oryx 换成其他动物的 key 即可重建对应模型。

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python-exit-code 1 --python scripts/build-catalog.py -- oryx
```

脚本用原网格的可见顶点颜色对齐 PNG，生成 1536 × 1536 贴图，再导入 GLB 验证网格并写入 art 目录。单张图未覆盖的表面沿用旧网格颜色，侧面和背面的细节可能少于正面。剑羚单独调整了角和头部动作，其余共用轻微呼吸或水中浮动效果。

构建后运行 `node scripts/preview-catalog.mjs` 补齐缺失的展馆截图并生成 [预览图集](art/index.html)。指定 key 可更新单个截图，例如 `node scripts/preview-catalog.mjs oryx`。art 目录不参与网页部署。

src/profiles.ts 按同一编号记录双语栖息地、食物和观察要点。桌面默认展开，手机点“动物介绍”查看。文字和图片均在构建时打包，页面无需访问外部数据服务。

延伸阅读包括[圣迭戈动物园的羚牛介绍](https://animals.sandiegozoo.org/animals/takin)、[蒙特雷湾水族馆的花园鳗介绍](https://www.montereybayaquarium.org/animals-the-ocean/animals-a-to-z/garden-eels)及[日本蜘蛛蟹介绍](https://www.montereybayaquarium.org/animals-the-ocean/animals-a-to-z/japanese-spider-crab)、Animal Diversity Web 的[川金丝猴](https://www.animaldiversity.org/accounts/Rhinopithecus_roxellana/)和[黑叶猴](https://animaldiversity.org/accounts/Trachypithecus_francoisi/)资料，以及 [NOAA 白鲸科普](https://www.fisheries.noaa.gov/species/beluga-whale/science)。
