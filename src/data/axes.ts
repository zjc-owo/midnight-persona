import type { AxisKey, AxisMeta } from "../engine/types";

export const AXES: Record<AxisKey, AxisMeta> = {
  E: {
    key: "E",
    name: "社交供能",
    shortName: "供能",
    enName: "Social Energy",
    lowPole: "独处回血",
    highPole: "人群充能",
    color: "#38bdf8",
    basis: "大五外向性 · 社交能耗模型",
    lowSummary: "人群是耗电场景，真正让你恢复元气的是可控的安静、低噪音与独处空间。",
    midSummary: "具备场景切换能力：对频的人能聊到凌晨三点，不对频的饭局坐二十分钟就想隐身。",
    highSummary: "互动和表达能给你带来明确多巴胺，你天然习惯在连接、碰撞和表达中确认存在感。",
  },
  O: {
    key: "O",
    name: "认知跃迁",
    shortName: "跃迁",
    enName: "Cognitive Leap",
    lowPole: "锚定现实",
    highPole: "发散反骨",
    color: "#a78bfa",
    basis: "经验开放性 · 直觉发散度",
    lowSummary: "你更信任眼见为实的逻辑、落地经验与可复现的路径，对空泛画饼天然免疫。",
    midSummary: "一只脚踩在现实账本里，另一只脚随时准备试探新鲜玩法，既不盲目守旧也不乱飞。",
    highSummary: "大脑像常年开着二十个标签页，厌恶无聊的既定剧本，对隐喻、奇想与非线性解法极度着迷。",
  },
  C: {
    key: "C",
    name: "控局执念",
    shortName: "控局",
    enName: "Control & Drive",
    lowPole: "即兴随流",
    highPole: "秩序强驱",
    color: "#fbbf24",
    basis: "尽责性 · 控制点理论",
    lowSummary: "死板的条框会瞬间抽干你的灵魂，你在留白、临场发挥和截止前的高压冲刺里反而更有创造力。",
    midSummary: "重要事项心里有底牌和节点，日常琐事则允许自己松弛摸鱼，懂得在秩序与自由间找平衡。",
    highSummary: "你对失控有本能警觉，习惯提前铺好 Plan B，把混乱梳理成可控结构会让你获得深层踏实感。",
  },
  A: {
    key: "A",
    name: "情绪共鸣",
    shortName: "共鸣",
    enName: "Emotional Resonance",
    lowPole: "冷静抽离",
    highPole: "高敏共情",
    color: "#fb7185",
    basis: "HEXACO 情绪性 · 共情接收度",
    lowSummary: "面对波动你优先启动客观扫描与利弊评估，不容易被情绪裹挟，但有时会被误判成“太清醒”。",
    midSummary: "既能接住他人的情绪温度，也能在关键时刻拉回理性视角，不轻易为了迎合而丢掉立场。",
    highSummary: "你的情绪接收器分辨率极高，哪怕对方只换了一个标点或停顿半秒，你也能瞬间感知潜台词。",
  },
  D: {
    key: "D",
    name: "关系防备",
    shortName: "防备",
    enName: "Relational Guard",
    lowPole: "坦诚卸防",
    highPole: "分层设界",
    color: "#34d399",
    basis: "成人依恋回避维 · 自我监控",
    lowSummary: "你更愿意相信真诚能换来真诚，关系里不爱绕弯子，觉得对味就会很快把真实一面摊开。",
    midSummary: "对人有礼貌的温度，但把核心软肋放在第二道门后——需要时间与实证才会真正交出钥匙。",
    highSummary: "你的社交关系像精密分层的权限系统：表面可以很客气甚至很热情，但极少有人真正获准进入内核。",
  },
  F: {
    key: "F",
    name: "精神内耗",
    shortName: "内耗",
    enName: "Inner Friction",
    lowPole: "钝感翻篇",
    highPole: "深夜复盘",
    color: "#f97316",
    basis: "情绪反刍机制 · 焦虑敏感度",
    lowSummary: "你的心理减震系统很稳，事情过去就能快速翻篇，很少在夜里反复咀嚼已经无法改变的细节。",
    midSummary: "平常情绪稳定，但在触及核心在意的人或关键节点时，仍会在夜深人静时悄悄回放几遍。",
    highSummary: "你的大脑自带 4K 超清回放与最坏情景模拟器，一句没说好的话、一个未回的消息都能在凌晨自动续集。",
  },
};

export function describeAxisLevel(key: AxisKey, score: number): {
  tier: "low" | "mid" | "high";
  label: string;
  summary: string;
} {
  const meta = AXES[key];
  if (score <= 38) {
    return { tier: "low", label: `偏${meta.lowPole}`, summary: meta.lowSummary };
  }
  if (score >= 62) {
    return { tier: "high", label: `偏${meta.highPole}`, summary: meta.highSummary };
  }
  return { tier: "mid", label: "灰度平衡区", summary: meta.midSummary };
}
