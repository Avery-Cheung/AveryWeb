# Avery 的个人网站

打开 index.html 可本地预览，无需安装依赖。六种主题使用相同布局，选择会保存在当前浏览器。

## 内容维护

编辑 content.js，内容与展示逻辑已分离：
- schemaVersion：当前为 1。
- projects：作品列表。
- notes：随笔列表。
- 每项需要唯一的小写英文 id、title、status。
- 只有 status 为 published 的条目参与展示；作品必须有合法的 HTTPS url。
- 可选字段：subtitle、description、category、tags（文字数组）、body（正文段落数组）、date（YYYY-MM-DD）、featured（布尔值）。
- art 为 abyss / rog / rain 中的一种，控制现有作品封面。

精选内容优先，同组按日期倒序；没有日期的原有作品保持原顺序。内容格式会统一清理；重复 id、危险作品链接、无标题等条目会被跳过。正文和标题作为纯文字输出，不支持 HTML。搜索覆盖标题、摘要、分类、标签及正文。

随笔示例，放进 notes 数组（把示例文字替换为你的文章）：

    {id:'first-note',status:'published',title:'你的标题',date:'2026-10-24',description:'摘要',body:['第一段。','第二段。'],tags:['生活'],featured:false}

重要：前端不展示不等于保密。不要将私人草稿、密码、密钥或个人敏感信息放进 content.js 或发布目录；任何已上传文件均可能被直接下载。私密文章需要额外的服务端访问控制，本项目没有加入前端假密码锁。

## 发布

把这些文件放进 AveryWeb 的 Pages 发布目录：index.html、sunny.html、case.js、style.css、editorial.css、aero.css、themes.css、visual-assets.css、aero-player.js、assets/ 整个目录、content.js、content-model.js、app.js、stats.html、sketchbook.html、sketchbook.css、sketchbook.js。路径兼容 /AveryWeb/ 子目录。

在 GitHub 仓库 Settings → Pages 检查 Enforce HTTPS。这个设置是服务器端的传输加密配置，修改本地文件无法替你启用或确认它。
官方说明：https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https

## 安全边界

- 主站与手绘页使用 CSP meta，禁止内联脚本、eval、对象插件、表单提交及 base 地址覆盖；主站禁止直接网络数据请求。
- 动态内容使用 DOM textContent 输出，链接仅接受无账号密码的 HTTPS 地址。外链有 noopener noreferrer。
- 第三方不蒜子代码只在 sandbox=allow-scripts 的不透明来源 iframe 中执行，不授予 allow-same-origin；它不能读取主页 DOM 或主题存储。主页只接收来自该 iframe、结构正确的非负安全整数统计。超时会移除 iframe。
- 统计仍会向不蒜子发送访问请求，服务方仍可能返回不准确数据；隔离不提供数据真实性保证。上线后需要验证该服务是否接受隔离 iframe 环境，失败时显示不可用，不使用假数据。本地预览不发统计。
- 手绘页保留外部 Google 字体白名单，其余资源本地加载。
- CSP 是浏览器防护，不是源码加密。HTML/CSS/JS 和公开内容仍可查看。
- meta CSP 不能提供 frame-ancestors、HSTS、X-Content-Type-Options 等响应头功能；如需这些服务端措施，需要支持响应头配置的托管层。当前未声称已启用。
- 网站没有账号、数据库或写作后台。内容发布通过修改文件完成。

## 检查

运行 node tests/security.cjs：验证危险链接、重复数据、日期、发布状态、纯文本渲染、六种主题、搜索、CSP 与统计隔离规则。没有代替上线后的浏览器及 HTTPS 验证。

## 主题

Frutiger Aero（默认）、Underground、正式简约、Y2K 银蓝、奶油白、午夜黑。正式主题参考 https://ultra-jin.com/ 的清晰内容组织。装饰使用 CSS，无外部图片依赖。

## 编辑式作品集布局

editorial.css 提供所有主题共用的构图：大字个人首屏、错落作品网格、横向页尾介绍和访客统计。移动端使用单列作品顺序。装饰封面是项目的抽象视觉，并非实际项目截图；可在后续用真实作品素材替换。

## Aero 细节皮肤

