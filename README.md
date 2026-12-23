# 自用 Clash 分流规则

适用于 Clash Verge Rev 的全局扩展脚本。订阅负责提供节点，脚本负责决定流量走哪个出口。无需安装 npm 依赖。

根据需要选用一份脚本即可。

| 版本 | 适用场景 |
| --- | --- |
| [Script.js](./Script.js) 标准版 | 按域名、服务和 IP 分流 |
| [Script-Regional.js](./Script-Regional.js) 地区增强版 | 保留标准版全部分流功能，另为指定应用提供独立的地区 SOCKS5 端口，支持故障转移和手动选点 |

## 默认行为

| 优先级 | 命中条件 | 去向 |
| --- | --- | --- |
| 1 | 上游收录的本地域名、已知的私有目标 IP | 直连。IP 规则不会主动触发 DNS 解析 |
| 2 | `personalRules` 中的个人例外 | 使用该条规则指定的出口，初始列表为空 |
| 3 | 下表中的服务域名及 Telegram IP | 命中项进入对应策略组。除「游戏下载」「OneDrive」「Apple 服务」默认直连外，其余服务组初始跟随「默认出口」，均可单独选择任一订阅节点或直连 |
| 4 | 上游收录的中国大陆域名或目标 IP | 交给「国内」，初始直连，可手动选择订阅节点。IP 规则不主动触发 DNS 解析，避免未命中域名在匹配阶段卡在代理 DNS |
| 5 | 其余所有流量 | 交给「默认出口」，初始为直连 |

