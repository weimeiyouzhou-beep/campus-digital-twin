# Campus Digital Twin · 校园数字孪生 Skill

把一张校园平面图变成可搜索、可漫游、可离线打开的三维校园。这个 [Codex Skill](SKILL.md) 包含取点工具、数据校验、Three.js 模板、实景相册和桌面及移动端测试。

![虚构的青禾校园三维总览，标有图书馆、湖泊和运动场](docs/overview.png)

> 示例为虚构的青禾校园，含 17 处地点与 3 条路线。图中模型和位置示意由模板生成，监测为模拟数据。仓库不包含真实学校的校徽、平面图、航拍或用户照片。

## 安装到 Codex

下载仓库 ZIP 并解压，或克隆本仓库。将含有 `SKILL.md` 的目录命名为 `campus-digital-twin`，复制到 `~/.codex/skills/`。若设置了 `CODEX_HOME`，使用该目录下的 `skills/`。确保最终层级为 `skills/campus-digital-twin/SKILL.md`。新开会话后可显式调用。

```text
使用 $campus-digital-twin 给附件中的学校做一个三维校园网页。参考附件平面图，
查学校官网核对楼名，把有来源的照片放到对应地点，缺图项列出。
在电脑和手机尺寸测试，先交付离线版。
```

后续可继续指示“把这批照片配到指定楼号”“增加一条从南门到图书馆的路线”或“部署到公网并验证匿名访问”。既有项目可以只更新指定环节。

## 直接运行示例

在仓库根目录运行。建议使用 Node.js 22 或 24、npm 及本机 Chrome。Windows 如果限制 PowerShell 脚本，可以把 `npm` 换成 `npm.cmd`。

```sh
node scripts/create.mjs ../my-campus
cd ../my-campus
npm ci
npm test
```

打开生成项目的 `dist/index.html`。一个文件包含样式、三维引擎和所选资源，支持离线查看。开发时执行 `npm run dev`，打开终端输出的本机地址。没有测试浏览器时可用 `npm run build` 单独构建。

| 目标 | 操作 |
| --- | --- |
| 换成另一所学校 | 浏览器打开 [取点工具](scripts/trace.html)，载入北向上的校图，框建筑、点道路。根据 [建模说明](references/model.md) 替换生成项目的 `campus.json` |
| 每个地点一张实景 | 自备可用图片放入 `media/`，编辑 `photos.json`，用 `npm run check` 查看漏配清单。可用 `node build.mjs --check --require-photos` 执行全量检查 |
| 调整三维形状 | 在配置中设置旋转、楼层和多翼 `parts`，特殊建筑和地形可扩展 `src/model.js`、`src/ground.js` |
| 替换监测数据 | 按 [接口与验收](references/verify.md) 接入自有聚合数据。前端不保存服务器密钥 |
| 发布校园网页 | 只部署 `dist/` 或使用生成项目的手动 GitHub Pages 工作流，参阅 [发布与验证](references/publish.md) |

## 你会得到什么

- 可点击的三维建筑、俯视平面图、指南针、缩放、日夜、图层、搜索和分类浏览。
- 同一地点 ID 对应模型、详情、相册和路线。可打开大图、查看来源、切换站点并定位。访客自行替换的照片仅保存在当前浏览器。
- 缺少图像时按实际坐标生成蓝点位置示意。区域航拍与已核实的地点照片分开标记。楼层、地形与通行情况需要现场资料进一步核实。
- 测试输出位于生成项目的 `test-output/`，涵盖总览、俯视、夜景、相册、详情和移动界面。

![青禾示例校园夜景](docs/night.png)

## 仓库范围

`scripts/create.mjs` 只向新目录复制模板，不覆盖已有文件。`scripts/trace.html` 在本机读取图片。`assets/template/` 提供生成项目的源码和依赖锁文件。`agents/openai.yaml` 定义 Skill 名称和默认调用示例。

提交这个仓库只会发布 Skill 及虚构示例。真实校园的素材、成品网页、部署账号和访问范围由具体项目单独管理。模板依赖 Three.js、Lucide、esbuild 与 Playwright Core，构建网页内含运行时依赖的许可文本。
