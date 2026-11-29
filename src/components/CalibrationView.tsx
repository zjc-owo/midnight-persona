import { Activity, ArrowRight, Sparkles } from "lucide-react";
import { AXES } from "../data/axes";
import type { AdaptiveProbeSummary } from "../engine/types";

interface CalibrationViewProps {
  summary: AdaptiveProbeSummary;
  hasSecretBranch: boolean;
  onContinue: () => void;
}

export function CalibrationView({
  summary,
  hasSecretBranch,
  onContinue,
}: CalibrationViewProps) {
  return (
    <div className="animate-in" style={{ marginTop: 22 }}>
      <section className="poster-frame" style={{ padding: "28px 24px" }}>
        <div
          className="pill mono"
          style={{
            color: "#f5e6c8",
            borderColor: "rgba(229, 193, 133, 0.45)",
            background: "rgba(229, 193, 133, 0.14)",
            marginBottom: 16,
          }}
        >
          {hasSecretBranch ? <Sparkles size={13} color="#e5c185" /> : <Activity size={13} color="#e5c185" />}
          <span>
            {hasSecretBranch ? "03:33 SECRET FREQUENCY LOCKED" : "SIGNAL CALIBRATION · 03:07"}
          </span>
        </div>

        <h2 className="serif" style={{ margin: "0 0 10px", fontSize: 25, lineHeight: 1.35, letterSpacing: "0.03em" }}>
          {hasSecretBranch
            ? "捕获稀有隐藏频段 · 触发专属定锚追问"
            : "主线观测完成 · 触发 3 道专属定锚追问"}
        </h2>

        <p style={{ margin: "0 0 18px", fontSize: 13.5, color: "var(--ivory-soft)", lineHeight: 1.7 }}>
          观测站已完成 18 幕实时潜变量扫描。为了消除灰度边界误差，系统根据你的波动波形动态锁定了 3 道专属校准题：
        </p>

        <div className="editorial-sub" style={{ marginBottom: 20 }}>
          <div className="mono" style={{ fontSize: 10.5, letterSpacing: "0.1em", color: "var(--ivory-muted)", marginBottom: 9 }}>
            TARGET AXES · 靶向校准维度
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 12 }}>
            {summary.targetedAxes.map((ax) => (
              <span
                key={ax}
                className="pill"
                style={{
                  color: AXES[ax].color,
                  borderColor: `${AXES[ax].color}55`,
                  background: `${AXES[ax].color}16`,
                }}
              >
                {AXES[ax].name} ({ax})
              </span>
            ))}
          </div>
          <div style={{ fontSize: 12.5, color: "var(--ivory-soft)", lineHeight: 1.7 }}>
            {summary.reasonText}
          </div>
        </div>

        <button type="button" className="btn btn-ivory" onClick={onContinue}>
          <span>进入最后 3 道定锚追问</span>
          <ArrowRight size={16} />
        </button>
      </section>
    </div>
  );
}
