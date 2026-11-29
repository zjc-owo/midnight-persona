import { ARCHETYPES, HIDDEN_ENDING_MAP } from "../data/archetypes";
import { AXES, describeAxisLevel } from "../data/axes";
import { ADAPTIVE_PROBES, QUESTION_MAP } from "../data/questions";
import {
  AXIS_KEYS,
  type AdaptiveProbeSummary,
  type AnswerRecord,
  type ArchetypeMatch,
  type AxisKey,
  type AxisStat,
  type AxisWeights,
  type BehavioralProfile,
  type ContextTag,
  type HiddenEnding,
  type MentalMeter,
  type PsychometricReport,
  type Question,
  type SharePayload,
  type TensionInsight,
} from "./types";

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

interface QuestionEvaluation {
  contributions: AxisWeights;
  minBounds: AxisWeights;
  maxBounds: AxisWeights;
  contextTag: ContextTag;
  easterEggTag?: string;
  evidencePhrase: string;
  timedOut: boolean;
}

export function evaluateAnswer(question: Question, record: AnswerRecord): QuestionEvaluation {
  const contributions: AxisWeights = {};
  const minBounds: AxisWeights = {};
  const maxBounds: AxisWeights = {};
  let contextTag: ContextTag = question.contextTag ?? "neutral";
  let easterEggTag: string | undefined;
  let evidencePhrase = "";
  let timedOut = false;

  if (question.type === "story_choice" || question.type === "flash_instinct") {
    const optionId =
      record.payload.kind === "story_choice" || record.payload.kind === "flash_instinct"
        ? record.payload.optionId
        : "";
    if (record.payload.kind === "flash_instinct") {
      timedOut = record.payload.timedOut;
    }
    const chosen = question.options.find((o) => o.id === optionId) ?? question.options[0];
    if (chosen) {
      contextTag = chosen.contextTag ?? contextTag;
      easterEggTag = chosen.easterEggTag;
      evidencePhrase = chosen.evidencePhrase;
      for (const axis of AXIS_KEYS) {
        const vals = question.options.map((o) => o.weights[axis] ?? 0);
        const minV = Math.min(...vals);
        const maxV = Math.max(...vals);
        if (minV !== maxV) {
          minBounds[axis] = minV;
          maxBounds[axis] = maxV;
          contributions[axis] = chosen.weights[axis] ?? 0;
        }
      }
      if (timedOut) {
        // Hesitating past the 5s flash timer carries subtle genuine friction/deliberation signal
        contributions.F = (contributions.F ?? 0) + 0.45;
        maxBounds.F = (maxBounds.F ?? 0) + 0.45;
        if (minBounds.F === undefined) minBounds.F = 0;
      }
    }
  } else if (question.type === "spectrum") {
    const value = record.payload.kind === "spectrum" ? clamp(record.payload.value, 0, 100) : 50;
    const norm = (value - 50) / 50; // -1 .. +1
    evidencePhrase =
      value <= 35
        ? question.leftEvidence
        : value >= 65
          ? question.rightEvidence
          : question.midEvidence;
    for (const axis of AXIS_KEYS) {
      const maxW = question.maxWeights[axis];
      if (maxW && maxW !== 0) {
        const absW = Math.abs(maxW);
        minBounds[axis] = -absW;
        maxBounds[axis] = absW;
        contributions[axis] = norm * maxW;
      }
    }
  } else if (question.type === "multi_pick") {
    const pickedIds = record.payload.kind === "multi_pick" ? record.payload.bubbleIds : [];
    const multipliers = [1.25, 0.85, 0.7];
    const pickedBubbles = pickedIds
      .map((id) => question.bubbles.find((b) => b.id === id))
      .filter((b): b is NonNullable<typeof b> => Boolean(b));

    evidencePhrase = pickedBubbles[0]?.evidencePhrase ?? "";

    for (const axis of AXIS_KEYS) {
      let minSum = Infinity;
      let maxSum = -Infinity;
      const count = question.pickCount;
      // Exact min/max over ordered pairs (count is 2 over 6 items = 30 pairs)
      for (let i = 0; i < question.bubbles.length; i += 1) {
        for (let j = 0; j < question.bubbles.length; j += 1) {
          if (count === 2 && i === j) continue;
          const v1 = (question.bubbles[i].weights[axis] ?? 0) * multipliers[0];
          const v2 = count >= 2 ? (question.bubbles[j].weights[axis] ?? 0) * multipliers[1] : 0;
          const sum = v1 + v2;
          if (sum < minSum) minSum = sum;
          if (sum > maxSum) maxSum = sum;
        }
      }
      if (minSum !== maxSum && Number.isFinite(minSum) && Number.isFinite(maxSum)) {
        minBounds[axis] = minSum;
        maxBounds[axis] = maxSum;
        let userSum = 0;
        pickedBubbles.forEach((b, idx) => {
          userSum += (b.weights[axis] ?? 0) * (multipliers[idx] ?? 0.7);
        });
        contributions[axis] = userSum;
      }
    }
  } else if (question.type === "allocation") {
    const rawVals =
      record.payload.kind === "allocation" ? record.payload.values : ([34, 33, 33] as [number, number, number]);
    const total = rawVals[0] + rawVals[1] + rawVals[2] || 100;
    const ratios = rawVals.map((v) => v / total);
    const topIdx = ratios[0] >= ratios[1] && ratios[0] >= ratios[2] ? 0 : ratios[1] >= ratios[2] ? 1 : 2;
    evidencePhrase = `把最高比例（${Math.round(ratios[topIdx] * 100)}%）的心理能量投给了「${question.buckets[topIdx].label}」`;

    for (const axis of AXIS_KEYS) {
      const wVals = question.buckets.map((b) => b.weightsPer100[axis] ?? 0);
      const minV = Math.min(...wVals);
      const maxV = Math.max(...wVals);
      if (minV !== maxV) {
        minBounds[axis] = minV;
        maxBounds[axis] = maxV;
        contributions[axis] =
          ratios[0] * wVals[0] + ratios[1] * wVals[1] + ratios[2] * wVals[2];
      }
    }
  }

  return {
    contributions,
    minBounds,
    maxBounds,
    contextTag,
    easterEggTag,
    evidencePhrase,
    timedOut,
  };
}

