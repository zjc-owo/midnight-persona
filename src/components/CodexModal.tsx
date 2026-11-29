import { useState } from "react";
import { HeartHandshake, Lock, Sparkles, X } from "lucide-react";
import { ARCHETYPES, HIDDEN_ENDINGS } from "../data/archetypes";
import { ArchetypeTotem } from "./Artwork";

interface CodexModalProps {
  myArchetypeCode?: string;
  unlockedHiddenIds: string[];
  onMatchWith: (code: string) => void;
  onClose: () => void;
}

export function CodexModal({
  myArchetypeCode,
  unlockedHiddenIds,
  onMatchWith,
  onClose,
}: CodexModalProps) {
  const [tab, setTab] = useState<"core" | "hidden">("core");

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
            <div className="serif" style={{ fontSize: 19, fontWeight: 700 }}>
              午夜图鉴博物馆
            </div>
            <div style={{ fontSize: 12, color: "var(--ivory-muted)" }}>
              16 种定制几何塔罗原型 + 4 种隐藏稀有状态
            </div>
          </div>
          <button type="button" className="btn btn-ghost" onClick={onClose} aria-label="关闭图鉴">
            <X size={18} />
          </button>
        </div>

        <div
          className="tone-bar"
          style={{ position: "static", gridTemplateColumns: "1fr 1fr", marginBottom: 14 }}
        >
          <button
            type="button"
            className={`tone-btn ${tab === "core" ? "active" : ""}`}
            onClick={() => setTab("core")}
          >
            16 核心原型
          </button>
          <button
            type="button"
            className={`tone-btn ${tab === "hidden" ? "active" : ""}`}
            onClick={() => setTab("hidden")}
          >
            4 隐藏彩蛋 ({unlockedHiddenIds.length}/4)
          </button>
        </div>

        {tab === "core" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {ARCHETYPES.map((a) => {
              const isMe = a.code === myArchetypeCode;
              return (
                <div
                  key={a.code}
                  className="editorial-sub"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    borderColor: isMe ? `${a.accent}88` : undefined,
                    background: isMe ? a.accentSoft : undefined,
                  }}
                >
                  <div style={{ flexShrink: 0 }}>
                    <ArchetypeTotem code={a.code} accent={a.accent} size={58} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        marginBottom: 3,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                        <span className="serif" style={{ fontSize: 16, fontWeight: 700 }}>
                          {a.name}
                        </span>
                        <span className="mono" style={{ fontSize: 11, color: a.accent }}>
                          {a.code}
                        </span>
                        {isMe && (
                          <span className="pill" style={{ fontSize: 10, padding: "1px 7px", color: "#fff" }}>
                            你的主原型
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ fontSize: 11.5, padding: "4px 8px" }}
                        onClick={() => onMatchWith(a.code)}
                      >
                        <HeartHandshake size={13} />
                        <span>合盘</span>
                      </button>
                    </div>
                    <div style={{ fontSize: 12, color: "var(--ivory-soft)", marginBottom: 6 }}>
                      {a.tagline}
                    </div>
                    <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                      {a.keywords.map((kw) => (
                        <span key={kw} className="pill" style={{ fontSize: 10, padding: "2px 7px" }}>
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {HIDDEN_ENDINGS.map((h) => {
              const unlocked = unlockedHiddenIds.includes(h.id);
              return (
                <div
                  key={h.id}
                  className="editorial-sub"
                  style={{
                    borderColor: unlocked ? `${h.accent}75` : "rgba(245,239,230,0.08)",
                    background: unlocked ? `${h.accent}18` : "rgba(245,239,230,0.02)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginBottom: 6,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                      {unlocked ? (
                        <Sparkles size={15} color={h.accent} />
                      ) : (
                        <Lock size={14} color="#94a3b8" />
                      )}
                      <span className="serif" style={{ fontSize: 16, fontWeight: 700 }}>
                        {unlocked ? h.name : "？？？隐藏状态未解锁"}
                      </span>
                    </div>
                    <span
                      className="mono"
                      style={{ fontSize: 11.5, color: unlocked ? h.accent : "var(--ivory-muted)" }}
                    >
                      {unlocked ? h.code : "LOCKED"}
                    </span>
                  </div>
                  <div style={{ fontSize: 12.5, color: "var(--ivory-soft)", lineHeight: 1.65 }}>
                    {unlocked ? h.description : `解锁线索：${h.unlockHint}`}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
