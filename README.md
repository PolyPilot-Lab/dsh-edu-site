# DSH-EDU 官网

[dsh-edu.com](https://dsh-edu.com) 的独立 Astro 源码。应用开发、安装包和历史版本保留在 [PolyPilot-Lab/dsh-edu](https://github.com/PolyPilot-Lab/dsh-edu)。

首页用三道预设选择题演示独立复测。看过提示或选错后答对仍标为受助。网页不调用模型，也不会将练习记录写入客户端。工具页收纳白板、字幕、互动实验、原页和草稿示例。

## 本地开发

在仓库根目录使用 Node.js 22.24.0 和 npm 10。

```sh
npm ci
npm test
npm run dev
```

`npm run build` 将页面生成到 `dist/`，可由静态服务器直接托管。提交前运行 `node tools/check-site.mjs` 检查构建产物。静态资源与字体同站提供，首页无需访问 GitHub API。脚本不可用时保留服务端生成的内容。

## 维护

- 在 `src/pages/` 组织页面，在 `src/components/` 修改文案和交互，在 `src/styles/` 修改样式。
- 动效按设备能力、省流量设置和减少动态效果偏好分档。
- 修改手写区域用字后，按 [脚本说明](tools/subset-fonts.py) 重新生成字体子集。普通构建直接使用仓库内的 WOFF2。
- 首版取自 [dsh-edu 的公开站点目录](https://github.com/PolyPilot-Lab/dsh-edu/tree/37da866eac5ad354d78a2420c569d31b70b19c6c/site)。练习首页和工具页来自[后续公开提交 e8ede64](https://github.com/PolyPilot-Lab/dsh-edu/tree/e8ede6435a5cab981ce7f5d5bf476fed11fc1386/site)。在本仓库通过分支和 PR 独立维护，原应用仓库的目录不会覆盖这里的变更。

站点源码及品牌素材采用 [AGPL-3.0](LICENSE)。字体及第三方依赖的许可见 [NOTICE](NOTICE)。

## 更新应用下载

`npm run sync:release` 从 [应用最新正式版](https://github.com/PolyPilot-Lab/dsh-edu/releases/latest) 读取版本号、发行说明、两个 ARM64 安装包与校验清单的 URL、大小和 SHA-256。随后执行 `npm test && npm run build && node tools/check-site.mjs`。页面与 `/release.json` 共用同一份数据，浏览器不必请求 GitHub API。

开发时可直接使用 `src/data/release.json` 中的快照。同步只接受稳定的 `vX.Y.Z`、已上传的 `DSH-EDU-X.Y.Z-android-arm64.apk`、`DSH-EDU-X.Y.Z-macos-arm64.zip` 和 `SHA256SUMS.txt`。若更改应用打包名称，先同步 [匹配规则](tools/release.mjs) 和 [测试](test/release.test.mjs)。缺包或 API 出错时同步命令失败，不写入半套链接。