export function computeAxisStats(answers: AnswerRecord[]): {
  axisStats: Record<AxisKey, AxisStat>;
  scores: Record<AxisKey, number>;
  easterEggTags: string[];
  evidenceSnippets: string[];
  timedOutCount: number;
} {
  const rawSums: Record<AxisKey, number> = { E: 0, O: 0, C: 0, A: 0, D: 0, F: 0 };
  const minSums: Record<AxisKey, number> = { E: 0, O: 0, C: 0, A: 0, D: 0, F: 0 };
  const maxSums: Record<AxisKey, number> = { E: 0, O: 0, C: 0, A: 0, D: 0, F: 0 };
  const itemSignals: Record<AxisKey, number[]> = { E: [], O: [], C: [], A: [], D: [], F: [] };
  const publicSignals: Record<AxisKey, number[]> = { E: [], O: [], C: [], A: [], D: [], F: [] };
  const privateSignals: Record<AxisKey, number[]> = { E: [], O: [], C: [], A: [], D: [], F: [] };

  const easterEggTags: string[] = [];
  const weightedEvidence: Array<{ text: string; strength: number }> = [];
  let timedOutCount = 0;

  for (const record of answers) {
    const q = QUESTION_MAP[record.questionId];
    if (!q) continue;
    const ev = evaluateAnswer(q, record);
    if (ev.easterEggTag) easterEggTags.push(ev.easterEggTag);
    if (ev.timedOut) timedOutCount += 1;

    let maxNormDist = 0;
    for (const axis of AXIS_KEYS) {
      const minB = ev.minBounds[axis];
      const maxB = ev.maxBounds[axis];
      const contrib = ev.contributions[axis];
      if (minB !== undefined && maxB !== undefined && contrib !== undefined && maxB > minB) {
        rawSums[axis] += contrib;
        minSums[axis] += minB;
        maxSums[axis] += maxB;
        const itemPct = clamp(((contrib - minB) / (maxB - minB)) * 100, 0, 100);
        itemSignals[axis].push(itemPct);
        if (ev.contextTag === "public") publicSignals[axis].push(itemPct);
        if (ev.contextTag === "private") privateSignals[axis].push(itemPct);
        maxNormDist = Math.max(maxNormDist, Math.abs(itemPct - 50) * (maxB - minB));
      }
    }

    if (ev.evidencePhrase) {
      weightedEvidence.push({
        text: ev.evidencePhrase,
        strength: maxNormDist + (q.isAdaptive ? 35 : 0),
      });
    }
  }

  const axisStats = {} as Record<AxisKey, AxisStat>;
  const scores = {} as Record<AxisKey, number>;

  for (const axis of AXIS_KEYS) {
    const span = maxSums[axis] - minSums[axis];
    const samples = itemSignals[axis];
    let score = 50;
    if (span > 0 && samples.length > 0) {
      const rawPct = ((rawSums[axis] - minSums[axis]) / span) * 100;
      // Gentle shrinkage only for very small sample sizes; full range at >= 5 items
      const shrinkWeight = samples.length < 5 ? (5 - samples.length) * 0.08 : 0;
      const stabilized = rawPct * (1 - shrinkWeight) + 50 * shrinkWeight;
      score = Math.round(clamp(stabilized, 4, 96));
    }

    const mean = samples.length > 0 ? samples.reduce((a, b) => a + b, 0) / samples.length : 50;
    const variance =
      samples.length > 1
        ? samples.reduce((acc, val) => acc + (val - mean) ** 2, 0) / samples.length
        : 0;
    const internalSplit = Math.round(Math.sqrt(variance) * 10) / 10;

    const pub = publicSignals[axis];
    const priv = privateSignals[axis];

    axisStats[axis] = {
      key: axis,
      score,
      rawSum: Math.round(rawSums[axis] * 100) / 100,
      minPossible: Math.round(minSums[axis] * 100) / 100,
      maxPossible: Math.round(maxSums[axis] * 100) / 100,
      sampleCount: samples.length,
      internalSplit,
      publicAvg: pub.length > 0 ? Math.round(pub.reduce((a, b) => a + b, 0) / pub.length) : null,
      privateAvg: priv.length > 0 ? Math.round(priv.reduce((a, b) => a + b, 0) / priv.length) : null,
    };
    scores[axis] = score;
  }

  // Pick top 4 unique defining evidence phrases
  const seen = new Set<string>();
  const evidenceSnippets = weightedEvidence
    .sort((a, b) => b.strength - a.strength)
    .map((e) => e.text)
    .filter((t) => {
      if (seen.has(t)) return false;
      seen.add(t);
      return true;
    })
    .slice(0, 4);

  return { axisStats, scores, easterEggTags, evidenceSnippets, timedOutCount };
}

