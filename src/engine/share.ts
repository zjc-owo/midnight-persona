import { ARCHETYPE_MAP } from "../data/archetypes";
import { AXIS_KEYS, type AxisKey, type CompatibilityReport, type SharePayload } from "./types";

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function decodeShareCode(rawInput: string): SharePayload | null {
  try {
    let cleaned = rawInput.trim();
    // Support pasting full URL containing #r=MP1-... or #pair=MP1-...
    const match = cleaned.match(/MP1-[A-Za-z0-9_-]+/);
    if (match) {
      cleaned = match[0];
    }
    if (!cleaned.startsWith("MP1-")) return null;
    let b64 = cleaned.slice(4).replace(/-/g, "+").replace(/_/g, "/");
    while (b64.length % 4 !== 0) b64 += "=";
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as SharePayload;
    if (
      parsed.v !== 1 ||
      !Array.isArray(parsed.s) ||
      parsed.s.length !== 6 ||
      typeof parsed.p !== "string" ||
      !ARCHETYPE_MAP[parsed.p]
    ) {
      return null;
    }
    return {
      v: 1,
      n: String(parsed.n || "神秘旅人").slice(0, 16),
      s: parsed.s.map((x) => clamp(Math.round(Number(x) || 50), 0, 100)) as [
        number,
        number,
        number,
        number,
        number,
        number,
      ],
      p: parsed.p,
      sec: ARCHETYPE_MAP[parsed.sec] ? parsed.sec : parsed.p,
      h: parsed.h,
      t: parsed.t,
    };
  } catch {
    return null;
  }
}

export function payloadToScoreRecord(payload: SharePayload): Record<AxisKey, number> {
  return {
    E: payload.s[0],
    O: payload.s[1],
    C: payload.s[2],
    A: payload.s[3],
    D: payload.s[4],
    F: payload.s[5],
  };
}

export function buildPresetSharePayload(archetypeCode: string): SharePayload | null {
  const arch = ARCHETYPE_MAP[archetypeCode];
  if (!arch) return null;
  return {
    v: 1,
    n: `${arch.name}(范本)`,
    s: AXIS_KEYS.map((k) => arch.vector[k]) as [number, number, number, number, number, number],
    p: arch.code,
    sec: arch.bestMatches[0],
  };
}

/**
 * Psychodynamic dual-soul compatibility model:
 * - Resonance: shared wavelength on Openness (O) and Emotional Resonance (A)
 * - Boundary Fit: how well Social Energy (E) and Relational Guard (D) align without suffocating or freezing each other
 * - Complementarity: moderate healthy difference on Control (C) & Energy (E) creates spark rather than clone fatigue
 * - Stability: mutual Inner Friction (F) and high-guard clash risk
 */
