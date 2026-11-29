import { type CSSProperties, type MouseEvent, useState } from "react";
import {
  BookOpen,
  Bot,
  Check,
  Copy,
  Download,
  Flame,
  HeartHandshake,
  Moon,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Sun,
} from "lucide-react";
import { ARCHETYPE_MAP } from "../data/archetypes";
import { AXES, describeAxisLevel } from "../data/axes";
import { buildDeepAiPrompt, requestAiProfile } from "../engine/aiPrompt";
import { soundEngine } from "../engine/sound";
import {
  AXIS_KEYS,
  type PsychometricReport,
  type ToneMode,
} from "../engine/types";
import { ArchetypeTotem, ReceiptBarcode } from "./Artwork";
import { RadarChart } from "./RadarChart";

interface ResultViewProps {
  report: PsychometricReport;
  tone: ToneMode;
  onToneChange: (tone: ToneMode) => void;
  onOpenPoster: () => void;
  onOpenMatch: (presetArchetypeCode?: string) => void;
  onOpenCodex: () => void;
  onRestart: () => void;
  onToast: (msg: string) => void;
}

const TONE_TABS: Array<{ id: ToneMode; label: string; desc: string }> = [
  { id: "sharp", label: "锋利洞察", desc: "清醒解剖" },
  { id: "roast", label: "暴躁嘴替", desc: "毒舌发疯" },
  { id: "heal", label: "深夜治愈", desc: "温柔自救" },
];

