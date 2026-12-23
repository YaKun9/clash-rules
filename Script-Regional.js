// 订阅只提供节点。个人例外按从上到下的顺序匹配。
const personalRules = [
  // "DOMAIN-SUFFIX,example.org,DIRECT",
];

const groupIcons = "https://fastly.jsdelivr.net/gh/Orz-3/mini@0e2bab71d8dbe512db9b5e7a9000a5661dd0e327/Color/";
const serviceIcons = "https://fastly.jsdelivr.net/gh/lobehub/lobe-icons@5034719d101444e1e5931831bdc1a858c9111f8a/packages/static-png/light/";
const excludePattern = "(官网|网址|已用|用量|剩余|到期|过期|套餐|重置|公告|通知|群组|频道|expire|traffic|reset)";
const subscriptionNodes = {
  "include-all": true,
  "exclude-filter": "(?i)" + excludePattern,
};

// 分组顺序也是域名规则的匹配顺序。游戏下载优先于微软服务。
// 第 4 项为可选默认出口；缺省时跟随「默认出口」，大流量/本地 CDN 服务默认直连。
const services = [
  ["OpenAI", serviceIcons + "openai.png", ["openai"]],
  ["Claude", serviceIcons + "claude-color.png", ["anthropic"]],
  ["Gemini / Antigravity", serviceIcons + "gemini-color.png", ["google-gemini"]],
  ["Grok", serviceIcons + "grok.png", ["xai"]],
  ["Telegram", groupIcons + "Telegram.png", ["telegram"]],
  ["流媒体", groupIcons + "Streaming.png", ["netflix", "disney", "youtube", "hbo", "primevideo"]],
  ["游戏下载", groupIcons + "GAME.png", ["category-game-platforms-download"], "DIRECT"],
  ["GitHub", groupIcons + "github.png", ["github"]],
  ["OneDrive", groupIcons + "Microsoft.png", ["onedrive"], "DIRECT"],
  ["微软服务", groupIcons + "Microsoft.png", ["microsoft"]],
  ["Google 服务", groupIcons + "Google.png", ["google"]],
  ["Apple 服务", groupIcons + "Apple.png", ["apple"], "DIRECT"],
];

