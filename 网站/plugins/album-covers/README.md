# 专辑封面自动下载插件

双击网站目录的 `watch-album-covers.cmd`，让监视器保持运行。之后只需往 `music-pool.txt` 粘贴专辑链接，保存后自动识别、下载、更新网站封面引用。关闭窗口或 Ctrl+C 停止。单次同步使用 `sync-album-covers.cmd`。

- 来源限定为用户粘贴的 Apple Music 专辑，以及 Apple 官方 HTTPS 图片 CDN。
- 先复用已核对的封面地址；新专辑按精确 ID 查询，不通过相似名称替换专辑。
- 下载到 `assets/music/covers/`，原始图片不被覆盖；相同内容复用同一文件。
- 下载成功才将 metadata 的 `artwork` 改为本地路径，并保留 `remoteArtwork`；失败保留原封面。
- 本地已有图不重复下载；并发 2 项，单张最多 8 MiB，默认超时 10 秒。失败后监视器每 5 分钟重试。
- 更新供直接双击 HTML 使用的备用清单；网站 Roll 和每天轮换会优先展示本地封面。
- 不下载音乐，不读取私人资料库，不需要 Apple 账号凭据。不是 Chrome 扩展，不修改浏览器设置。

需要 Python 和网站 `requirements-dev.txt` 的依赖。配置在 `album-cover-config.json`。发布前可运行一次同步，再构建发布包。本插件不自动提交或部署，也不会删除被移出链接池的旧图片。

命令行：

```powershell
python plugins/album-covers/plugin.py --check
python plugins/album-covers/plugin.py
python plugins/album-covers/plugin.py --watch
python plugins/album-covers/plugin.py --refresh
```

`--check` 只读取状态，不联网。下载日志保存在本地 `../design-lab/album-cover-plugin-results.json`。网络无法访问 Apple 时会记录具体失败原因，不能把模拟下载测试当作实网成功。
