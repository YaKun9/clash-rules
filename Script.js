// 订阅只提供节点。个人例外按从上到下的顺序匹配。
const personalRules = [
  // "DOMAIN-SUFFIX,example.org,DIRECT",
];

const groupIcons = "https://raw.githubusercontent.com/Orz-3/mini/0e2bab71d8dbe512db9b5e7a9000a5661dd0e327/Color/";
const serviceIcons = "https://raw.githubusercontent.com/lobehub/lobe-icons/5034719d101444e1e5931831bdc1a858c9111f8a/packages/static-png/light/";
const subscriptionNodes = {
  "include-all": true,
  "exclude-filter": "^(官网|官网地址|已用|已用流量|用量|剩余流量|到期|到期时间)[：:]",
};

// 分组顺序也是域名规则的匹配顺序。游戏下载优先于微软服务。
const services = [
  ["OpenAI", serviceIcons + "openai.png", ["openai"]],
  ["Claude", serviceIcons + "claude-color.png", ["anthropic"]],
  ["Gemini / Antigravity", serviceIcons + "gemini-color.png", ["google-gemini"]],
  ["Grok", serviceIcons + "grok.png", ["xai"]],
  ["Telegram", groupIcons + "Telegram.png", ["telegram"]],
  ["流媒体", groupIcons + "Streaming.png", ["netflix", "disney", "youtube", "hbo", "primevideo"]],
  ["游戏下载", groupIcons + "GAME.png", ["category-game-platforms-download"]],
  ["微软服务", groupIcons + "Microsoft.png", ["microsoft"]],
  ["Google 服务", groupIcons + "Google.png", ["google"]],
  ["Apple 服务", groupIcons + "Apple.png", ["apple"]],
];

function main(config) {
  if (!(config.proxies || []).length &&
      !Object.keys(config["proxy-providers"] || {}).length) {
    throw new Error("订阅中没有 proxies 节点或 proxy-providers 节点提供方");
  }

  config["proxy-groups"] = [
    { name: "默认出口", icon: groupIcons + "Global.png", type: "select", proxies: ["DIRECT", "代理节点"] },
    { name: "代理节点", icon: groupIcons + "Static.png", type: "select", ...subscriptionNodes },
    ...services.map(([name, icon]) => ({
      name, icon, type: "select", proxies: ["默认出口", "DIRECT"], ...subscriptionNodes,
    })),
    { name: "国内", icon: groupIcons + "CN.png", type: "select", proxies: ["DIRECT"], ...subscriptionNodes },
  ];

  if (config.dns?.fallback) {
    config.dns.fallback = config.dns.fallback.map(server =>
      server === "https://8.8.8.8/dns-query#♻️ 自动选择"
        ? "https://8.8.8.8/dns-query#代理节点"
        : server
    );
  }

  const base = "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo";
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
    "RULE-SET,cn-ip,国内",
    "MATCH,默认出口",
  ];
  return config;
}
