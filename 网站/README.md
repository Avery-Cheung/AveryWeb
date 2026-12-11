# Avery 的个人网站

当前入口是本目录的 `index.html`，默认打开“简历与经历”，导航中位于作品之前。正文手改位置见 [简历编辑说明](docs/resume-editing.md)。采用 Prototype B 的 Frutiger Aero 视觉：个人介绍、教育与实践、研究、精选作品、完整作品列表、联系、Apple Music 歌单分享和底部自动贴纸。公开邮箱及 GitHub 为用户确认的信息；简历未完成，暂不放下载占位入口。SUNNY 暂停展示，本地 `sunny.html` 仅为 noindex 归档，不进入发布包。

## 编辑内容

- `content.js`：原有项目、随笔数据，schemaVersion 仍为 1。
- `site-config.js`：用户保存的设置；编辑器写入此文件，不应被构建脚本重置。
- `portfolio-settings.js`：可选 profile 配置与默认值；教育、经历、邮箱、GitHub、首页精选 1–4 项及顺序可在编辑器修改。
- `project-details.js`：贡献、实现、成果与协作分工；编辑器可在保存设置中覆盖，不代写未经确认的职责。
- `formlab.html`、`plug.html`：项目案例页。项目数据或贡献变化后运行 `python tools/build-case-pages.py`，再更新分享元数据。默认不生成 SUNNY。
- `music-pool.txt`：“今天在听”的歌单/专辑链接池，北京时间每日 00:00 轮换；至少两条才能避开昨日。详见 [音乐池说明](docs/music-pool.md)。备用 JS 由构建脚本生成，无网站内播放或私人资料库读取。

原可视化编辑器及其启动文件保留。浏览器预览与保存的数据结构继续兼容。

## 自动贴纸

未压缩原图放在 `assets/stickers/`。使用原有 `watch-stickers.cmd` 监视器，或运行 `python tools/sticker_scan.py` 更新清单。扫描器只生成元数据，不修改原图。

HTTP(S) 页面接近底部时，由浏览器自动裁透明边、缩放、压缩并缓存，再沿用原随机旋转和受控重叠算法。GIF、SVG 和识别出的动画保留原资源。首次仍需下载完整原图；命中本地缓存可避免重复处理和原图请求。双击 HTML 为安全原图预览，不启用运行时压缩。参数在 `sticker-config.json`，详见 [运行时算法](docs/sticker-runtime.md)。

## 专辑封面插件与 Roll

双击 `watch-album-covers.cmd` 开启监视，之后保存 `music-pool.txt` 即自动识别新专辑、下载官方封面至 `assets/music/covers/` 并更新页面引用。单次同步使用 `sync-album-covers.cmd`。已有封面直接复用；失败保留旧图。说明见 [自动封面插件](plugins/album-covers/README.md)。监视器需要保持运行，不会自动安装系统服务。

“今日在听”标题右侧的骰子可 Roll：每一轮不重复已看过的专辑，全部看完后重开一轮，并跳过当前这张。手动 Roll 只影响当前页面，不改变其他访客的每日推荐；刷新回到默认每日推荐，北京时间跨日也会恢复每日逻辑。封面仍可跳转 Apple Music。

## 图标维护

处理后的 CD + 胶带 A 母版为 `brand-source/icon-master.png`，按 17° 目标收窄胶带并恢复褶皱。`node tools/build-icons.cjs` 导出 16/32/48/64/128/180/192/512px PNG、多尺寸 ICO 和 SVG 兼容包装。SVG 包装内部仍是 PNG，不是矢量重绘。正式页使用 ICO + 16/32px PNG，手机收藏使用 180px PNG；母版不会进入发布包。构建品牌资源不会重新生成旧的字母 a 图标。

## 开发检查

需要 Node.js 18+、Python 3.10+。静态网页无需 Node/Python 运行依赖，以下依赖仅用于构建与检查：

```powershell
python -m pip install -r requirements-dev.txt
python -m playwright install chromium webkit
npm test
npm run test:editor
npm run test:browser
npm run test:stickers
npm run test:daily
```

Playwright 优先使用本地 Node 包，也能读取 Python 安装的驱动。特殊环境可设置 `AVERY_PLAYWRIGHT_PACKAGE`、`AVERY_PYTHON`、`AVERY_CHROMIUM`、`AVERY_WEBKIT`。测试输出及截图自动写到同级 `../design-lab/`，无需历史快照目录；保护性断言使用纳入源码的 `tests/fixtures/`。浏览器测试拦截本地请求，不依赖启动 HTTP 服务，不访问外部链接。

## 构建发布包

```powershell
python tools/build-case-pages.py
node tools/build-brand.cjs
python tools/apply-publishing-meta.py
python tools/build-release.py
npm run test:release
```

如更换原始项目封面，可先运行 `python tools/optimize-images.py`；它处理项目图片，不用于贴纸。贴纸保持网页运行时处理。

构建自动产生独立 `../design-lab/releases/review-日期-编号/`、ZIP 和 SHA-256 收据，最新路径在 `../design-lab/release-latest.json`。发布包只包含公开页面与其资源，排除编辑器、测试、工具、SUNNY 和参考网页原始档案。源码中保留测试夹具，不会打入公开站点。

**发布时必须将生成目录的内容作为站点根目录。仓库根 `index.html` 仍为旧网站；直接把仓库根当发布目录会显示旧版。** CNAME、canonical 和 sitemap 面向 `https://averycheung.me/`，生成这些文件不会配置 DNS 或自动部署。

本地 `design-lab/` 中的历史截图、原始参考档案与发布副本不随源码提交。维护自查见 [当前审查记录](docs/review-20261211.md)，提交分包见 [提交清单](docs/commit-groups.json)。