export function computeCompatibility(me: SharePayload, other: SharePayload): CompatibilityReport {
  const s1 = payloadToScoreRecord(me);
  const s2 = payloadToScoreRecord(other);
  const arch1 = ARCHETYPE_MAP[me.p];
  const arch2 = ARCHETYPE_MAP[other.p];

  const diffO = Math.abs(s1.O - s2.O);
  const diffA = Math.abs(s1.A - s2.A);
  const diffE = Math.abs(s1.E - s2.E);
  const diffC = Math.abs(s1.C - s2.C);
  const diffD = Math.abs(s1.D - s2.D);

  // 1. Cognitive & emotional wavelength resonance
  const resonance = Math.round(clamp(100 - diffO * 0.58 - diffA * 0.42, 32, 98));

  // 2. Boundary safety: extreme anxious-pursuer (Low D + High F) vs extreme avoidant (High D) hurts boundary fit
  const anxiousAvoidantClash =
    (s1.D <= 38 && s1.F >= 62 && s2.D >= 68) || (s2.D <= 38 && s2.F >= 62 && s1.D >= 68) ? 20 : 0;
  const bothTooGuarded = s1.D >= 72 && s2.D >= 72 ? 12 : 0;
  const boundaryFit = Math.round(
    clamp(94 - diffD * 0.42 - diffE * 0.22 - anxiousAvoidantClash - bothTooGuarded, 28, 97),
  );

  // 3. Sweet-spot complementarity (ideal delta ~20-35 on C or E)
  const sweetC = 100 - Math.abs(diffC - 26) * 1.15;
  const sweetE = 100 - Math.abs(diffE - 22) * 0.95;
  const complement = Math.round(clamp(sweetC * 0.55 + sweetE * 0.45, 38, 96));

  // 4. Long-term anti-friction stability
  const avgF = (s1.F + s2.F) / 2;
  const bothLowC = s1.C <= 38 && s2.C <= 38 ? 10 : 0;
  const stability = Math.round(
    clamp(102 - avgF * 0.48 - Math.abs(s1.A - s2.A) * 0.22 - bothLowC, 30, 96),
  );

  // Archetype bonus/penalty
  let synergyAdjust = 0;
  if (arch1?.bestMatches.includes(other.p) || arch2?.bestMatches.includes(me.p)) {
    synergyAdjust += 6;
  }
  if (arch1?.clashMatch === other.p || arch2?.clashMatch === me.p) {
    synergyAdjust -= 5;
  }

  const overallScore = Math.round(
    clamp(
      resonance * 0.3 + boundaryFit * 0.28 + complement * 0.2 + stability * 0.22 + synergyAdjust,
      36,
      98,
    ),
  );

  let chemistryTitle = "微醺引力场 · 势均力敌";
  let chemistrySubtitle = "有同频的默契，也有足够让彼此好奇的新鲜棱角。";
  if (overallScore >= 86) {
    chemistryTitle = "深夜同频共振 · 宿命搭子";
    chemistrySubtitle = "不必费力翻译彼此的潜台词，连沉默都很舒服的高配组合。";
  } else if (overallScore >= 74) {
    chemistryTitle = "互补暗涌 · 越处越上头";
    chemistrySubtitle = "一个补足另一个的盲区，磨合过前 20% 后会变得极其稳固。";
  } else if (overallScore < 60) {
    chemistryTitle = "冰火碰撞实验 · 高能修罗场";
    chemistrySubtitle = "吸引力往往来自极度反差，但如果不好好约定沟通暗号，很容易互相误判。";
  }

  // Dynamic spark & conflict copy
  const sparkNote =
    diffO <= 22
      ? `你们在「认知跃迁」上频段高度接近（差值仅 ${diffO}），聊脑洞、聊三观几乎零卡顿，很容易产生“怎么连这个你也懂”的惊喜感。`
      : diffC >= 24
        ? `你们在「控局执念」上形成天然互补（${me.n} ${s1.C} vs ${other.n} ${s2.C}）：一个负责给生活注入松弛和变数，一个负责在关键时刻稳住底盘。`
        : `${arch1?.name ?? me.p} 与 ${arch2?.name ?? other.p} 相遇，最大的火花在于彼此能照见对方平时藏起来的另一面。`;

  let conflictWarning =
    "你们的主要摩擦点不在于三观不合，而在于疲劳时各自处理情绪的节奏不同。";
  if (anxiousAvoidantClash > 0) {
    conflictWarning =
      "高危预警【追逃循环】：一方在不安时渴望立刻确认与贴近，另一方在压力下本能想先退回洞穴静音——若不提前讲明规则，极易演变成“越追越躲”。";
  } else if (bothTooGuarded > 0) {
    conflictWarning =
      "高危预警【礼貌死锁】：两个人防备心都很高，都习惯等对方先迈出一步；明明心里都在意，表面却比谁更云淡风轻。";
  } else if (diffA >= 34) {
    conflictWarning =
      "温差预警【情绪 vs 逻辑错频】：一方倾诉时要的是先抱一抱，另一方张口就给三点复盘方案，明明都是好意却容易把天聊死。";
  } else if (avgF >= 64) {
    conflictWarning =
      "内耗共振预警：两位的深夜复盘雷达都很灵敏，遇到误会时千万别各自憋着脑补三万字，越沉默越容易互相误伤。";
  } else if (diffE >= 36) {
    conflictWarning =
      "电量错位预警：一位靠人群与聊天回血，一位靠独处静音续命——需要明确约定“各自放风时间”，别把独处当成冷落。";
  }

  const survivalGuide: [string, string, string] = [
    anxiousAvoidantClash > 0
      ? "约定一个“暂停暗号”：需要冷静的一方必须说清“我 2 小时后回来聊”，绝不无声失联。"
      : diffE >= 30
        ? "尊重彼此的社交电量阈值：外向方去玩时不必强拉，内向方静音时发个小表情报备即可。"
        : "保持每周至少一次无手机干扰的深夜深聊，这是你们关系最稳的充电口。",
    diffA >= 28
      ? "遇事倾诉前先报菜单：“我现在只想吐槽求安慰”还是“帮我出主意”，瞬间消灭 80% 吵架。"
      : diffC >= 26
        ? "重要出行或合作时，把“规划权”和“即兴彩蛋权”分开承包，别拿同一套标准互相嫌弃。"
        : "你们很懂彼此的分寸，偶尔可以主动打破客气，多说一句直接的夸奖或偏爱。",
    avgF >= 60
      ? "建立“24 小时清零协议”：任何让人心里泛酸的小细节，不过夜直接温和摊开问一句，禁止隔空猜心。"
      : "继续保留彼此的独立精神世界——你们最好看的状态，是各自发光又随时同频。",
  ];

  return {
    me,
    other,
    overallScore,
    chemistryTitle,
    chemistrySubtitle,
    metrics: {
      resonance,
      boundaryFit,
      complement,
      stability,
    },
    sparkNote,
    conflictWarning,
    survivalGuide,
  };
}