| 策略组 | 上游域名清单 | 命中示例 |
| --- | --- | --- |
| OpenAI | [openai](https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/openai.list) | `chatgpt.com`、`api.openai.com` |
| Claude | [anthropic](https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/anthropic.list) | `claude.ai`、`api.anthropic.com` |
| Gemini / Antigravity | [google-gemini](https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/google-gemini.list) | `gemini.google.com`、`antigravity.google`、`antigravity-pa.googleapis.com` |
| Grok | [xai](https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/xai.list) | `grok.com`、`api.x.ai`、`grok.x.com` |
| Telegram | [域名](https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/telegram.list) 和 [IP 段](https://github.com/MetaCubeX/meta-rules-dat/tree/meta/geo/geoip) | `t.me`、`telegram.org`，以及客户端直接连接的数据中心 IP |
| 流媒体 | `netflix`、`disney`、`youtube`、`hbo`、`primevideo` | Netflix、Disney+、YouTube、HBO、Prime Video 的上游服务域名 |
| 游戏下载 | [category-game-platforms-download](https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/category-game-platforms-download.list) | Steam 内容服务器、Epic 下载、Xbox 资源。清单还收录少量共享分发和推广域名 |
| GitHub | [github](https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/github.list) | `github.com`、`githubusercontent.com` 等 GitHub 域名，优先于「微软服务」 |
| OneDrive | [onedrive](https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/onedrive.list) | OneDrive 同步与分享域名，默认直连且优先于「微软服务」 |
| 微软服务 | [microsoft](https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/microsoft.list) | Office、Windows 更新及微软账号登录域名。Xbox 下载、GitHub 和 OneDrive 的专用规则优先 |
| Google 服务 | [google](https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/google.list) | Google 搜索、Gmail、Drive 和共享登录域名。Gemini / Antigravity 和 YouTube 的专用规则优先 |
| Apple 服务 | [apple](https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/apple.list) | iCloud、App Store、Apple Music |

「代理节点」「自动选择」和各服务组会过滤包含「官网」「网址」「已用」「用量」「剩余」「到期」「过期」「套餐」「重置」「公告」「通知」「群组」「频道」及英文 `expire`/`traffic`/`reset` 的信息条目，保留「免费节点」。「代理节点」默认指向「自动选择」（定时测速自动故障转移），也可手动固定到任一节点。此过滤仅影响分组中的候选项，订阅原文件保持不变。

例如，在「OpenAI」里选节点 A，在「Claude」里选节点 B，两者的选择互不影响。需要代理其余未命中流量时，把「默认出口」切到「代理节点」。

服务按域名匹配。「Gemini / Antigravity」也覆盖上游收录的 AI Studio、NotebookLM。登录时访问的 `accounts.google.com` 走「Google 服务」，即使请求来自 Gemini。

## 地区独立端口（仅增强版）

例如，想让某个应用固定走日本出口，在该应用中将代理类型设为 SOCKS5，地址填 `127.0.0.1`，端口填 `17892`。这个应用的代理流量会直接走「🇯🇵 日本 · 17892」策略组。走 Clash 常规入口的流量仍按上面的规则分流。

| 地区 | SOCKS5 端口 | 节点名称前缀 |
| --- | ---: | --- |
| 🇯🇵 日本 | 17892 | 日本、东京、大阪 |
| 🇸🇬 新加坡 | 17893 | 新加坡 |
| 🇺🇸 美国 | 17894 | 美国 |
| 🇭🇰 香港 | 17895 | 香港 |
| 🇰🇷 韩国 | 17896 | 韩国、首尔 |
| 🇲🇾 马来西亚 | 17897 | 马来西亚 |
| 🇮🇳 印度 | 17898 | 印度、孟买 |
| 🇨🇦 加拿大 | 17899 | 加拿大 |
| 🇬🇧 英国 | 17900 | 英国 |
| 🇫🇷 法国 | 17901 | 法国 |

- **节点匹配**仅使用订阅中 `proxies` 列出的节点，去掉名称中的空白后按前缀匹配。没有匹配节点的地区不会创建策略组或监听端口。仅使用 `proxy-providers` 的订阅不会生成地区端口。可在脚本的 `regions` 中调整前缀和端口。
- **故障转移**默认按订阅顺序使用首个可用节点。多节点组每 120 秒检查一次，超时 5 秒。只有一个节点时没有备用节点。手动选定节点后，重新选择「故障转移 · 🇯🇵 日本」等对应选项即可恢复自动切换。
- **局域网访问**关闭时仅监听 `127.0.0.1`。开启后按 `bind-address` 监听，未指定或设为 `*` 时监听 `0.0.0.0`。请仅在可信网络中开放。

## 在 Clash Verge Rev 中试用

1. 打开订阅页的全局扩展脚本编辑器，先保存自己原有的脚本内容。
2. 将所选脚本的全文粘贴进去并保存，使用带节点的订阅，在规则模式下查看策略组。全局脚本会作用于其他启用的订阅。
3. 在连接面板查看实际请求命中的规则和出口。结束试用时，恢复之前的脚本并重新应用配置。

脚本统一生成策略组、规则集、分流规则、DNS 和域名嗅探（`sniffer`，覆盖 HTTP/TLS/QUIC 并跳过 `Mijia Cloud` 与 `+.push.apple.com`），保留订阅节点、TUN 和客户端当前运行模式。

DNS 使用 fake-ip 模式，默认仅监听本机回环地址（优先保留非 `0.0.0.0` 的原有监听配置，否则使用 `127.0.0.1:1053`），并对私有域、局域网、NTP、STUN、Windows 联网探测及本地登录回调配置 `fake-ip-filter` 返回真实 IP。直连拨号通过 DIRECT 访问阿里和腾讯的纯 IP 加密 DNS（避免 Windows TUN 模式下使用 `system` 触发 DNS 回环死锁），并遵循分流策略：本地域名用系统 DNS，国内域名直连阿里/腾讯加密 DNS，其余代理查询通过「代理节点」访问 Cloudflare 或 Google 的加密 DNS。

解析代理节点地址时，脚本保留订阅提供的 `proxy-server-nameserver` 列表。订阅未指定节点解析服务器时默认直连阿里/腾讯纯 IP 加密 DNS，避免建立代理连接前依赖代理本身或触发 TUN 回环。订阅的其他 DNS 配置不会继承。

## 自己维护什么

- **个人例外**写进所选脚本顶部的 `personalRules`。例如 `"DOMAIN-SUFFIX,example.org,代理节点"` 会让该域名及其子域名走当前选中的代理节点。
- **服务规则集**通过 jsDelivr 镜像引用 [MetaCubeX/meta-rules-dat](https://github.com/MetaCubeX/meta-rules-dat/tree/meta/geo) 的 MRS 文件，配置的更新间隔为 24 小时。首次加载需要能访问 `fastly.jsdelivr.net`。
- **订阅地址、令牌和节点凭据**留在客户端。本仓库只保存分流策略。
