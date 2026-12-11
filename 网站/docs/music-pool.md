# 今日在听

维护源文件：`网站/music-pool.txt`。一行一个 Apple Music 歌单或专辑分享链接；不需要输入账号、token 或登录资料。空行和 `#` 开头的说明行忽略，重复链接合并。最多 500 项，读取文件上限 512 KiB。

可选格式：`链接 | 显示标题 | assets/music/covers/封面.webp`。封面也可使用 Apple 的 HTTPS mzstatic.com 图片链接；其他远程图床不加载。只粘贴链接也可正常轮换，不强制填写标题和封面。

每天北京时间（UTC+8）00:00 重新选择。当页面在后台被浏览器暂停时，回到页面会检查日期并补上更新。浏览器设备时钟是时间来源；同一稳定链接池、同一日期有相同的伪随机结果，刷新不会重新抽取。每组先打乱再依次展示，并处理组间边界，避免与前一天重复。链接排序变化不影响结果；两个链接交替，一个链接只能继续展示同一个，空池显示空状态，不偷偷补入其他歌曲。

新增或删除链接后，HTTP(S) 页面重新打开或次日读取 TXT 即可生效，不需要重写 JavaScript。浏览器还会保留最近的选择，调整池时尽量避开已知的昨日项目。若池在两天之间被改动，陌生访客无法从纯静态页面知道旧池昨日的结果；不宣称这种情况下能跨所有设备恢复历史记录。静态池不变时无需本地存储也能避免相邻日重复。

## 标题与封面

`assets/personal/music-metadata.json` 为可选公开元数据缓存。运行 `python tools/music_pool.py --refresh-metadata` 会尝试先用专辑 ID 查询 Apple 公开 Lookup 接口，再尝试公开分享页面读取标题与封面；不抓取私人资料库，不伪造数据，也不接入播放组件。访问受限或页面没有可用元数据时，不显示封面，也不回退为唱片装饰或通用文字；面板只保留标题与日期。

用户在 TXT 里填写的标题和封面优先；也可以手改同源 metadata JSON。公开图片仅允许 Apple 官方图片域名或项目内 assets 图片。封面加载失败会隐藏图片区域，保留标题和日期，不出现破图。

常规 `python tools/build-release.py` 会更新供双击 HTML 预览用的 `assets/personal/music-playlists.js`，但不会自动联网抓封面。直接双击 HTML 无法读取旁边的 TXT，因此使用最后生成的备用清单；HTTP(S) 正式网站直接读取 TXT。发布包必须包含 TXT、metadata JSON 和引用到的本地封面。

Apple 的分享方式说明：https://support.apple.com/en-sg/guide/music-web-review/apdm0783785d/web 。官方 MusicKit API 另需开发者 token，本实现没有把该接口伪装成无需授权的私人歌单读取：https://developer.apple.com/documentation/AppleMusicAPI/generating-developer-tokens 。

用户决定仅维护专辑后，已移除旧个人歌单链接，保留两个用户粘贴的专辑。两个封面已通过 Apple Music 官方目录资源确认并写入 metadata，没有借用其他版本的封面。

检查入口：`node tests/music-daily.cjs`（含 6,000 次跨日比较）、`npm run test:daily`（Chromium / WebKit 跨午夜与默认页面）、`npm run test:music-release`（在临时副本中验证 TXT 与动态本地封面打包）。

## 封面优先的显示方式

可见内容只有外框标题“今日在听”、选中项目的实际封面和日期。封面就是跳转原 Apple Music 链接的入口；名称仅用于图片替代文字及无障碍标签。已移除英文署名、音乐类型、LCD 区域、CD 图形和按钮文字。没有取得封面的日期只显示标题、日期，继续保留链接池轮换记录，不改变抽选结果。

## 新专辑自动查询

HTTP(S) 页面选到没有封面信息的专辑时，会用 URL 尾部的专辑 ID 请求 Apple 公开 Lookup 接口，并验证 collectionId 完全一致，才显示返回封面。每次只处理当日选中的专辑，成功结果缓存 7 天、最多 64 项。无需登录；不会下载或播放音频。跨域策略、网络或地区可能使请求失败，此时只保留标题和日期，不显示错误专辑或虚构封面。现有两个专辑已经预置通过官方目录核对的封面地址，不依赖当次 Lookup 成功。浏览器跨域查询以模拟响应验证；没有将模拟成功描述成当前受限网络已完成真实请求。