/**
 * Dynamically picks 3 Anchor Probes after Act IV based on:
 * 1) Secret Midnight Observer branch gate (if Q11_D was chosen)
 * 2) Cross-axis tension probes (when strong duality signals emerge)
 * 3) Highest ambiguity / internal contradiction axes
 */
export function selectAdaptiveProbes(answers: AnswerRecord[]): {
  probes: Question[];
  summary: AdaptiveProbeSummary;
} {
  const { axisStats, scores, easterEggTags } = computeAxisStats(answers);
  const chosen: Question[] = [];
  const targetedAxes = new Set<AxisKey>();
  const reasons: string[] = [];

  const pushById = (id: string, reason: string) => {
    if (chosen.length >= 3) return;
    if (chosen.some((q) => q.id === id)) return;
    const probe = ADAPTIVE_PROBES.find((p) => p.id === id);
    if (!probe) return;
    chosen.push(probe);
    probe.targetAxes?.forEach((ax) => targetedAxes.add(ax));
    reasons.push(reason);
  };

  // 1. Secret branch gate
  if (easterEggTags.includes("midnight_observer_1")) {
    pushById("P_SECRET_MIDNIGHT", "触发了 01:15 窗外路灯隐藏暗号，接通 03:33 特别频段");
  }

  // 2. Cross-axis tension probes
  if (chosen.length < 3 && scores.E >= 56 && scores.D >= 56) {
    pushById("P_SPLIT_ED", "检测到「高社交表现 × 高关系防备」双层波形");
  } else if (chosen.length < 3 && scores.F >= 58 && (scores.C <= 46 || scores.C >= 62)) {
    pushById("P_SPLIT_CF", "检测到「执行节奏 × 精神内耗」明显拉扯信号");
  } else if (chosen.length < 3 && scores.F >= 56 && (scores.A <= 46 || scores.D >= 62)) {
    pushById("P_SPLIT_AF", "检测到「冷静外壳 × 暗涌情绪」的隐性反差");
  }

  // 3. Rank axes by ambiguity (near 50) + internal split (contradiction across scenarios)
  const rankedAxes = [...AXIS_KEYS].sort((a, b) => {
    const scoreA = (50 - Math.abs(axisStats[a].score - 50)) * 0.9 + axisStats[a].internalSplit * 1.15;
    const scoreB = (50 - Math.abs(axisStats[b].score - 50)) * 0.9 + axisStats[b].internalSplit * 1.15;
    return scoreB - scoreA;
  });

  for (const axis of rankedAxes) {
    if (chosen.length >= 3) break;
    const stat = axisStats[axis];
    const reason =
      stat.internalSplit >= 24
        ? `【${AXES[axis].name}】在不同场景中呈现双面反差（离散度 ${Math.round(stat.internalSplit)}）`
        : `【${AXES[axis].name}】落在灰度边界区（暂测 ${stat.score} 分），需要定锚校准`;
    pushById(`P_${axis}`, reason);
  }

  return {
    probes: chosen,
    summary: {
      probeIds: chosen.map((p) => p.id),
      targetedAxes: Array.from(targetedAxes),
      reasonText: reasons.join("；"),
    },
  };
}