function main(config) {
  const proxies = config.proxies || [];
  const hasProviders = Object.keys(config["proxy-providers"] || {}).length > 0;
  if (!proxies.length && !hasProviders) {
    throw new Error("订阅中没有 proxies 节点或 proxy-providers 节点提供方");
  }
  const excludeRegex = new RegExp(excludePattern, "i");
  const nodeNames = proxies.map(p => p?.name).filter(name => name && !excludeRegex.test(name));
  if (!hasProviders && !nodeNames.length) {
    throw new Error("订阅中的节点全部被信息过滤规则排除，没有可用代理节点");
  }

  config["proxy-groups"] = [
    { name: "默认出口", icon: groupIcons + "Global.png", type: "select", proxies: ["DIRECT", "代理节点"] },
    { name: "代理节点", icon: groupIcons + "Static.png", type: "select", proxies: ["自动选择"], ...subscriptionNodes },
    {
      name: "自动选择",
      icon: groupIcons + "Speedtest.png",
      type: "url-test",
      url: "https://www.gstatic.com/generate_204",
      interval: 300,
      tolerance: 50,
      ...subscriptionNodes,
    },
    ...services.map(([name, icon, , defaultProxy]) => ({
      name,
      icon,
      type: "select",
      proxies: defaultProxy === "DIRECT" ? ["DIRECT", "默认出口"] : ["默认出口", "DIRECT"],
      ...subscriptionNodes,
    })),
    { name: "国内", icon: groupIcons + "CN.png", type: "select", proxies: ["DIRECT"], ...subscriptionNodes },
  ];

  // 固定端口与节点顺序无关。首尔、孟买分别归入韩国和印度。
  const regions = [
    ["🇯🇵 日本",     17892, /^(日本|东京|大阪)/],
    ["🇸🇬 新加坡",   17893, /^新加坡/],
    ["🇺🇸 美国",     17894, /^美国/],
    ["🇭🇰 香港",     17895, /^香港/],
    ["🇰🇷 韩国",     17896, /^(韩国|首尔)/],
    ["🇲🇾 马来西亚", 17897, /^马来西亚/],
    ["🇮🇳 印度",     17898, /^(印度|孟买)/],
    ["🇨🇦 加拿大",   17899, /^加拿大/],
    ["🇬🇧 英国",     17900, /^英国/],
    ["🇫🇷 法国",     17901, /^法国/]
  ];

  // Verge 切换「局域网连接」时会用新的 allow-lan 重新执行此脚本。
  const bindAddress = config["bind-address"];
  const lanAddress = bindAddress && bindAddress !== "*" ? bindAddress : "0.0.0.0";
  const listen = config["allow-lan"] === true ? lanAddress : "127.0.0.1";
  const listeners = config.listeners || [];

  for (const [region, port, pattern] of regions) {
    const nodes = nodeNames.filter(name => pattern.test(name.replace(/\s+/g, "")));
    if (nodes.length === 0) continue;

    const groupName = region + " · " + port;
    const failover = "故障转移 · " + region;
    config["proxy-groups"].push(
      { name: groupName, type: "select", proxies: [failover, ...nodes] },
      {
        name: failover,
        type: "fallback",
        proxies: nodes,
        hidden: true,
        url: "https://www.gstatic.com/generate_204",
        "expected-status": "204",
        interval: 120,
        timeout: 5000,
        lazy: nodes.length === 1
      }
    );
    listeners.push({ name: region, type: "socks", listen, port, udp: true, proxy: groupName });
  }
  config.listeners = listeners;

  // 建立代理连接前先解析节点地址，不能依赖「代理节点」本身。
  const nodeDns = config.dns?.["proxy-server-nameserver"];
  const existingListen = config.dns?.listen;
  config.dns = {
    enable: true,
    listen: existingListen && !existingListen.startsWith("0.0.0.0:") ? existingListen : "127.0.0.1:1053",
    ipv6: false,
    "enhanced-mode": "fake-ip",
    "fake-ip-range": "198.18.0.1/16",
    "fake-ip-filter": [
      "rule-set:private-domain",
      "+.lan",
      "+.local",
      "+.home.arpa",
      "time.*.com",
      "ntp.*.com",
      "+.pool.ntp.org",
      "dns.msftncsi.com",
      "www.msftncsi.com",
      "www.msftconnecttest.com",
      "localhost.ptlogin2.qq.com",
      "localhost.sec.qq.com",
      "+.stun.*.*",
      "+.stun.*.*.*",
    ],
    "default-nameserver": ["223.5.5.5", "119.29.29.29"],
    "direct-nameserver": ["https://223.5.5.5/dns-query#DIRECT", "https://1.12.12.12/dns-query#DIRECT"],
    "direct-nameserver-follow-policy": true,
    "proxy-server-nameserver": nodeDns?.length ? nodeDns : ["https://223.5.5.5/dns-query#DIRECT", "https://1.12.12.12/dns-query#DIRECT"],
    nameserver: ["https://1.1.1.1/dns-query#代理节点", "https://8.8.8.8/dns-query#代理节点"],
    "nameserver-policy": {
      "rule-set:private-domain": "system",
      "rule-set:cn-domain": ["https://223.5.5.5/dns-query#DIRECT", "https://1.12.12.12/dns-query#DIRECT"],
    },
  };

  config.sniffer = {
    enable: true,
    "force-dns-mapping": true,
    "parse-pure-ip": true,
    "override-destination": true,
    sniff: {
      HTTP: { ports: [80, "8080-8880"], "override-destination": true },
      TLS: { ports: [443, 8443] },
      QUIC: { ports: [443, 8443] },
    },
    "skip-domain": ["Mijia Cloud", "+.push.apple.com"],
  };

  const base = "https://fastly.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo";
  function provider(category, name) {
    return {
      type: "http",
      behavior: category === "geosite" ? "domain" : "ipcidr",
      format: "mrs",
      url: base + "/" + category + "/" + name + ".mrs",
      path: "./ruleset/clash-rules/" + category + "-" + name + ".mrs",
      interval: 86400,
    };
  }

  config["rule-providers"] = {
    "private-domain": provider("geosite", "private"),
    "private-ip": provider("geoip", "private"),
    "telegram-ip": provider("geoip", "telegram"),
    "cn-domain": provider("geosite", "cn"),
    "cn-ip": provider("geoip", "cn"),
  };
  const serviceRules = [];
  for (const [name, , sources] of services) {
    for (const source of sources) {
      config["rule-providers"][source] = provider("geosite", source);
      serviceRules.push("RULE-SET," + source + "," + name);
    }
  }
  config.rules = [
    "RULE-SET,private-domain,DIRECT",
    "RULE-SET,private-ip,DIRECT,no-resolve",
    ...personalRules,
    ...serviceRules,
    "RULE-SET,telegram-ip,Telegram,no-resolve",
    "RULE-SET,cn-domain,国内",
    "RULE-SET,cn-ip,国内,no-resolve",
    "MATCH,默认出口",
  ];
  return config;
}
