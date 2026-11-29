import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Copy, HeartHandshake, Sparkles, X } from "lucide-react";
import { ARCHETYPES, ARCHETYPE_MAP } from "../data/archetypes";
import {
  buildPresetSharePayload,
  computeCompatibility,
  decodeShareCode,
  payloadToScoreRecord,
} from "../engine/share";
import type { SharePayload } from "../engine/types";
import { RadarChart } from "./RadarChart";

interface MatchModalProps {
  myPayload: SharePayload | null;
  myShareCode: string | null;
  initialOther?: SharePayload | null;
  initialPresetCode?: string;
  onClose: () => void;
  onToast: (msg: string) => void;
}

export function MatchModal({
  myPayload,
  myShareCode,
  initialOther,
  initialPresetCode,
  onClose,
  onToast,
}: MatchModalProps) {
  const [selfInput, setSelfInput] = useState("");
  const [otherInput, setOtherInput] = useState("");
  const [selectedSelfCode, setSelectedSelfCode] = useState(myPayload?.p || "CURA");
  const [selectedOtherCode, setSelectedOtherCode] = useState(
    initialPresetCode || initialOther?.p || "ARCH",
  );
  const [parsedOther, setParsedOther] = useState<SharePayload | null>(initialOther ?? null);
  const [parsedSelf, setParsedSelf] = useState<SharePayload | null>(myPayload);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (initialPresetCode) {
      setParsedOther(buildPresetSharePayload(initialPresetCode));
      setSelectedOtherCode(initialPresetCode);
    } else if (initialOther) {
      setParsedOther(initialOther);
      setSelectedOtherCode(initialOther.p);
    }
  }, [initialPresetCode, initialOther]);

  const effectiveSelf = useMemo<SharePayload>(() => {
    if (parsedSelf) return parsedSelf;
    return buildPresetSharePayload(selectedSelfCode) ?? buildPresetSharePayload("CURA")!;
  }, [parsedSelf, selectedSelfCode]);

  const effectiveOther = useMemo<SharePayload>(() => {
    if (parsedOther) return parsedOther;
    return buildPresetSharePayload(selectedOtherCode) ?? buildPresetSharePayload("ARCH")!;
  }, [parsedOther, selectedOtherCode]);

  const compat = useMemo(
    () => computeCompatibility(effectiveSelf, effectiveOther),
    [effectiveSelf, effectiveOther],
  );

  const archMe = ARCHETYPE_MAP[effectiveSelf.p];
  const archOther = ARCHETYPE_MAP[effectiveOther.p];

  const handleParseOther = () => {
    setErrorMsg(null);
    const decoded = decodeShareCode(otherInput);
    if (!decoded) {
      setErrorMsg("未能识别有效的灵魂密钥（格式应包含 MP1-...）或合盘链接");
      return;
    }
    setParsedOther(decoded);
    onToast(`已载入「${decoded.n}」的 6 维波形！`);
  };

  const handleParseSelf = () => {
    setErrorMsg(null);
    const decoded = decodeShareCode(selfInput);
    if (!decoded) {
      setErrorMsg("未能识别你的灵魂密钥（格式应包含 MP1-...）");
      return;
    }
    setParsedSelf(decoded);
    onToast(`已载入「${decoded.n}」的波形！`);
  };

  const handleCopyInviteUrl = async () => {
    if (!myShareCode) return;
    const url = `${window.location.origin}${window.location.pathname}#pair=${myShareCode}`;
    try {
      await navigator.clipboard.writeText(url);
      onToast("已复制专属合盘链接，发给 TA 即可测完直接合盘！");
    } catch {
      onToast("复制失败，请手动复制下方密钥");
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 14,
          }}
        >
          <div>
            <div className="serif" style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 18, fontWeight: 700 }}>
              <HeartHandshake size={18} color="#fb7185" />
              <span>双人灵魂合盘室</span>
            </div>
            <div style={{ fontSize: 12, color: "var(--ivory-muted)" }}>
              基于 6 维心理动力学 · 零后端实时计算契合度与摩擦雷区
            </div>
          </div>
          <button type="button" className="btn btn-ghost" onClick={onClose} aria-label="关闭弹窗">
            <X size={18} />
          </button>
        </div>

        {myShareCode ? (
          <div
            className="editorial-sub"
            style={{
              marginBottom: 12,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
            }}
          >
            <div style={{ fontSize: 12, color: "var(--ivory-soft)" }}>
              发一条专属邀请链接给 TA，测完自动合盘：
            </div>
            <button
              type="button"
              className="btn btn-outline"
              style={{ flexShrink: 0, padding: "7px 11px", fontSize: 12 }}
              onClick={handleCopyInviteUrl}
            >
              <Copy size={13} />
              <span>复制链接</span>
            </button>
          </div>
        ) : (
          <div className="editorial-sub" style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 12, color: "var(--ivory-muted)", marginBottom: 6 }}>
              粘贴你的灵魂密钥，或先任选左侧原型试测：
            </div>
            <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
              <input
                type="text"
                className="input-editorial mono"
                style={{ padding: "9px 11px", fontSize: 12 }}
                placeholder="粘贴你的 MP1-... 密钥（可选）"
                value={selfInput}
                onChange={(e) => setSelfInput(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-outline"
                style={{ padding: "8px 12px", fontSize: 12 }}
                onClick={handleParseSelf}
              >
                载入
              </button>
            </div>
            <select
              className="input-editorial"
              style={{ padding: "9px 11px", fontSize: 13 }}
              value={selectedSelfCode}
              onChange={(e) => {
                setParsedSelf(null);
                setSelectedSelfCode(e.target.value);
              }}
            >
              {ARCHETYPES.map((a) => (
                <option key={a.code} value={a.code}>
                  {a.symbol} {a.name} ({a.code})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="editorial-sub" style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "var(--ivory-soft)", marginBottom: 6 }}>
            粘贴 TA 的灵魂密钥 / 邀请链接，或快速切换 16 原型范本
          </div>
          <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
            <input
              type="text"
              className="input-editorial mono"
              style={{ padding: "9px 11px", fontSize: 12 }}
              placeholder="粘贴 TA 的 MP1-... 密钥或链接"
              value={otherInput}
              onChange={(e) => setOtherInput(e.target.value)}
            />
            <button
              type="button"
              className="btn btn-outline"
              style={{ padding: "8px 12px", fontSize: 12 }}
              onClick={handleParseOther}
            >
              解析
            </button>
          </div>
          <select
            className="input-editorial"
            style={{ padding: "9px 11px", fontSize: 13 }}
            value={selectedOtherCode}
            onChange={(e) => {
              setParsedOther(null);
              setSelectedOtherCode(e.target.value);
            }}
          >
            {ARCHETYPES.map((a) => (
              <option key={a.code} value={a.code}>
                {a.symbol} {a.name} ({a.code}) — {a.keywords.join(" / ")}
              </option>
            ))}
          </select>
          {errorMsg && (
            <div style={{ marginTop: 6, fontSize: 12, color: "#fda4af" }}>{errorMsg}</div>
          )}
        </div>

        {/* Compatibility Hero */}
        <div
          className="editorial-card"
          style={{
            marginBottom: 14,
            borderColor: "rgba(229, 193, 133, 0.25)",
            background:
              "radial-gradient(circle at 80% 0%, rgba(244, 63, 94, 0.14), transparent 55%), rgba(16, 15, 22, 0.94)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 10,
            }}
          >
            <div>
              <div style={{ fontSize: 12, color: "var(--ivory-muted)" }}>
                <span style={{ color: archMe?.accent ?? "#e5c185", fontWeight: 700 }}>{effectiveSelf.n}</span>
                {" × "}
                <span style={{ color: archOther?.accent ?? "#fb7185", fontWeight: 700 }}>{effectiveOther.n}</span>
              </div>
              <div className="serif" style={{ fontSize: 20, fontWeight: 700, marginTop: 2 }}>
                {compat.chemistryTitle}
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div className="mono" style={{ fontSize: 34, fontWeight: 800, lineHeight: 1, color: "#e5c185" }}>
                {compat.overallScore}
                <span style={{ fontSize: 15 }}>%</span>
              </div>
              <div style={{ fontSize: 11, color: "var(--ivory-muted)" }}>灵魂契合度</div>
            </div>
          </div>

          <div style={{ fontSize: 13, color: "var(--ivory-soft)", marginBottom: 14 }}>
            {compat.chemistrySubtitle}
          </div>

          <RadarChart
            scores={payloadToScoreRecord(effectiveSelf)}
            accent={archMe?.accent ?? "#e5c185"}
            secondaryScores={payloadToScoreRecord(effectiveOther)}
            secondaryAccent={archOther?.accent ?? "#fb7185"}
            size={236}
          />

          <div
            style={{
              display: "flex",
              justifyContent: "center",
              gap: 16,
              fontSize: 11.5,
              marginTop: 4,
              marginBottom: 14,
              color: "var(--ivory-soft)",
            }}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
              <span
                style={{
                  width: 10,
                  height: 3,
                  background: archMe?.accent ?? "#e5c185",
                  display: "inline-block",
                }}
              />
              {effectiveSelf.n}
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
              <span
                style={{
                  width: 10,
                  height: 3,
                  borderTop: `2px dashed ${archOther?.accent ?? "#fb7185"}`,
                  display: "inline-block",
                }}
              />
              {effectiveOther.n}
            </span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 9 }}>
            {[
              { label: "脑电波共振", val: compat.metrics.resonance, color: "#a78bfa" },
              { label: "边界安全感", val: compat.metrics.boundaryFit, color: "#34d399" },
              { label: "节奏互补度", val: compat.metrics.complement, color: "#38bdf8" },
              { label: "长期抗摩擦", val: compat.metrics.stability, color: "#e5c185" },
            ].map((item) => (
              <div key={item.label} className="editorial-sub" style={{ padding: "10px 12px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 5 }}>
                  <span style={{ color: "var(--ivory-muted)" }}>{item.label}</span>
                  <span className="mono" style={{ fontWeight: 700, color: item.color }}>
                    {item.val}%
                  </span>
                </div>
                <div className="axis-track" style={{ margin: 0 }}>
                  <div className="axis-fill" style={{ width: `${item.val}%`, background: item.color }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="editorial-sub" style={{ marginBottom: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, fontWeight: 700, color: "#6ee7b7", marginBottom: 4 }}>
            <Sparkles size={14} />
            <span>致命吸引力</span>
          </div>
          <div style={{ fontSize: 13, color: "var(--ivory-soft)" }}>{compat.sparkNote}</div>
        </div>

        <div
          className="editorial-sub"
          style={{ marginBottom: 10, borderColor: "rgba(244, 63, 94, 0.35)" }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, fontWeight: 700, color: "#fda4af", marginBottom: 4 }}>
            <AlertTriangle size={14} />
            <span>高危摩擦预警</span>
          </div>
          <div style={{ fontSize: 13, color: "var(--ivory-soft)" }}>{compat.conflictWarning}</div>
        </div>

        <div className="editorial-sub">
          <div style={{ fontSize: 12.5, fontWeight: 700, color: "#e5c185", marginBottom: 6 }}>
            专属相处防翻车攻略
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12.5, color: "var(--ivory-soft)" }}>
            {compat.survivalGuide.map((rule, idx) => (
              <div key={idx}>
                {idx + 1}. {rule}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