export function matchArchetypes(scores: Record<AxisKey, number>): {
  primary: ArchetypeMatch;
  secondary: ArchetypeMatch;
  allMatches: ArchetypeMatch[];
} {
  const userCentered = AXIS_KEYS.map((k) => scores[k] - 50);
  const userNorm = Math.sqrt(userCentered.reduce((acc, v) => acc + v * v, 0));

  const scored = ARCHETYPES.map((arch) => {
    let weightedSqDist = 0;
    let totalW = 0;
    let dot = 0;
    let archNormSq = 0;

    for (const k of AXIS_KEYS) {
      const w = arch.focusAxes.includes(k) ? 1.35 : 1.0;
      const diff = scores[k] - arch.vector[k];
      weightedSqDist += w * diff * diff;
      totalW += w;

      const u = scores[k] - 50;
      const a = arch.vector[k] - 50;
      dot += w * u * a;
      archNormSq += w * a * a;
    }

    const rmsDist = Math.sqrt(weightedSqDist / totalW); // 0..90
    const distSim = clamp(100 - rmsDist * 1.35, 5, 99);

    let cosineSim = 50;
    if (userNorm > 6 && archNormSq > 1) {
      const userWeightedNorm = Math.sqrt(
        AXIS_KEYS.reduce(
          (acc, k) => acc + (arch.focusAxes.includes(k) ? 1.35 : 1.0) * (scores[k] - 50) ** 2,
          0,
        ),
      );
      const cos = dot / (userWeightedNorm * Math.sqrt(archNormSq)); // -1..1
      cosineSim = clamp((cos + 1) * 50, 0, 100);
    }

    // Blend absolute distance (65%) and profile shape correlation (35%)
    const combined = Math.round(clamp(distSim * 0.65 + cosineSim * 0.35, 10, 99));
    return { archetype: arch, similarity: combined, blendPct: 0 };
  }).sort((a, b) => b.similarity - a.similarity);

  const top1 = scored[0];
  const top2 = scored[1];
  const gap = Math.max(0, top1.similarity - top2.similarity);
  const primaryBlend = Math.round(clamp(54 + gap * 1.9, 54, 88));
  const secondaryBlend = 100 - primaryBlend;

  top1.blendPct = primaryBlend;
  top2.blendPct = secondaryBlend;

  return {
    primary: top1,
    secondary: top2,
    allMatches: scored,
  };
}

