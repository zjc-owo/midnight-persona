import { describe, expect, it } from "vitest";
import { ARCHETYPES } from "../src/data/archetypes";
import { CORE_QUESTIONS } from "../src/data/questions";
import { buildDeepAiPrompt } from "../src/engine/aiPrompt";
import {
  buildPsychometricReport,
  computeAxisStats,
  matchArchetypes,
  selectAdaptiveProbes,
} from "../src/engine/scoring";
import {
  buildPresetSharePayload,
  computeCompatibility,
  decodeShareCode,
} from "../src/engine/share";
import { AXIS_KEYS, type AnswerPayload, type AnswerRecord, type AxisKey, type Question } from "../src/engine/types";

function pickExtremeAnswer(q: Question, axis: AxisKey, direction: 1 | -1): AnswerPayload {
  if (q.type === "story_choice" || q.type === "flash_instinct") {
    const sorted = [...q.options].sort(
      (a, b) => ((b.weights[axis] ?? 0) - (a.weights[axis] ?? 0)) * direction,
    );
    const chosen = sorted[0];
    return q.type === "flash_instinct"
      ? { kind: "flash_instinct", optionId: chosen.id, timedOut: false }
      : { kind: "story_choice", optionId: chosen.id };
  }
  if (q.type === "spectrum") {
    const w = q.maxWeights[axis] ?? 0;
    const val = w === 0 ? 50 : w * direction > 0 ? 100 : 0;
    return { kind: "spectrum", value: val };
  }
  if (q.type === "multi_pick") {
    const sorted = [...q.bubbles].sort(
      (a, b) => ((b.weights[axis] ?? 0) - (a.weights[axis] ?? 0)) * direction,
    );
    return { kind: "multi_pick", bubbleIds: sorted.slice(0, q.pickCount).map((b) => b.id) };
  }
  // allocation
  let bestIdx = 0;
  let bestScore = -Infinity;
  q.buckets.forEach((b, idx) => {
    const v = (b.weightsPer100[axis] ?? 0) * direction;
    if (v > bestScore) {
      bestScore = v;
      bestIdx = idx;
    }
  });
  const vals: [number, number, number] = [0, 0, 0];
  vals[bestIdx] = 100;
  return { kind: "allocation", values: vals };
}

function makeFullSession(
  axisBias: AxisKey,
  direction: 1 | -1,
  overrides: Record<string, AnswerPayload> = {},
  responseTimeMs = 5200,
  revisionCount = 0,
): AnswerRecord[] {
  const coreAnswers: AnswerRecord[] = CORE_QUESTIONS.map((q) => ({
    questionId: q.id,
    payload: overrides[q.id] ?? pickExtremeAnswer(q, axisBias, direction),
    responseTimeMs,
    revisionCount,
    answeredAt: Date.now(),
  }));

  const { probes } = selectAdaptiveProbes(coreAnswers);
  const probeAnswers: AnswerRecord[] = probes.map((p) => ({
    questionId: p.id,
    payload: overrides[p.id] ?? pickExtremeAnswer(p, axisBias, direction),
    responseTimeMs,
    revisionCount: 0,
    answeredAt: Date.now(),
  }));

  return [...coreAnswers, ...probeAnswers];
}

