import { AXES } from "../data/axes";
import { AXIS_KEYS, type PsychometricReport, type ToneMode } from "./types";

export interface AiEndpointConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
}

export function buildDeepAiPrompt(report: PsychometricReport, tone: ToneMode): string {
  const toneDesc =
    tone === "roast"
      ? "毒舌犀利、带互联网梗与黑色幽默，但每句吐槽都必须戳中真实心理机制，绝不油腻低俗"
      : tone === "heal"
        ? "深夜电台般温柔深邃，像极懂人性的资深心理咨询师，给予共情与可执行自救建议"
        : "克制高级、一针见血、拒绝巴纳姆效应空话，像顶级心理侧写师剖析真实个体";

  const scoreLines = AXIS_KEYS.map((k) => {
    const stat = report.axisStats[k];
    return `- ${AXES[k].name} (${k}): ${stat.score}/100 [低极=${AXES[k].lowPole} / 高极=${AXES[k].highPole}；跨场景波动=${stat.internalSplit}${
      stat.publicAvg !== null && stat.privateAvg !== null
        ? `；公开场=${stat.publicAvg} vs 独处场=${stat.privateAvg}`
        : ""
    }]`;
  }).join("\n");

  const tensionLines = report.tensions
    .map((t) => `- ${t.title}（${t.subtitle}，强度 ${t.intensity}）`)
    .join("\n");

  const evidenceLines = report.evidenceSnippets.map((e) => `- ${e}`).join("\n");
  const hiddenLines =
    report.hiddenEndings.length > 0
      ? report.hiddenEndings.map((h) => `- ${h.name} (${h.code}): ${h.description}`).join("\n")
      : "- 无特殊隐藏态";

  return `请你作为「午夜心测局 · 首席深度心理侧写师」，基于以下高精 6 维实测数据与作答行为证据，为用户「${report.nickname}」撰写一份千人千面、拒绝套话的深度心理侧写。

【要求文风】
${toneDesc}

【量化画像数据】
- 主原型：${report.primary.archetype.name} (${report.primary.archetype.code}，占比 ${report.primary.blendPct}%，契合度 ${report.primary.similarity}%)
- 副原型：${report.secondary.archetype.name} (${report.secondary.archetype.code}，占比 ${report.secondary.blendPct}%)
- 测算置信度：${report.confidence}%
- 6 维连续潜变量得分：
${scoreLines}

【检测到的内在矛盾张力】
${tensionLines}

【答题行为微信号】
- 作答风格：${report.behavior.decisivenessLabel}（均时 ${report.behavior.avgResponseSec}s，修改 ${report.behavior.totalRevisions} 次，闪选超时 ${report.behavior.timedOutCount} 次）
- 台前/幕后温差：${report.behavior.maskGap}%（${report.behavior.maskSummary}）

【真实作答关键证据】
${evidenceLines}

【隐藏状态】
${hiddenLines}

【请按以下 4 个部分输出，总字数控制在 600~850 字，精准扎心、避免泛泛而谈】
1. **一眼看穿你的底层代码**（结合主副原型融合与台前幕后温差，直接切开最核心的特质）
2. **你最隐秘的内耗或自我防卫循环**（紧扣上述矛盾张力与答题证据链）
3. **亲密关系 / 友情里最容易踩的坑与真正适合你的人**
4. **给凌晨两点的你三条反套路行动处方**（具体到明天就能做的小动作）`;
}

export async function requestAiProfile(
  config: AiEndpointConfig,
  report: PsychometricReport,
  tone: ToneMode,
): Promise<string> {
  const baseUrl = config.baseUrl.trim().replace(/\/+$/, "");
  if (!baseUrl) {
    throw new Error("请先填写 OpenAI 兼容接口地址（如 https://api.openai.com/v1）。");
  }
  const url = baseUrl.endsWith("/chat/completions") ? baseUrl : `${baseUrl}/chat/completions`;
  const prompt = buildDeepAiPrompt(report, tone);

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (config.apiKey.trim()) {
    headers.Authorization = `Bearer ${config.apiKey.trim()}`;
  }

  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: config.model.trim() || "gpt-4o-mini",
      temperature: 0.85,
      messages: [
        {
          role: "system",
          content: "你是午夜心测局的首席心理侧写师，擅长结合心理测量数据与细腻人性洞察写出极准、有文学张力的报告。",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`接口返回 ${res.status}：${errText.slice(0, 160) || res.statusText}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new Error("接口成功响应，但未返回有效文本内容。");
  }
  return content;
}
