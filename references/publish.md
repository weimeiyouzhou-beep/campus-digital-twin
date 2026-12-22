# 交付或发布

## 分清发布对象

- 交付给本机时，直接给 `dist/index.html`。公开网页通常只需部署该文件。若用户另外要求发布 Skill 或源码，单独确认目标仓库与公开范围，检查将被推送的文件。静态网页中嵌入的资源会对所有访客可见。
- 只在用户要求联网发布时执行部署。已有站点先确认目标和现有访问范围，更新该站点并保留可回滚版本。新站点选用户指定的平台，未指定时采用可用的静态托管方式。保存 URL 和版本，避免重试时重复创建。
- 若平台提供 Sites 工作流，按运行环境里的发布说明完成注册、打包、保存版本及部署。使用独立的部署目录，静态目录指向 `dist`。请求公网时确保最终访问模式支持匿名打开，仅看到预览地址或私有部署成功还不够。

## GitHub Pages

生成项目包含 [.github/workflows/pages.yml](../assets/template/.github/workflows/pages.yml)，仅手动触发。此文件适用于**生成的独立校园项目**，在 Skill 仓库中作为模板保存。

1. 在生成项目根目录执行 `npm test`。若仅获准发布网页，可以只把 `dist/index.html` 复制到单独仓库根目录，用 Pages 的分支发布方式。不要把用户私有资料放进公共仓库。
2. 若获准托管生成项目的源码，保留 `.github`、`package-lock.json` 和媒体文件，按仓库实际访问范围推送。打开仓库 Settings → Pages，将发布来源选为 GitHub Actions。进入 Actions → Publish campus viewer → Run workflow，选择目标分支。它将安装锁定依赖、构建、运行测试，随后上传 `dist`。
3. 查看运行结果的部署地址。若平台没有提供发布权限或没有启用 Pages，应如实说明，交付已验证的静态文件和下一步。

参阅 [GitHub Pages 发布来源](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)及[自定义工作流](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)。

## 上线验证

使用发布工具返回的完整地址。若本机有浏览器，在**生成项目**目录运行 `node test.mjs https://你的实际站点地址/`，用无登录状态检查校园标题、三维初始化、照片解码、定位和移动布局。该测试使用独立浏览器上下文，换图测试仅影响该上下文的本地存储。

遇到 403、验证页或超时，记录响应和访问环境，查询部署状态、目标域名及站点访问策略。不要绕过访问控制。分别报告平台部署结果和匿名访问验证结果，避免误报可用性。变更受众或改用其他发布目标时遵循用户已授权的范围。
