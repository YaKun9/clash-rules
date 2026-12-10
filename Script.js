// 订阅只提供节点。个人例外按从上到下的顺序匹配。
const personalRules = [
  // "DOMAIN-SUFFIX,example.org,DIRECT",
];

const groupIcons = "https://raw.githubusercontent.com/Orz-3/mini/0e2bab71d8dbe512db9b5e7a9000a5661dd0e327/Color/";
const serviceIcons = "https://raw.githubusercontent.com/lobehub/lobe-icons/5034719d101444e1e5931831bdc1a858c9111f8a/packages/static-png/light/";

// [上游 geosite 名称, 客户端显示的策略组, 品牌图标文件名]
const services = [
  ["openai", "OpenAI", "openai.png"],
  ["anthropic", "Claude", "claude-color.png"],
  ["google-gemini", "Gemini / Antigravity", "gemini-color.png"],
  ["xai", "Grok", "grok.png"],
];

function main(config) {
  if (!(config.proxies || []).length &&
      !Object.keys(config["proxy-providers"] || {}).length) {
    throw new Error("订阅中没有 proxies 节点或 proxy-providers 节点提供方");
  }

  config["proxy-groups"] = [
    { name: "默认出口", icon: groupIcons + "Global.png", type: "select", proxies: ["DIRECT", "代理节点"] },
    { name: "代理节点", icon: groupIcons + "Static.png", type: "select", "include-all": true },
    ...services.map(([, name, icon]) => ({
      name, icon: serviceIcons + icon, type: "select", proxies: ["默认出口", "DIRECT"], "include-all": true,
    })),
  ];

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
  };
  for (const [source] of services) {
    config["rule-providers"][source] = provider("geosite", source);
  }
  config.rules = [
    "RULE-SET,private-domain,DIRECT",
    "RULE-SET,private-ip,DIRECT,no-resolve",
    ...personalRules,
    ...services.map(([source, name]) => "RULE-SET," + source + "," + name),
    "MATCH,默认出口",
  ];
  return config;
}
