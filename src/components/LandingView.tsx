import {
  ArrowRight,
  BookOpen,
  HeartHandshake,
  Volume2,
  VolumeX,
} from "lucide-react";
import { ARCHETYPE_MAP } from "../data/archetypes";
import type { SharePayload } from "../engine/types";
import { ObservatoryEmblem } from "./Artwork";

interface LandingViewProps {
  nickname: string;
  onNicknameChange: (value: string) => void;
  onStart: () => void;
  onOpenCodex: () => void;
  onOpenQuickMatch: () => void;
  soundOn: boolean;
  onToggleSound: () => void;
  invitedBy: SharePayload | null;
  hasSavedReport: boolean;
  onResumeReport: () => void;
  unlockedCount: number;
}

export function LandingView({
  nickname,
  onNicknameChange,
  onStart,
  onOpenCodex,
  onOpenQuickMatch,
  soundOn,
  onToggleSound,
  invitedBy,
  hasSavedReport,
  onResumeReport,
  unlockedCount,
}: LandingViewProps) {
  const inviterArch = invitedBy ? ARCHETYPE_MAP[invitedBy.p] : null;

  return (
    <div className="animate-in">
      {/* Editorial Masthead */}
      <header className="masthead">
        <div className="masthead-left">
          <span className="brass-dot" />
          <span>NO. 0214 // MIDNIGHT OBSERVATORY</span>
        </div>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={onToggleSound}
          aria-label={soundOn ? "关闭交互音效" : "开启交互音效"}
        >
          {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
          <span>{soundOn ? "音效" : "静音"}</span>
        </button>
      </header>

      {/* Dual-Soul Invite Ticket */}
      {invitedBy && inviterArch && (
        <div className="invite-ticket">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              fontSize: 12.5,
              fontWeight: 700,
              color: "#fda4af",
              marginBottom: 4,
            }}
          >
            <HeartHandshake size={15} />
            <span>收到「{invitedBy.n}」的深夜合盘邀请函</span>
          </div>
          <div style={{ fontSize: 12.5, color: "var(--ivory-soft)" }}>
            TA 的原型是 <strong style={{ color: inviterArch.accent }}>{inviterArch.name} ({inviterArch.code})</strong>，完成观测后将为你揭晓双人契合度与摩擦雷区。
          </div>
        </div>
      )}

      {/* Main Framed Editorial Invitation */}
      <section className="poster-frame">
        <ObservatoryEmblem />

        <h1 className="landing-title">午夜心测局</h1>
        <div className="landing-en">MIDNIGHT PERSONA LAB</div>
        <p className="landing-quote">凌晨两点的你，比白天的简历诚实一万倍。</p>

        {/* Minimal hairline spec bar */}
        <div className="spec-strip">
          <div className="spec-cell">
            <div className="spec-val">18 + 3</div>
            <div className="spec-label">剧情 × 动态追问</div>
          </div>
          <div className="spec-cell">
            <div className="spec-val">6 维</div>
            <div className="spec-label">连续潜变量扫描</div>
          </div>
          <div className="spec-cell">
            <div className="spec-val">16 + 4</div>
            <div className="spec-label">原型与隐藏彩蛋</div>
          </div>
        </div>

        {/* Alias input */}
        <div style={{ marginBottom: 14 }}>
          <label
            htmlFor="nickname-input"
            className="mono"
            style={{
              display: "block",
              fontSize: 11,
              letterSpacing: "0.08em",
              color: "var(--ivory-muted)",
              marginBottom: 7,
              textTransform: "uppercase",
            }}
          >
            SUBJECT ALIAS · 你的午夜代号（选填）
          </label>
          <input
            id="nickname-input"
            type="text"
            className="input-editorial"
            maxLength={16}
            placeholder="例如：凌晨不睡的猫 / 你的昵称"
            value={nickname}
            onChange={(e) => onNicknameChange(e.target.value)}
          />
        </div>

        <button type="button" className="btn btn-ivory" onClick={onStart}>
          <span>{invitedBy ? "推门应约 · 开始双人观测" : "推门进入观测站"}</span>
          <ArrowRight size={17} />
        </button>

        {hasSavedReport && (
          <button
            type="button"
            className="btn btn-outline"
            style={{ width: "100%", marginTop: 10 }}
            onClick={onResumeReport}
          >
            <span>查看上一次观测档案</span>
          </button>
        )}
      </section>

      {/* Secondary Actions */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 20 }}>
        <button type="button" className="btn btn-outline" onClick={onOpenCodex}>
          <BookOpen size={15} color="#e5c185" />
          <span>图鉴博物馆 ({unlockedCount}/4)</span>
        </button>
        <button type="button" className="btn btn-outline" onClick={onOpenQuickMatch}>
          <HeartHandshake size={15} color="#fb7185" />
          <span>双人灵魂合盘</span>
        </button>
      </div>

      {/* Subtle Colophon Note */}
      <footer
        style={{
          textAlign: "center",
          fontSize: 11.5,
          color: "var(--ivory-muted)",
          lineHeight: 1.7,
          padding: "0 8px",
        }}
      >
        基于大五人格 · HEXACO · 依恋回避维构建 · 纯前端离线测算，支持锋利 / 毒舌 / 治愈三滤镜与 24h 诊断小票
      </footer>
    </div>
  );
}