aero.css 单独管理样板式 Aero 外观：本地天空水景壁纸、银白面板、蓝绿复合描边、胶囊标题、玻璃 SVG 图标、浏览器滚动条。壁纸是参考风格新生成的素材，并非样板原始图片。浏览器或系统可能使用自身滚动条，原生主题下拉菜单弹层的外观也由浏览器决定。

Aero 首屏现有装饰区域提供本地音乐播放器；只有用户选择文件后才可播放，支持暂停、进度、音量，文件不上传，切换页面离开时释放临时地址。其他主题不显示这些控件，不改变已有栏目顺序和网格布局。主站 CSP 仅额外允许本地 blob 音频。运行 node tests/aero-player.cjs 验证播放相关逻辑。

## 主题完整视觉系统

其余五种主题由 themes.css 管理，Aero 仍使用 aero.css；两者保持独立。新主题只更改外观，没有重写共享栏目布局、网格、内容顺序和筛选逻辑。assets/themes/ 提供五幅原创 SVG 装饰、二十枚导航图标、纸纹与星空纹理，全部本地加载。

- Y2K：铬金属雕塑、冰紫扫描线、镀铬控件与切角封面。
- Underground：星空、翼龙插画、紫绿边框与复古像素控件。
- 正式：白底、细线光学插图、绿色墨色和学术排版。
- 奶油白：纸纹、植物标本、印章与暖色纸卡。
- 午夜黑：月球星图、深蓝面板和低亮度控件。

所有主题覆盖搜索框、导航图标、标签、封面、页尾、滚动条、文本选择及焦点状态。系统原生弹出菜单和滚动条可能由浏览器决定；尚未完成真实浏览器视觉验证。

## 大幅图片素材补充

assets/themes/ 新增五张独立生成的高分辨率 PNG：y2k-scene、underground-scene、formal-scene、light-scene、dark-scene。首屏使用实际 img 元素显示，配套 SVG 放大为叠加徽章；visual-assets.css 将图片接入背景和抽象项目封面。图片仅为主题插画，不是项目运行截图。Aero 保留原水景图片与播放器。所有素材本地发布，不依赖外链图片。

运行 node tests/assets.cjs 可检查图片尺寸、PNG 文件及页面引用；这不代替实际浏览器截图验证。刷新页面后可看到新素材。

## SUNNY 案例页

sunny.html 是可直接分享的独立文字案例，case.js 让其继承主站的六种主题偏好。首页和作品分类中提供精选入口，关于页提供完整案例链接。尚未加入真实截图、演示或未确认的项目数据；体验路径是明确标注的结构示意。发布时一并上传 sunny.html 与 case.js。

## 履历同步 · 2026-10-26

根据履历档案/个人履历档案.md 更新首页、关于页及作品列表：教育、心象矩阵实习、Gather to Glow 第三作者发表、ArcLighter、In Crowd、Project ABYSS、Uncollected。贡献表述依据本人提供材料，本次未重新核验外部作品或论文全文。候选项目、模板残留、冲突 GPA、电话号码、生日和证明扫描件未写入网页。履历档案/ 属本地来源材料，不应包含在网站发布文件中；部署仅使用上文明确列出的网页文件及 assets/。

## 项目更新 · 2026-12-10

作品集新增 FormLab 与 Just One More Plug，使用项目资料中的实际截图和公开链接。FormLab 的贡献按个人复盘区分产品决策、人工验收与 AI 工程实现；插头游戏的个人具体职责尚待确认。截图和文字来自本地资料，公开发布前请核对素材及版本。

## Git 分支与发布说明

仓库根目录的 `index.html` 是 GitHub 既有主页的保留副本；当前开发中的新版位于 `网站/`。`main` 为本地开发分支，`release` 初始指向已有 GitHub 版本；创建本地分支和提交不会自动上线。本地根目录中的履历、简历及其他非网站资料默认被 `.gitignore` 排除。

注意：网站位于子目录，不能假定将整个仓库直接推送到 GitHub Pages 后新版就会出现在原地址。正式发布前需要核实 Pages 来源，并单独制定仅发布网站资产的流程及审核发布内容。`release` 目前只存在本地；未更改远端分支或 Pages 设置。