export function detectTensions(
  scores: Record<AxisKey, number>,
  axisStats: Record<AxisKey, AxisStat>,
  maskGap: number,
): TensionInsight[] {
  const candidates: TensionInsight[] = [];

  if (scores.E >= 56 && scores.D >= 58) {
    candidates.push({
      id: "social_curator_wall",
      title: "外热内冷的社交策展感",
      subtitle: "高社交供能 × 高关系防备",
      intensity: Math.round((scores.E + scores.D) / 2),
      sharpText: "你完全有能力把任何冷场盘活，但热闹越盛，你心里的密码锁拧得越紧——你在社交场里大方交付的是魅力，严密看守的是软肋。",
      roastText: "嘴上已经跟刚认识的朋友约好下次去冰岛，微信列表里已经悄悄给对方划进了“仅聊天 + 半年可见”尊享区。",
      healText: "你的热情是真的，需要安全距离也是真的。两者并不冲突，你只是懂得把真心留给经过时间筛选的人。",
    });
  }

  if (scores.C <= 46 && scores.F >= 58) {
    candidates.push({
      id: "couch_overthinker",
      title: "嘴上躺平，脑内连夜写 PPT",
      subtitle: "低控局行动 × 高精神内耗",
      intensity: Math.round((100 - scores.C + scores.F) / 2),
      sharpText: "你的内耗并不是源于“没能力”，而是大脑里的理想标准和手头的启动惯性长期对撞——身体没动，脑子已经替你累完了十场仗。",
      roastText: "行动上死猪不怕开水烫，精神上已经因为三周后的截止日期在凌晨两点自己开庭审判了自己八回。",
      healText: "拖延常常是完美主义的伪装。先把动作降到荒谬的 5 分钟起步，你会发现动起来之后焦虑反而瞬间退潮。",
    });
  }

  if (scores.A >= 60 && scores.D >= 58) {
    candidates.push({
      id: "armored_empath",
      title: "高敏雷达配冷面外壳",
      subtitle: "高情绪共鸣 × 高关系防备",
      intensity: Math.round((scores.A + scores.D) / 2),
      sharpText: "别人以为你克制甚至有点疏离，其实对方哪怕换了一个标点符号，你的情绪雷达已经第一时间捕捉到了风向，只是你体面地没有拆穿。",
      roastText: "内心戏已经演到第 48 集虐心大结局，发出去的回复只有体面得体到令人发指的两个字：“好的。”",
      healText: "敏感让你读懂了很多人世间的微光，高防备则护住了你不被轻易消耗。对真正可信的人，偶尔允许自己露出一半情绪吧。",
    });
  }

  if (scores.C >= 62 && scores.F >= 60) {
    candidates.push({
      id: "overclocked_perfection",
      title: "高配控场者的深夜耗电",
      subtitle: "高控局执念 × 高精神内耗",
      intensity: Math.round((scores.C + scores.F) / 2),
      sharpText: "你白天把所有局控得滴水不漏、替别人把坑填平，到了凌晨两点还在拿着放大镜检讨自己今天是不是哪里还能再多做 5%。",
      roastText: "别人考 80 分已经去吃火锅庆祝了，你考 96 分在被窝里盯着丢掉的那 4 分复盘到天亮。",
      healText: "你的责任感非常可贵，但你不是永动机。允许自己偶尔交付一个“够用就好”的 80 分版本，是高段位自律。",
    });
  }

  if (scores.O >= 62 && scores.C >= 60) {
    candidates.push({
      id: "anchored_rebel",
      title: "自由魂被安全感拴住脚踝",
      subtitle: "高认知跃迁 × 高控局执念",
      intensity: Math.round((scores.O + scores.C) / 2),
      sharpText: "你的灵魂狂热向往一切反常规的新世界，但身体在出发前会默默查完三遍应急预案、预算底线和退改签条款。",
      roastText: "一边幻想明天裸辞去冰岛追极光，一边顺手用 Excel 拉完了未来十二个月的现金流抗风险模型。",
      healText: "这其实是一种极其罕见的超能力：既有抬头看星空的野心，又有把理想安全落地的工程底盘。",
    });
  }

  if (scores.A <= 44 && scores.F >= 58) {
    candidates.push({
      id: "logical_bruise",
      title: "逻辑铁壳下的隐性委屈",
      subtitle: "冷静抽离 × 高精神内耗",
      intensity: Math.round((100 - scores.A + scores.F) / 2),
      sharpText: "你习惯用清醒、客观和讲道理替自己武装，连难过都要先分析成因。真正刺痛你的，往往是没人看穿你讲完道理后其实也很想被无条件偏爱。",
      roastText: "嘴硬得像一块花岗岩，明明委屈得想踹墙，开口还是极其专业地做了一段情绪复盘。",
      healText: "理智是你的强项，但它不需要代替你否认痛感。在安全的人面前说一句“我就是有点难过”，不会削弱你的强大。",
    });
  }

  if (scores.E <= 42 && scores.A >= 60) {
    candidates.push({
      id: "quiet_warmth",
      title: "低耗电的深水暖炉",
      subtitle: "独处回血 × 高情绪共鸣",
      intensity: Math.round((100 - scores.E + scores.A) / 2),
      sharpText: "你在大群里像个透明背景板，但在一对一的深夜对话里，你给出的细腻理解与共情密度足以让对方记住很多年。",
      roastText: "十人饭局里电量 15 分钟见底，但好朋友半夜三点打来电话，你居然能温柔在线撑到天亮。",
      healText: "你不需要变成喧闹的社交达人，你的温柔本来就是小范围高纯度定制款。",
    });
  }

  if (scores.O >= 64 && scores.F <= 40) {
    candidates.push({
      id: "lucid_gambler",
      title: "反内耗的清醒冒险家",
      subtitle: "高认知跃迁 × 低精神内耗",
      intensity: Math.round((scores.O + (100 - scores.F)) / 2),
      sharpText: "你对世界充满好奇，却几乎不被失败羞耻感绑架——对大多数人来说冒险是赌博，对你来说不过是换个副本刷体验。",
      roastText: "别人纠结半年没敢迈出第一步，你已经试完两个野路子顺便把翻车经历剪成段子发群里了。",
      healText: "保持这份敢试敢翻篇的轻盈感，它能带你去到很多焦虑者一辈子只敢观望的地方。",
    });
  }

  if (maskGap >= 20) {
    candidates.push({
      id: "public_private_shift",
      title: "台前高配 × 幕后切换温差",
      subtitle: `公开场景与独处场景实测偏差 ${maskGap}%`,
      intensity: clamp(55 + maskGap, 60, 96),
      sharpText: "系统对比了你在公开社交与深夜独处题组中的作答轨迹，发现你存在明显的“角色切换温差”——你很懂得按场合调频，但也因此比常人更消耗后台电量。",
      roastText: "白天在社会舞台上全自动运行高情商插件，一进家门“啪”一下拔掉电源直接退化成原生形态。",
      healText: "懂得按场景切换面具是成熟的能力，只需记得每天留出一段彻底卸妆、不必表演的独处回血窗口。",
    });
  }

  const highSplitAxis = AXIS_KEYS.map((k) => axisStats[k]).sort(
    (a, b) => b.internalSplit - a.internalSplit,
  )[0];
  if (candidates.length < 2 && highSplitAxis && highSplitAxis.internalSplit >= 22) {
    candidates.push({
      id: `split_${highSplitAxis.key}`,
      title: `【${AXES[highSplitAxis.key].name}】情境双面性`,
      subtitle: `同维度跨情境波动幅度 ${Math.round(highSplitAxis.internalSplit)}`,
      intensity: clamp(52 + Math.round(highSplitAxis.internalSplit), 55, 92),
      sharpText: `你在「${AXES[highSplitAxis.key].name}」上并不是固定死板的单色条，而是强情境驱动——遇到在乎的人或关键场域，你的表现会和常态拉开巨大反差。`,
      roastText: `别拿单一标签框你了，你在「${AXES[highSplitAxis.key].name}」上完全看心情和对象切换档位，主打一个薛定谔式不可预测。`,
      healText: `这种跨情境弹性说明你不是刻板反应机器，你懂得根据现实温度调整自己的出场方式。`,
    });
  }

  // Fallback balanced self-consistency insight if user is genuinely steady & non-contradictory
  if (candidates.length === 0) {
    candidates.push({
      id: "rare_coherence",
      title: "罕见的低摩擦自洽态",
      subtitle: "6 维波形协同一致 · 内外损耗极低",
      intensity: 76,
      sharpText: "你的 6 维剖面几乎没有互相打架的撕裂角——你的行动方式、情绪节奏和边界感彼此咬合得相当顺滑，这在高压都市人群里非常稀缺。",
      roastText: "观测仪扫描三遍都没扫出严重精神内耗病灶，你这种表里如一的稳态人类放在网上简直像保护动物。",
      healText: "你的内在秩序与外在表达高度一致，这种稳稳的自洽感是你走长路最宝贵的底气。",
    });
  }

  return candidates.sort((a, b) => b.intensity - a.intensity).slice(0, 3);
}

