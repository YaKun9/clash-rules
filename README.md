# 自用 Clash 分流规则

[Script.js](./Script.js) 是给 Clash Verge Rev 使用的 JavaScript 覆写脚本。订阅负责提供节点，脚本负责决定流量走哪个出口。无需安装 npm 依赖。

## 默认行为

| 优先级 | 命中条件 | 去向 |
| --- | --- | --- |
| 1 | 上游收录的本地域名、已知的私有目标 IP | 直连。IP 规则不会主动触发 DNS 解析 |
| 2 | `personalRules` 中的个人例外 | 使用该条规则指定的出口，初始列表为空 |
| 3 | 下表中的服务域名及 Telegram IP | 命中项进入对应策略组。每组初始跟随「默认出口」，可单独选择任一订阅节点或直连 |
| 4 | 其余所有流量 | 交给「默认出口」，初始为直连 |

| 策略组 | 上游域名清单 | 命中示例 |
| --- | --- | --- |
| OpenAI | [openai](https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/openai.list) | `chatgpt.com`、`api.openai.com` |
| Claude | [anthropic](https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/anthropic.list) | `claude.ai`、`api.anthropic.com` |
| Gemini / Antigravity | [google-gemini](https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/google-gemini.list) | `gemini.google.com`、`antigravity.google`、`antigravity-pa.googleapis.com` |
| Grok | [xai](https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/xai.list) | `grok.com`、`api.x.ai`、`grok.x.com` |
| Telegram | [域名](https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/telegram.list) 和 [IP 段](https://github.com/MetaCubeX/meta-rules-dat/tree/meta/geo/geoip) | `t.me`、`telegram.org`，以及客户端直接连接的数据中心 IP |
| 流媒体 | `netflix`、`disney`、`youtube`、`hbo`、`primevideo` | Netflix、Disney+、YouTube、HBO、Prime Video 的上游服务域名 |
| 游戏下载 | [category-game-platforms-download](https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/category-game-platforms-download.list) | Steam 内容服务器、Epic 下载、Xbox 资源。清单还收录少量共享分发和推广域名 |
| 微软服务 | [microsoft](https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/microsoft.list) | Office、OneDrive 及上游收录的 GitHub 域名。已匹配的 Xbox 下载优先走「游戏下载」 |
| Google 服务 | [google](https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/google.list) | Google 搜索、Gmail、Drive 和共享登录域名。Gemini / Antigravity 和 YouTube 的专用规则优先 |
| Apple 服务 | [apple](https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/apple.list) | iCloud、App Store、Apple Music |

例如，在「OpenAI」里选节点 A，在「Claude」里选节点 B，两者的选择互不影响。需要代理其余未命中流量时，把「默认出口」切到「代理节点」。

服务按域名匹配。「Gemini / Antigravity」也覆盖上游收录的 AI Studio、NotebookLM。登录时访问的 `accounts.google.com` 走「Google 服务」，即使请求来自 Gemini。

## 在 Clash Verge Rev 中试用

1. 打开订阅页的全局扩展脚本编辑器，先保存自己原有的脚本内容。
2. 将 [Script.js](./Script.js) 的全文粘贴进去并保存，使用带节点的订阅，在规则模式下查看策略组。全局脚本会作用于其他启用的订阅。
3. 在连接面板查看实际请求命中的规则和出口。结束试用时，恢复之前的脚本并重新应用配置。

脚本整体替换 `proxy-groups`、`rule-providers`、`rules`。原订阅的分流和策略组不会保留；原配置中引用旧组名的设置（例如 DNS 的指定出口）也需要与新组名一致。脚本保留 `proxies`、`proxy-providers`、DNS、TUN 和嗅探设置，不修改客户端当前运行模式。

## 自己维护什么

- **个人例外**写进 `Script.js` 顶部的 `personalRules`。例如 `"DOMAIN-SUFFIX,example.org,代理节点"` 会让该域名及其子域名走当前选中的代理节点。
- **服务规则集**引用 [MetaCubeX/meta-rules-dat](https://github.com/MetaCubeX/meta-rules-dat/tree/meta/geo) 的 MRS 文件，配置的更新间隔为 24 小时。首次加载需要能访问 `raw.githubusercontent.com`。
- **订阅地址、令牌和节点凭据**留在客户端。本仓库只保存分流策略。