describe("Midnight Persona Psychometric Engine", () => {
  it("achieves broad dynamic range on all 6 axes (<= 22 at low pole, >= 78 at high pole)", () => {
    for (const axis of AXIS_KEYS) {
      const highAnswers = makeFullSession(axis, 1);
      const lowAnswers = makeFullSession(axis, -1);
      const highStats = computeAxisStats(highAnswers);
      const lowStats = computeAxisStats(lowAnswers);

      expect(highStats.axisStats[axis].sampleCount).toBeGreaterThanOrEqual(5);
      expect(highStats.scores[axis]).toBeGreaterThanOrEqual(78);
      expect(lowStats.scores[axis]).toBeLessThanOrEqual(22);
    }
  });

  it("matches every single one of the 16 archetypes to itself as #1 with >= 95% similarity", () => {
    for (const arch of ARCHETYPES) {
      const result = matchArchetypes(arch.vector);
      expect(result.primary.archetype.code).toBe(arch.code);
      expect(result.primary.similarity).toBeGreaterThanOrEqual(95);
      expect(result.primary.blendPct + result.secondary.blendPct).toBe(100);
      expect(result.primary.blendPct).toBeGreaterThanOrEqual(54);
      expect(result.primary.blendPct).toBeLessThanOrEqual(88);
    }
  });

  it("selects exactly 3 distinct adaptive probes and unlocks 03:33 secret branch on Q11_D", () => {
    const coreAnswers: AnswerRecord[] = CORE_QUESTIONS.map((q) => ({
      questionId: q.id,
      payload:
        q.id === "Q11"
          ? { kind: "story_choice", optionId: "Q11_D" }
          : pickExtremeAnswer(q, "O", 1),
      responseTimeMs: 4500,
      revisionCount: 0,
      answeredAt: Date.now(),
    }));

    const { probes, summary } = selectAdaptiveProbes(coreAnswers);
    expect(probes).toHaveLength(3);
    expect(new Set(probes.map((p) => p.id)).size).toBe(3);
    expect(probes[0].id).toBe("P_SECRET_MIDNIGHT");
    expect(summary.probeIds).toContain("P_SECRET_MIDNIGHT");

    // Complete secret branch with P_SEC_B and verify MIDNIGHT hidden ending unlocks
    const fullAnswers: AnswerRecord[] = [
      ...coreAnswers,
      ...probes.map((p) => ({
        questionId: p.id,
        payload:
          p.id === "P_SECRET_MIDNIGHT"
            ? ({ kind: "story_choice", optionId: "P_SEC_B" } as AnswerPayload)
            : pickExtremeAnswer(p, "O", 1),
        responseTimeMs: 4500,
        revisionCount: 0,
        answeredAt: Date.now(),
      })),
    ];
    const report = buildPsychometricReport(fullAnswers, "夜游观察员", summary);
    expect(report.hiddenEndings.some((h) => h.id === "MIDNIGHT")).toBe(true);
  });

  it("detects SPEED and GLITCH behavioral hidden endings accurately", () => {
    const fastAnswers = makeFullSession("E", 1, {}, 2400, 0);
    const fastReport = buildPsychometricReport(fastAnswers, "快手");
    expect(fastReport.hiddenEndings.some((h) => h.id === "SPEED")).toBe(true);

    const hesitantAnswers = makeFullSession("F", 1, {}, 9000, 1);
    const glitchReport = buildPsychometricReport(hesitantAnswers, "纠结怪");
    expect(glitchReport.hiddenEndings.some((h) => h.id === "GLITCH")).toBe(true);
  });

  it("round-trips Chinese nickname share codes including full #pair= URLs", () => {
    const answers = makeFullSession("C", 1);
    const report = buildPsychometricReport(answers, "凌晨三点的猫");
    const fakeUrl = `https://example.com/midnight/#pair=${report.shareCode}`;
    const decoded = decodeShareCode(fakeUrl);

    expect(decoded).not.toBeNull();
    expect(decoded?.n).toBe("凌晨三点的猫");
    expect(decoded?.p).toBe(report.primary.archetype.code);
    expect(decoded?.s).toEqual([
      report.scores.E,
      report.scores.O,
      report.scores.C,
      report.scores.A,
      report.scores.D,
      report.scores.F,
    ]);
  });

  it("computes psychodynamic compatibility and flags anxious-avoidant clash", () => {
    const echo = buildPresetSharePayload("ECHO")!; // Low D, High F
    const ghost = buildPresetSharePayload("GHOST")!; // High D, Low E
    const anch = buildPresetSharePayload("ANCH")!; // Balanced high security

    const clashCompat = computeCompatibility(echo, ghost);
    const healthyCompat = computeCompatibility(echo, anch);

    expect(clashCompat.conflictWarning).toContain("追逃循环");
    expect(healthyCompat.metrics.boundaryFit).toBeGreaterThan(clashCompat.metrics.boundaryFit);
    expect(healthyCompat.overallScore).toBeGreaterThan(clashCompat.overallScore);
  });

  it("builds structured AI prompts containing real 6D scores and evidence", () => {
    const answers = makeFullSession("A", 1);
    const report = buildPsychometricReport(answers, "测试用户");
    const prompt = buildDeepAiPrompt(report, "roast");

    expect(prompt).toContain("测试用户");
    expect(prompt).toContain("毒舌犀利");
    expect(prompt).toContain(`${report.scores.A}/100`);
    expect(prompt).toContain(report.primary.archetype.name);
  });
});