export function buildBehavioralProfile(
  answers: AnswerRecord[],
  axisStats: Record<AxisKey, AxisStat>,
  timedOutCount: number,
): BehavioralProfile {
  const validTimes = answers
    .map((a) => clamp(a.responseTimeMs, 400, 45000))
    .filter((t) => Number.isFinite(t));
  const avgResponseSec =
    validTimes.length > 0
      ? Math.round((validTimes.reduce((a, b) => a + b, 0) / validTimes.length / 1000) * 10) / 10
      : 5.0;
  const totalRevisions = answers.reduce((acc, a) => acc + (a.revisionCount || 0), 0);

  let decisivenessLabel = "稳健权衡型";
  let decisivenessNote = `平均每题耗时 ${avgResponseSec} 秒，既有直觉锚点也会在关键情境里短暂权衡。`;
  if (avgResponseSec <= 4.2 && totalRevisions <= 1 && timedOutCount === 0) {
    decisivenessLabel = "零延迟直觉型";
    decisivenessNote = `平均每题仅 ${avgResponseSec} 秒且几乎零反复修改——你的潜意识反应极快，几乎不经过自我审查粉饰。`;
  } else if (totalRevisions >= 3 || timedOutCount >= 2 || avgResponseSec >= 10.5) {
    decisivenessLabel = "高敏斟酌型";
    decisivenessNote = `作答中出现 ${totalRevisions} 次改选 / ${timedOutCount} 次闪选超时（均时 ${avgResponseSec} 秒）——你对文字背后的微妙分寸非常敏感，不轻易草率定调。`;
  }

  // Compare public vs private normalized signals across axes that have both
  const gaps: number[] = [];
  for (const k of AXIS_KEYS) {
    const pub = axisStats[k].publicAvg;
    const priv = axisStats[k].privateAvg;
    if (pub !== null && priv !== null) {
      gaps.push(Math.abs(pub - priv));
    }
  }
  const maskGap = gaps.length > 0 ? Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length) : 10;

  let maskSummary = "你的社交表达与独处底色基本同频，懒得在人前演一套截然相反的剧本。";
  if (maskGap >= 24) {
    maskSummary = `实测公开场与深夜独处行为差值达 ${maskGap}%——你自带高阶“社会体面切换器”，白天与凌晨两点的你像两套平行系统。`;
  } else if (maskGap >= 15) {
    maskSummary = `公开场与私密场存在 ${maskGap}% 的柔和温差——你会根据关系亲疏决定开放多少真实频道。`;
  }

  return {
    avgResponseSec,
    totalRevisions,
    timedOutCount,
    decisivenessLabel,
    decisivenessNote,
    maskGap,
    maskSummary,
  };
}

