# DSH-EDU 官网 · 把课件变成期末分数

DSH-EDU 是大学生的开源 AI 练习册。导入课件，让 AI 照着例题出新题。练到不用提示也能做对。

**[在线试做一道题](https://dsh-edu.com/#practice)** · [下载 macOS / Android 客户端](https://dsh-edu.com/#download) · [全部版本](https://github.com/PolyPilot-Lab/dsh-edu/releases) · [应用源码](https://github.com/PolyPilot-Lab/dsh-edu)

[![打开 DSH-EDU 官网，试做一道来自课件的定积分练习](public/og.jpg)](https://dsh-edu.com/)

这是 [DSH-EDU 官网](https://dsh-edu.com/)的 Astro 源码。在首页白板上拖动圆点，观察定积分上限与面积的关系。点击「为什么是 8？」可用 1 到 32 个中点矩形估算面积。展开白板可手写批注。演示取材于[客户端的积分实验](https://github.com/PolyPilot-Lab/dsh-edu/blob/91780b8833f3a411daddc79dd32ddb3bbb5ee1ec/app/test/board/edu_board_archive_export_test.dart#L43-L55)，在浏览器本地计算。

首屏的下载和 GitHub 按钮并排放置。溟月和皮皮共读一本练习册。拖动圆点或切换到矩形估算时，溟月会提一个和当前图形有关的问题。点握笔的皮皮听听它的想法，再点一次回到溟月。

点击「换题自己算」，输入整数或小数即可核对新题。复测时点皮皮只会得到鼓励。点「看提示」或答错后再答对，原题仍显示「待独立过」。换一道新题，第一次就独立答对，原题才会标为「独立过」。

[首页工具示例](https://dsh-edu.com/#tools) 把五种学习工具放进五门课。大学数学探究吉布斯现象、贝叶斯判别和秩亏方程组，数据结构演示 Dijkstra 如何更新最短路，大学物理追问水射向空气时的全反射，经济学批注产能受限的古诺双寡头模型，科技英语从观测记录中还原伴星稀释前的凌日深度。网页上的数据和题目均为本地预设示例。滚动进入一章后，继续向下滚动就能推进这段演示，往回滚可以回看。静置约 1.2 秒，从当前画面继续播放。目录旁的开关可同时关闭滚动联动与自动播放，章节底部可以跳到下一段。减少动态效果、省流量或低性能模式默认使用普通排版，仍可手动播放。拖动滑杆时，溟月会提示当前步骤该观察什么。实验里的小黑板也会同步显示波形、报警样本中的次品占比或矩阵变化。点皮皮会暂停演示并给一条解题提示，再点一次回到溟月的讲解。手动操作后，离开再回来仍保留进度。可用上方目录直接跳转，也可以在每段打开[工具页](https://dsh-edu.com/tools/)上的数学示例。

第二屏「看 30 秒演示」展示课件导入、傅里叶级数板书、拖动谐波滑块和独立复测。「直达板书」跳至约 8.93 秒。「动手试试」会暂停影片，可以亲手拖动滑块，观察从 1 到 15 项的合成曲线。在片中拖动的 4 秒内点开实验，滑块会接在当前的谐波项数上。继续观看时回到原进度。打开视频会暂停首页白板，关闭后可手动继续或重播。点击播放时按屏幕方向加载一条视频，播放中旋转设备保留当前进度。视频由 v0.5.0-alpha 客户端组件实录剪辑而成，使用预设课程。录制副本给复位按钮和读数预留固定空间，板书以双倍速度播放，触点、讲稿、辅助图形和配乐为后期制作。片尾保留官网、开源仓库和项目鸣谢。

网页练习只在当前页面生效。导入课件、调用模型出题和保存练习记录都在客户端完成。[工具示例](https://dsh-edu.com/tools/)展示白板、字幕、互动实验、原页和草稿。

## 本地开发

在仓库根目录使用 Node.js 22.24.0 和 npm 10。

```sh
npm ci
npm test
npm run dev
```

`npm run build` 将页面生成到 `dist/`，可由静态服务器直接托管。提交前运行 `node tools/check-site.mjs` 检查构建产物。静态资源与字体同站提供，首页无需访问 GitHub API。脚本不可用时保留服务端生成的内容。

在本机安装 Chrome 后，运行 `npm run build && npm run test:browser` 验证首页白板。测试直接读取 `dist/`，无需启动服务或访问线上站点。可用环境变量 `CHROME_PATH` 指定 Chromium 可执行文件。CI 会在站内资源检查后运行同一组浏览器测试。

## 维护

- 在 `src/pages/` 组织页面，在 `src/components/` 修改文案和交互，在 `src/styles/` 修改样式。
- 首页和工具页共用 `src/styles/global.css` 的竹影蓝色板。章节沿用同一背景，图表用明暗、斜线和虚线区分数据，提示语按形状或位置指示操作。
- 动效按设备能力、省流量设置和减少动态效果偏好分档。
- 全站使用本地霞鹜文楷 Medium。修改页面或交互文案用字后，按 [脚本说明](tools/subset-fonts.py) 重新生成字体子集。普通构建直接使用仓库内的 WOFF2。
- 首版取自 [dsh-edu 的公开站点目录](https://github.com/PolyPilot-Lab/dsh-edu/tree/37da866eac5ad354d78a2420c569d31b70b19c6c/site)。练习首页和工具页来自[后续公开提交 e8ede64](https://github.com/PolyPilot-Lab/dsh-edu/tree/e8ede6435a5cab981ce7f5d5bf476fed11fc1386/site)。在本仓库通过分支和 PR 独立维护，原应用仓库的目录不会覆盖这里的变更。

站点源码和 DSH-EDU 品牌素材采用 [AGPL-3.0](LICENSE)。绘制皮皮时参考了 PolyPilot 的玩偶插画，原素材保留 [Apache-2.0 许可](public/pipi/LICENSE.txt)。素材来源、字体及第三方依赖的许可见 [NOTICE](NOTICE)。

首页含溟月的六张插画按 [CC BY-NC-SA 4.0](public/mingyue/CC-BY-NC-SA-4.0.txt) 单独授权，仅限非商业用途。角色原作上善无形，鲸鱼娘造型设计 ZipZipPipe。六幅同桌插画由本站以 DSH-Grind 和 PolyPilot 的插画为参考进行二次创作，详见[插画署名](public/mingyue/credits.txt)。

## 更新应用下载

`npm run sync:release` 从 [应用最新已发布版本](https://github.com/PolyPilot-Lab/dsh-edu/releases)（跳过草稿，支持正式版与预发布版）读取版本号、发行说明、两个 ARM64 安装包与校验清单的 URL、大小和 SHA-256。随后执行 `npm test && npm run build && node tools/check-site.mjs`。页面与 `/release.json` 共用同一份数据，浏览器不必请求 GitHub API。

开发时可直接使用 `src/data/release.json` 中的快照。同步接受已发布的 `vX.Y.Z` 或 `vX.Y.Z-<pre>`（如 `v0.6.0-alpha`），以及对应已上传的 `DSH-EDU-<version>-android-arm64.apk`、`DSH-EDU-<version>-macos-arm64.zip` 和 `SHA256SUMS.txt`。若更改应用打包名称，先同步 [匹配规则](tools/release.mjs) 和 [测试](test/release.test.mjs)。缺包或 API 出错时同步命令失败，不写入半套链接。

## 页尾致谢

[开发与致谢](https://dsh-edu.com/#credits)区分 PolyPilot-Lab 的开发工作、DSH-Go 的客户端基础和 DSH-Grind 的设计启发。仓库链接与说明由本站维护。执行 `node tools/credits.mjs` 可从 GitHub 同步两个项目的 Star 和 Fork 数，统计日期采用北京时间。自动发布优先复用当天已发布的 `/credits.json`。任一仓库读取失败时保留线上快照和原统计日期。若线上快照也不可用，本次不发布，留待下次检查。访客浏览页面无需访问 GitHub API。

## 自动发布

[Website 工作流](.github/workflows/site.yml) 负责 GitHub Pages。Pages 的发布来源选 GitHub Actions，部署环境为 `github-pages`，仅允许 `main` 发布。

- 向 `feat/**` 推送或提交 PR 时运行测试、构建和站内资源检查，不部署。
- 网站改动合入 `main` 后，同步最新已发布版本并构建发布。应用仓库发版后，工作流计划在每小时第 17 和 47 分钟检查一次，实际执行可能延迟。只有线上 `site-revision.txt` 与当前 `main` 提交一致、`release.json` 与最新已发布版本一致，且 `credits.json` 没有更新时，定时检查才跳过发布。这样即使上一次网站更新未能上线，也会在后续检查时重试。
- 需要立即刷新时，在 [Actions → Website](https://github.com/PolyPilot-Lab/dsh-edu-site/actions/workflows/site.yml) 选择 Run workflow 和 `main`。同步、测试或构建失败时保留现有部署。排除问题后再运行即可。
- 自动更新只修改构建产物，不回写分支。同步的是已发布版本的下载信息，页面内容通过本站 PR 维护。应用代码和安装包留在应用仓库。

官网由 GitHub Pages 静态托管。仓库变量 `SITE_URL` 设为 `https://dsh-edu.com/`，与 Astro 的根路径构建一致。网站只在访客点击演示时请求当前屏幕方向的视频。应用安装包由 GitHub Releases 提供。

```sh
export SITE_URL=https://dsh-edu.com/
npm run build
node tools/check-site.mjs
```