export function ResultView({
  report,
  tone,
  onToneChange,
  onOpenPoster,
  onOpenMatch,
  onOpenCodex,
  onRestart,
  onToast,
}: ResultViewProps) {
  const arch = report.primary.archetype;
  const sec = report.secondary.archetype;
  const toneData = arch.tones[tone];

  // Subtle interactive foil sheen & 3D tilt for the Tarot Card
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, mx: 50, my: 28 });

  // Optional AI deep profiler panel state
  const [aiExpanded, setAiExpanded] = useState(false);
  const [aiBaseUrl, setAiBaseUrl] = useState(
    () => sessionStorage.getItem("mp_ai_url") || "https://api.openai.com/v1",
  );
  const [aiModel, setAiModel] = useState(
    () => sessionStorage.getItem("mp_ai_model") || "gpt-4o-mini",
  );
  const [aiKey, setAiKey] = useState(() => sessionStorage.getItem("mp_ai_key") || "");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiOutput, setAiOutput] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const handleCardMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 7,
      ry: (px - 0.5) * 9,
      mx: Math.round(px * 100),
      my: Math.round(py * 100),
    });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0, mx: 50, my: 28 });

  const handleCopyPrompt = async () => {
    const prompt = buildDeepAiPrompt(report, tone);
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedPrompt(true);
      onToast("已复制完整 6 维心理侧写 Prompt，可直接发给任意 AI！");
      window.setTimeout(() => setCopiedPrompt(false), 2200);
    } catch {
      onToast("复制失败，请手动选中复制");
    }
  };

  const handleRunAi = async () => {
    setAiError(null);
    setAiLoading(true);
    sessionStorage.setItem("mp_ai_url", aiBaseUrl);
    sessionStorage.setItem("mp_ai_model", aiModel);
    sessionStorage.setItem("mp_ai_key", aiKey);
    try {
      const text = await requestAiProfile(
        { baseUrl: aiBaseUrl, apiKey: aiKey, model: aiModel },
        report,
        tone,
      );
      setAiOutput(text);
      soundEngine.playPulse();
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "请求失败，请检查接口地址与密钥");
    } finally {
      setAiLoading(false);
    }
  };

  const handleCopyShareLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}#pair=${report.shareCode}`;
    try {
      await navigator.clipboard.writeText(url);
      onToast("已复制合盘邀请链接！发给 TA 测完直接看双人契合度");
    } catch {
      onToast(`灵魂密钥：${report.shareCode}`);
    }
  };

  const dateStamp = new Date(report.generatedAt).toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  return (
    <div className="animate-in">
      {/* Editorial Top Bar */}
      <header className="masthead">
        <div className="masthead-left">
          <span
            className="brass-dot"
            style={{ background: arch.accent, boxShadow: `0 0 12px ${arch.accent}` }}
          />
          <span>ARCHIVE // {report.nickname} · {arch.code}</span>
        </div>
        <button type="button" className="btn btn-ghost" onClick={onRestart}>
          <RotateCcw size={14} />
          <span>重新观测</span>
        </button>
      </header>

      {/* Responsive 2-column Editorial Spread on Desktop, 1-column on Mobile */}
      <div className="result-spread">
        {/* LEFT RAIL: Collectible Interactive Tarot Archetype Card + Desktop Actions */}
        <aside className="result-left-rail">
          <div
            className="tarot-card"
            onMouseMove={handleCardMove}
            onMouseLeave={resetTilt}
            style={
              {
                borderColor: `${arch.accent}55`,
                background: `radial-gradient(circle at 50% 18%, ${arch.accentSoft}, transparent 58%), linear-gradient(170deg, rgba(22, 21, 31, 0.96) 0%, rgba(10, 10, 14, 0.99) 100%)`,
                transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                "--mx": `${tilt.mx}%`,
                "--my": `${tilt.my}%`,
              } as CSSProperties
            }
          >
            <div className="tarot-sheen" />

            <div className="tarot-top">
              <span style={{ color: arch.accent, fontWeight: 700 }}>
                {arch.symbol} {arch.code}
              </span>
              <span>RARITY {arch.rarityPct}% · CONF {report.confidence}%</span>
            </div>

            <div className="tarot-totem-stage">
              <ArchetypeTotem code={arch.code} accent={arch.accent} size={126} />
            </div>

            <h1 className="tarot-name">{arch.name}</h1>
            <div className="tarot-en">{arch.enName}</div>
            <p className="tarot-tagline">“{arch.tagline}”</p>

            {/* Primary x Secondary silk blend strip */}
            <div
              style={{
                padding: "11px 13px",
                borderRadius: 13,
                background: "rgba(245, 239, 230, 0.04)",
                border: "1px solid rgba(245, 239, 230, 0.09)",
                marginBottom: 14,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 12,
                  marginBottom: 7,
                }}
              >
                <span>
                  主 <strong style={{ color: arch.accent }}>{arch.name} {report.primary.blendPct}%</strong>
                </span>
                <span>
                  副 <strong style={{ color: sec.accent }}>{sec.name} {report.secondary.blendPct}%</strong>
                </span>
              </div>
              <div style={{ display: "flex", height: 5, borderRadius: 999, overflow: "hidden", gap: 2 }}>
                <div style={{ width: `${report.primary.blendPct}%`, background: arch.accent }} />
                <div style={{ width: `${report.secondary.blendPct}%`, background: sec.accent }} />
              </div>
            </div>

            {/* Keywords */}
            <div style={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: 6 }}>
              {arch.keywords.map((kw) => (
                <span key={kw} className="pill" style={{ fontSize: 11 }}>
                  # {kw}
                </span>
              ))}
            </div>
          </div>

          {/* Desktop Action Stack (hidden on mobile where sticky dock takes over) */}
          <div className="desktop-actions">
            <button type="button" className="btn btn-ivory" onClick={onOpenPoster}>
              <Download size={16} />
              <span>生成 750×1334 分享海报</span>
            </button>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <button type="button" className="btn btn-outline" onClick={() => onOpenMatch()}>
                <HeartHandshake size={15} color="#fb7185" />
                <span>双人合盘</span>
              </button>
              <button type="button" className="btn btn-outline" onClick={onOpenCodex}>
                <BookOpen size={15} color="#e5c185" />
                <span>图鉴 (16+4)</span>
              </button>
            </div>
            <button type="button" className="btn btn-outline" style={{ fontSize: 12.5 }} onClick={handleCopyShareLink}>
              <Copy size={14} />
              <span>复制专属合盘邀请链接</span>
            </button>
          </div>
        </aside>

        {/* RIGHT EDITORIAL MAGAZINE COLUMN */}
        <div className="result-main-col">
          {/* Live 3-Mode Tone Switcher */}
          <div className="tone-bar" role="tablist" aria-label="报告文风滤镜切换">
            {TONE_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tone === t.id}
                className={`tone-btn ${tone === t.id ? "active" : ""}`}
                onClick={() => {
                  soundEngine.playTap();
                  onToneChange(t.id);
                }}
              >
                <div>{t.label}</div>
                <div style={{ fontSize: 10, fontWeight: 500, opacity: 0.65 }}>{t.desc}</div>
              </button>
            ))}
          </div>

          {/* Hidden Easter-Egg Ribbons */}
          {report.hiddenEndings.map((h) => (
            <section
              key={h.id}
              className="hidden-ribbon"
              style={{ borderColor: `${h.accent}66` }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 6,
                }}
              >
                <span
                  className="pill mono"
                  style={{
                    color: "#f5efe6",
                    borderColor: `${h.accent}70`,
                    background: `${h.accent}26`,
                    fontSize: 10.5,
                  }}
                >
                  <Sparkles size={11} />
                  <span>{h.badgeText}</span>
                </span>
                <span className="mono" style={{ fontSize: 12, fontWeight: 800, color: h.accent }}>
                  {h.code}
                </span>
              </div>
              <div className="serif" style={{ fontSize: 18, fontWeight: 700, marginBottom: 5 }}>
                解锁隐藏彩蛋：{h.name}
              </div>
              <div style={{ fontSize: 13, color: "var(--ivory-soft)", lineHeight: 1.7 }}>
                {tone === "roast" ? h.roastLine : h.description}
              </div>
            </section>
          ))}

          {/* 01 · Chief Verdict & Dissection */}
          <section className="editorial-card">
            <div className="sec-head">
              <span className="sec-title">首席观测判词</span>
              <span className="sec-code">
                01 // {tone === "roast" ? "ROAST" : tone === "heal" ? "HEAL" : "SHARP"}
              </span>
            </div>

            <blockquote
              className="serif"
              style={{
                margin: "0 0 16px",
                padding: "14px 16px",
                borderRadius: 14,
                borderLeft: `3px solid ${arch.accent}`,
                background: "rgba(245, 239, 230, 0.04)",
                fontSize: 17.5,
                fontWeight: 700,
                color: "var(--ivory)",
                lineHeight: 1.55,
                letterSpacing: "0.02em",
              }}
            >
              {toneData.verdict}
            </blockquote>

            <p style={{ margin: "0 0 16px", fontSize: 14, color: "var(--ivory-soft)", lineHeight: 1.85 }}>
              {toneData.portrait}
            </p>

            <div style={{ display: "grid", gap: 10 }}>
              <div className="editorial-sub">
                <div style={{ fontSize: 12, fontWeight: 700, color: "#fda4af", marginBottom: 4 }}>
                  ▸ 隐形盲区
                </div>
                <div style={{ fontSize: 13.5, color: "var(--ivory-soft)", lineHeight: 1.7 }}>
                  {toneData.blindspot}
                </div>
              </div>
              <div className="editorial-sub">
                <div style={{ fontSize: 12, fontWeight: 700, color: "#6ee7b7", marginBottom: 4 }}>
                  ▸ 午夜处方
                </div>
                <div style={{ fontSize: 13.5, color: "var(--ivory-soft)", lineHeight: 1.7 }}>
                  {toneData.advice}
                </div>
              </div>
            </div>
          </section>

          {/* 02 · 24H MIDNIGHT CONVENIENCE STORE THERMAL RECEIPT (Visual Showstopper!) */}
          <section className="thermal-receipt" aria-label="午夜 24 小时便利店精神状态小票">
            <div style={{ textAlign: "center", marginBottom: 10 }}>
              <div
                className="mono"
                style={{ fontSize: 11, fontWeight: 800, letterSpacing: "0.16em" }}
              >
                MIDNIGHT MART 24H · 心测局便民终端
              </div>
              <div className="serif" style={{ fontSize: 18, fontWeight: 700, marginTop: 2 }}>
                午夜精神状态诊断小票
              </div>
              <div
                className="mono"
                style={{ fontSize: 10.5, color: "var(--paper-muted)", marginTop: 3 }}
              >
                {dateStamp} · 02:14 AM · SUBJECT: {report.nickname}
              </div>
            </div>

            <hr className="receipt-dash" />

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {report.meters.map((m) => (
                <div key={m.id}>
                  <div className="receipt-row">
                    <span style={{ fontSize: 13, fontWeight: 700 }}>{m.label}</span>
                    <span className="receipt-dots" />
                    <span className="mono" style={{ fontSize: 14, fontWeight: 800 }}>
                      {m.displayValue}
                    </span>
                  </div>
                  <div style={{ fontSize: 11.5, color: "var(--paper-muted)", lineHeight: 1.45 }}>
                    ↳ {m.caption}
                  </div>
                </div>
              ))}
            </div>

            <hr className="receipt-dash" />

            <div style={{ fontSize: 11.5, lineHeight: 1.65 }}>
              <div className="receipt-row">
                <span>作答节奏特征</span>
                <span className="receipt-dots" />
                <span className="mono" style={{ fontWeight: 700 }}>
                  {report.behavior.decisivenessLabel} ({report.behavior.avgResponseSec}s/题)
                </span>
              </div>
              <div className="receipt-row">
                <span>台前/幕后人格温差</span>
                <span className="receipt-dots" />
                <span className="mono" style={{ fontWeight: 700 }}>
                  {report.behavior.maskGap}%
                </span>
              </div>
              <div className="receipt-row">
                <span>测算信效度收敛</span>
                <span className="receipt-dots" />
                <span className="mono" style={{ fontWeight: 700 }}>
                  {report.confidence}%
                </span>
              </div>
            </div>

            <hr className="receipt-dash" />

            <div style={{ textAlign: "center" }}>
              <ReceiptBarcode seedText={report.shareCode} />
              <div
                className="mono"
                style={{ fontSize: 10, color: "var(--paper-muted)", marginTop: 6, letterSpacing: "0.06em" }}
              >
                * 本诊断小票仅在凌晨两点具备情绪法律效力 *
              </div>
            </div>
          </section>

          {/* 03 · Surface Mask vs Midnight Undercurrent */}
          <section className="editorial-card">
            <div className="sec-head">
              <span className="sec-title">白天面具 × 凌晨底色</span>
              <span className="sec-code">02 // GAP {report.behavior.maskGap}%</span>
            </div>

            <div style={{ display: "grid", gap: 10, marginBottom: 14 }}>
              <div className="editorial-sub">
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: 12,
                    fontWeight: 700,
                    color: "#e5c185",
                    marginBottom: 4,
                  }}
                >
                  <Sun size={14} />
                  <span>白天社会切片</span>
                </div>
                <div style={{ fontSize: 13.5, color: "var(--ivory-soft)", lineHeight: 1.7 }}>
                  {report.surfaceVsMidnight.surface}
                </div>
              </div>

              <div className="editorial-sub">
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: 12,
                    fontWeight: 700,
                    color: "#c4b5fd",
                    marginBottom: 4,
                  }}
                >
                  <Moon size={14} />
                  <span>凌晨两点原生底色</span>
                </div>
                <div style={{ fontSize: 13.5, color: "var(--ivory-soft)", lineHeight: 1.7 }}>
                  {report.surfaceVsMidnight.midnight}
                </div>
              </div>
            </div>

            <p style={{ margin: "0 0 12px", fontSize: 12.5, color: "var(--ivory-muted)", lineHeight: 1.7 }}>
              {report.surfaceVsMidnight.gapDiagnosis}
            </p>

            {report.evidenceSnippets.length > 0 && (
              <div>
                <div className="mono" style={{ fontSize: 10.5, letterSpacing: "0.08em", color: "var(--brass)", marginBottom: 8 }}>
                  OBSERVED EVIDENCE · 实测作答证据链
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {report.evidenceSnippets.map((ev, i) => (
                    <div
                      key={i}
                      style={{
                        fontSize: 12.5,
                        color: "var(--ivory-soft)",
                        padding: "8px 11px",
                        borderRadius: 10,
                        background: "rgba(245, 239, 230, 0.03)",
                        borderLeft: "2px solid rgba(229, 193, 133, 0.55)",
                      }}
                    >
                      {ev}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* 04 · Paradox / Tension Scanner */}
          <section className="editorial-card">
            <div className="sec-head">
              <span className="sec-title">
                <Flame size={16} color="#e5c185" />
                <span>内在矛盾张力扫描</span>
              </span>
              <span className="sec-code">03 // PARADOX</span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 11 }}>
              {report.tensions.map((t) => (
                <div key={t.id} className="editorial-sub">
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "baseline",
                      gap: 8,
                      marginBottom: 4,
                    }}
                  >
                    <div className="serif" style={{ fontSize: 16, fontWeight: 700, color: "var(--ivory)" }}>
                      {t.title}
                    </div>
                    <span className="mono" style={{ fontSize: 12, fontWeight: 700, color: "var(--brass)" }}>
                      张力 {t.intensity}%
                    </span>
                  </div>
                  <div style={{ fontSize: 11.5, color: "var(--ivory-muted)", marginBottom: 8 }}>
                    {t.subtitle}
                  </div>
                  <div style={{ fontSize: 13.5, color: "var(--ivory-soft)", lineHeight: 1.72 }}>
                    {tone === "roast" ? t.roastText : tone === "heal" ? t.healText : t.sharpText}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 05 · 6D Radar + Continuous Axis Breakdown */}
          <section className="editorial-card">
            <div className="sec-head">
              <span className="sec-title">6 维潜变量星图</span>
              <span className="sec-code">04 // 6-AXIS SPECTRUM</span>
            </div>

            <div style={{ marginBottom: 18 }}>
              <RadarChart scores={report.scores} accent={arch.accent} />
            </div>

            <div>
              {AXIS_KEYS.map((key) => {
                const meta = AXES[key];
                const stat = report.axisStats[key];
                const level = describeAxisLevel(key, stat.score);
                return (
                  <div key={key} className="axis-row">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                        <span style={{ fontSize: 13.5, fontWeight: 700 }}>{meta.name}</span>
                        <span className="pill" style={{ fontSize: 10.5, padding: "2px 8px" }}>
                          {level.label}
                        </span>
                        {stat.internalSplit >= 24 && (
                          <span
                            className="pill"
                            style={{
                              fontSize: 10,
                              padding: "2px 7px",
                              color: "#e5c185",
                              borderColor: "rgba(229,193,133,0.4)",
                            }}
                          >
                            双面弹性
                          </span>
                        )}
                      </div>
                      <span className="mono" style={{ fontSize: 14, fontWeight: 800, color: meta.color }}>
                        {stat.score}
                      </span>
                    </div>

                    <div className="axis-track">
                      <div
                        className="axis-fill"
                        style={{ width: `${stat.score}%`, background: meta.color }}
                      />
                    </div>

                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: 11,
                        color: "var(--ivory-muted)",
                        marginBottom: 4,
                      }}
                    >
                      <span>{meta.lowPole}</span>
                      <span>{meta.highPole}</span>
                    </div>
                    <div style={{ fontSize: 12, color: "var(--ivory-soft)", lineHeight: 1.6 }}>
                      {level.summary}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 06 · Field Manual + Quick Chemistry Links */}
          <section className="editorial-card">
            <div className="sec-head">
              <span className="sec-title">现实使用说明书</span>
              <span className="sec-code">05 // FIELD MANUAL</span>
            </div>

            <div style={{ display: "grid", gap: 10, marginBottom: 16 }}>
              <div className="editorial-sub">
                <div style={{ fontSize: 12, fontWeight: 700, color: "#fda4af", marginBottom: 3 }}>
                  亲密关系与依恋
                </div>
                <div style={{ fontSize: 13, color: "var(--ivory-soft)" }}>{arch.loveStyle}</div>
              </div>
              <div className="editorial-sub">
                <div style={{ fontSize: 12, fontWeight: 700, color: "#93c5fd", marginBottom: 3 }}>
                  职场 / 创作主场
                </div>
                <div style={{ fontSize: 13, color: "var(--ivory-soft)" }}>{arch.workStyle}</div>
              </div>
              <div className="editorial-sub">
                <div style={{ fontSize: 12, fontWeight: 700, color: "#e5c185", marginBottom: 3 }}>
                  社交潜规则
                </div>
                <div style={{ fontSize: 13, color: "var(--ivory-soft)" }}>“{arch.socialRule}”</div>
              </div>
            </div>

            <div style={{ fontSize: 12, color: "var(--ivory-muted)", marginBottom: 9 }}>
              点击下方原型，即刻测试你与 TA 的双人化学反应：
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
              {arch.bestMatches.map((code) => {
                const target = ARCHETYPE_MAP[code];
                if (!target) return null;
                return (
                  <button
                    key={code}
                    type="button"
                    className="btn btn-outline"
                    style={{ flexDirection: "column", padding: "11px 8px", gap: 3 }}
                    onClick={() => onOpenMatch(code)}
                  >
                    <span style={{ fontSize: 10.5, color: "#6ee7b7" }}>✦ 灵魂共振</span>
                    <span className="serif" style={{ fontSize: 14, fontWeight: 700 }}>{target.name}</span>
                    <span className="mono" style={{ fontSize: 10.5, color: target.accent }}>
                      {target.code}
                    </span>
                  </button>
                );
              })}
              {ARCHETYPE_MAP[arch.clashMatch] && (
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ flexDirection: "column", padding: "11px 8px", gap: 3 }}
                  onClick={() => onOpenMatch(arch.clashMatch)}
                >
                  <span style={{ fontSize: 10.5, color: "#fda4af" }}>⚡ 欢喜冤家</span>
                  <span className="serif" style={{ fontSize: 14, fontWeight: 700 }}>
                    {ARCHETYPE_MAP[arch.clashMatch].name}
                  </span>
                  <span className="mono" style={{ fontSize: 10.5, color: "#fb7185" }}>
                    {arch.clashMatch}
                  </span>
                </button>
              )}
            </div>
          </section>

          {/* 07 · Optional AI Private Profiler */}
          <section className="editorial-card">
            <div className="sec-head">
              <span className="sec-title">
                <Bot size={16} color="#e5c185" />
                <span>AI 深度心理侧写（可选）</span>
              </span>
              <span className="sec-code">06 // BYO API</span>
            </div>

            <p style={{ margin: "0 0 13px", fontSize: 12.5, color: "var(--ivory-muted)", lineHeight: 1.65 }}>
              一键复制含完整 6 维实测分数、矛盾张力与真实作答证据的超级 Prompt 发给任意 AI；或直连 OpenAI 兼容接口（密钥仅存当前会话）。
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <button type="button" className="btn btn-outline" onClick={handleCopyPrompt}>
                {copiedPrompt ? <Check size={15} color="#34d399" /> : <Copy size={15} />}
                <span>{copiedPrompt ? "已复制 Prompt" : "复制结构化 Prompt"}</span>
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setAiExpanded((v) => !v)}
              >
                <Sparkles size={15} color="#e5c185" />
                <span>{aiExpanded ? "收起直连配置" : "直连大模型生成"}</span>
              </button>
            </div>

            {aiExpanded && (
              <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 10 }}>
                <div>
                  <label style={{ fontSize: 11.5, color: "var(--ivory-muted)", display: "block", marginBottom: 4 }}>
                    OpenAI 兼容接口 Base URL
                  </label>
                  <input
                    type="text"
                    className="input-editorial mono"
                    value={aiBaseUrl}
                    onChange={(e) => setAiBaseUrl(e.target.value)}
                    placeholder="https://api.openai.com/v1"
                  />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <div>
                    <label style={{ fontSize: 11.5, color: "var(--ivory-muted)", display: "block", marginBottom: 4 }}>
                      模型名称
                    </label>
                    <input
                      type="text"
                      className="input-editorial mono"
                      value={aiModel}
                      onChange={(e) => setAiModel(e.target.value)}
                      placeholder="gpt-4o-mini"
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: 11.5, color: "var(--ivory-muted)", display: "block", marginBottom: 4 }}>
                      API Key（仅存当前会话）
                    </label>
                    <input
                      type="password"
                      className="input-editorial mono"
                      value={aiKey}
                      onChange={(e) => setAiKey(e.target.value)}
                      placeholder="sk-..."
                    />
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-ivory"
                  disabled={aiLoading}
                  onClick={handleRunAi}
                >
                  <Bot size={16} />
                  <span>{aiLoading ? "AI 侧写师正在解析波形…" : "生成专属 AI 深度报告"}</span>
                </button>

                {aiError && (
                  <div
                    style={{
                      padding: "10px 12px",
                      borderRadius: 12,
                      background: "rgba(244, 63, 94, 0.14)",
                      border: "1px solid rgba(244, 63, 94, 0.4)",
                      color: "#fda4af",
                      fontSize: 12.5,
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <ShieldAlert size={15} />
                    <span>{aiError}</span>
                  </div>
                )}

                {aiOutput && (
                  <div
                    className="editorial-sub"
                    style={{
                      whiteSpace: "pre-wrap",
                      fontSize: 13.5,
                      color: "var(--ivory)",
                      lineHeight: 1.8,
                    }}
                  >
                    {aiOutput}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Mobile Sticky Action Dock */}
          <div className="mobile-dock">
            <button
              type="button"
              className="btn btn-ivory"
              style={{ padding: "12px 14px", fontSize: 13.5 }}
              onClick={onOpenPoster}
            >
              <Download size={15} />
              <span>保存海报</span>
            </button>
            <button
              type="button"
              className="btn btn-outline"
              style={{ padding: "12px 10px", fontSize: 13 }}
              onClick={() => onOpenMatch()}
            >
              <HeartHandshake size={15} color="#fb7185" />
              <span>双人合盘</span>
            </button>
            <button
              type="button"
              className="btn btn-outline"
              style={{ padding: "12px 12px" }}
              onClick={onOpenCodex}
              aria-label="打开图鉴"
            >
              <BookOpen size={15} color="#e5c185" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