export function detectHiddenEndings(
  scores: Record<AxisKey, number>,
  axisStats: Record<AxisKey, AxisStat>,
  behavior: BehavioralProfile,
  easterEggTags: string[],
): HiddenEnding[] {
  const unlocked: HiddenEnding[] = [];

  if (easterEggTags.includes("midnight_observer_2")) {
    unlocked.push(HIDDEN_ENDING_MAP.MIDNIGHT);
  }

  const flightHits = easterEggTags.filter((t) => t === "flight_mode").length;
  if (flightHits >= 2 && scores.E <= 42 && scores.D >= 58) {
    unlocked.push(HIDDEN_ENDING_MAP["404"]);
  }

  const maxSplit = Math.max(...AXIS_KEYS.map((k) => axisStats[k].internalSplit));
  if (maxSplit >= 31 || behavior.totalRevisions >= 3 || behavior.maskGap >= 28) {
    unlocked.push(HIDDEN_ENDING_MAP.GLITCH);
  }

  if (
    behavior.avgResponseSec > 0 &&
    behavior.avgResponseSec <= 4.2 &&
    behavior.timedOutCount === 0 &&
    behavior.totalRevisions <= 1
  ) {
    unlocked.push(HIDDEN_ENDING_MAP.SPEED);
  }

  return unlocked;
}

export function computeMentalMeters(scores: Record<AxisKey, number>): MentalMeter[] {
  const socialBattery = clamp(Math.round(scores.E * 0.72 + (100 - scores.D) * 0.28), 8, 98);
  const ghostProb = clamp(Math.round((100 - scores.E) * 0.48 + scores.D * 0.42 + (100 - scores.A) * 0.1), 5, 97);
  const stubbornMouth = clamp(Math.round(scores.D * 0.55 + scores.F * 0.25 + (100 - scores.E) * 0.2), 6, 98);
  const midnightReplayMin = Math.round(clamp(scores.F * 1.45 + scores.A * 0.25 - 15, 5, 160));

  return [
    {
      id: "battery",
      label: "社交电量续航",
      value: socialBattery,
      displayValue: `${socialBattery}%`,
      caption: socialBattery >= 65 ? "连赶两摊还能聊到天亮" : socialBattery <= 35 ? "聚会 45 分钟后开始倒计时回家" : "看人下菜碟，对频就能无限续电",
    },
    {
      id: "ghost_prob",
      label: "已读不回 / 意念回复率",
      value: ghostProb,
      displayValue: `${ghostProb}%`,
      caption: ghostProb >= 65 ? "通知栏已读 = 我在心里回过了" : ghostProb <= 35 ? "基本秒回，讨厌吊着别人" : "重要消息秒回，废话择吉日回复",
    },
    {
      id: "stubborn",
      label: "嘴硬心软反差值",
      value: stubbornMouth,
      displayValue: `${stubbornMouth}%`,
      caption: stubbornMouth >= 68 ? "死鸭子嘴硬代表，越在意越装冷淡" : stubbornMouth <= 35 ? "有啥说啥直球派，绝不憋内伤" : "只对极少数人偷偷服软",
    },
    {
      id: "replay",
      label: "凌晨脑内复盘时长",
      value: clamp(Math.round((midnightReplayMin / 160) * 100), 8, 98),
      displayValue: `${midnightReplayMin} 分钟`,
      caption: midnightReplayMin >= 90 ? "大脑自带 4K 超清重播且无法跳过片头" : midnightReplayMin <= 35 ? "沾枕头就睡，翻篇速度领先人类平均值" : "偶尔回放关键片段，天亮基本归档",
    },
  ];
}

