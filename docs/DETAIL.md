# Download watch（下载速度监视）

在对话输入框上方显示一条下载状态：总速度、每个文件的进度条、ETA。

- 数据来源：宿主插件扫描 `cordis.patch.yml` 里 `config.watches` 配置的目录（分片目录字节和；若合并文件已存在且字节等于 total，则显示为完成）。
- HTTP 接口：`http://127.0.0.1:8090/status.json`（仅监听回环；CORS 为 `*`，供页面内组件轮询）。
- 客户端每 2 秒轮询一次；全部完成后自动隐藏。
- 交互：左右缘把手拖拽调宽（居中对称），双击把手恢复默认，头部 ▾ 收起为小胶囊（点击展开），宽度与折叠态记忆在 localStorage。
- 修改监视列表：编辑 profile `cordis.patch.yml` 中 `dl-watch` 行的 `config.watches`，重启 DSH 生效。

限制：端口 8090 同时被 client.js 硬编码与宿主 config 使用，改端口需两处同改；页面通过 https 域名访问时浏览器会拦截对 http://127.0.0.1 的请求，仅 localhost http 访问可用；完成判定只看精确字节数，不校验哈希。