export function synthesizeSurfaceVsMidnight(
  scores: Record<AxisKey, number>,
  behavior: BehavioralProfile,
  evidenceSnippets: string[],
): { surface: string; midnight: string; gapDiagnosis: string } {
  const eDesc = describeAxisLevel("E", scores.E);
  const cDesc = describeAxisLevel("C", scores.C);
  const dDesc = describeAxisLevel("D", scores.D);
  const fDesc = describeAxisLevel("F", scores.F);
  const aDesc = describeAxisLevel("A", scores.A);

  const surface =
    scores.E >= 58 && scores.D >= 58
      ? "白天看起来松弛好聊、反应灵敏，像个毫无距离感的社交高手，其实礼貌背后藏着极其清晰的权限分级。"
      : scores.C >= 62 && scores.A <= 45
        ? "在别人眼里冷静、靠谱、节奏极稳，遇事从不乱阵脚，是天然让人想托付重任的硬核主理人。"
        : scores.E <= 42 && scores.D >= 58
          ? "外人眼中的安静克制派，礼貌但有清晰结界，极少在公开场合过度暴露情绪或参与无聊八卦。"
          : `在日常社交中偏「${eDesc.label}」与「${cDesc.label}」，给人留下的第一印象通常清晰而有辨识度。`;

  const midnight =
    scores.F >= 62 && scores.A >= 60
      ? "到了凌晨两点，你体内的情绪放大器会自动开机——白天轻描淡写带过的细节，会在安静的夜里重新浮出水面。"
      : scores.F >= 62 && scores.A < 60
        ? "表面波澜不惊，凌晨独处时大脑却在高速运转复盘得失与控局方案，你对自己的要求比任何外人都严苛。"
        : scores.O >= 65 && scores.F <= 45
          ? "凌晨两点的你反而彻底卸掉重力——没有焦虑只有源源不断的奇思妙想，是全天精神最自由的黄金时刻。"
          : `深夜摘下社会角色后，你的真实底色偏向「${aDesc.label}」「${dDesc.label}」与「${fDesc.label}」。`;

  const clue = evidenceSnippets[0] ? `比如你在观测中展现出的「${evidenceSnippets[0]}」，正印证了这种底层运行机制。` : "";
  const gapDiagnosis = `${behavior.maskSummary}${clue}`;

  return { surface, midnight, gapDiagnosis };
}

export function encodeSharePayload(payload: SharePayload): string {
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 = btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return `MP1-${b64}`;
}

export function buildPsychometricReport(
  answers: AnswerRecord[],
  nickname: string,
  adaptiveSummary?: AdaptiveProbeSummary,
): PsychometricReport {
  const cleanName = nickname.trim().slice(0, 16) || "午夜观测者";
  const { axisStats, scores, easterEggTags, evidenceSnippets, timedOutCount } =
    computeAxisStats(answers);

  const { primary, secondary, allMatches } = matchArchetypes(scores);
  const behavior = buildBehavioralProfile(answers, axisStats, timedOutCount);
  const tensions = detectTensions(scores, axisStats, behavior.maskGap);
  const hiddenEndings = detectHiddenEndings(scores, axisStats, behavior, easterEggTags);
  const meters = computeMentalMeters(scores);
  const surfaceVsMidnight = synthesizeSurfaceVsMidnight(scores, behavior, evidenceSnippets);

  // Psychometric confidence calculation (68%..98%)
  const avgSamples = AXIS_KEYS.reduce((acc, k) => acc + axisStats[k].sampleCount, 0) / AXIS_KEYS.length;
  const avgSplit = AXIS_KEYS.reduce((acc, k) => acc + axisStats[k].internalSplit, 0) / AXIS_KEYS.length;
  const coverageBonus = clamp(avgSamples * 2.2, 0, 22);
  const consistencyScore = clamp(100 - avgSplit * 0.72, 62, 98);
  const confidence = Math.round(clamp(consistencyScore * 0.78 + coverageBonus, 68, 98));

  const confidenceNote =
    confidence >= 88
      ? "跨情境信号高度一致，动态追问成功收敛，本次人格剖面具备极高辨识度。"
      : confidence >= 78
        ? "主轴特征清晰，同时捕捉到有价值的跨情境弹性（详见下方「内在矛盾张力」）。"
        : "检测到多处强烈的双面叠加态——你本就不属于单一刻板模板，建议结合主副原型融合解读。";

  const sharePayload: SharePayload = {
    v: 1,
    n: cleanName,
    s: [scores.E, scores.O, scores.C, scores.A, scores.D, scores.F],
    p: primary.archetype.code,
    sec: secondary.archetype.code,
    h: hiddenEndings[0]?.id,
    t: tensions[0]?.id,
  };

  return {
    nickname: cleanName,
    generatedAt: Date.now(),
    scores,
    axisStats,
    primary,
    secondary,
    allMatches,
    confidence,
    confidenceNote,
    tensions,
    hiddenEndings,
    meters,
    behavior,
    evidenceSnippets,
    surfaceVsMidnight,
    adaptiveUsed: adaptiveSummary ?? {
      probeIds: [],
      targetedAxes: [],
      reasonText: "已完成全流程 6 维潜变量观测。",
    },
    shareCode: encodeSharePayload(sharePayload),
  };
}
