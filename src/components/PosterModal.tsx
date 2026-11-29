import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";
import { renderPosterDataUrl } from "../engine/poster";
import type { PsychometricReport, ToneMode } from "../engine/types";

interface PosterModalProps {
  report: PsychometricReport;
  tone: ToneMode;
  onToneChange: (tone: ToneMode) => void;
  onClose: () => void;
  onToast: (msg: string) => void;
}

export function PosterModal({
  report,
  tone,
  onToneChange,
  onClose,
  onToast,
}: PosterModalProps) {
  const [dataUrl, setDataUrl] = useState<string>("");

  useEffect(() => {
    try {
      setDataUrl(renderPosterDataUrl(report, tone));
    } catch {
      onToast("海报渲染失败，请重试");
    }
  }, [report, tone, onToast]);

  const handleDownload = () => {
    if (!dataUrl) return;
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `午夜心测局-${report.primary.archetype.code}-${report.nickname}.png`;
    link.click();
    onToast("高清画报（750×1334）已保存！");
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
            <div className="serif" style={{ fontSize: 18, fontWeight: 700 }}>
              午夜档案画报
            </div>
            <div style={{ fontSize: 12, color: "var(--ivory-muted)" }}>
              750×1334 竖版高清 · 适配朋友圈 / 小红书，可切换文案滤镜
            </div>
          </div>
          <button type="button" className="btn btn-ghost" onClick={onClose} aria-label="关闭弹窗">
            <X size={18} />
          </button>
        </div>

        <div className="tone-bar" style={{ position: "static", marginBottom: 14 }}>
          {(
            [
              ["sharp", "锋利洞察"],
              ["roast", "暴躁嘴替"],
              ["heal", "深夜治愈"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`tone-btn ${tone === id ? "active" : ""}`}
              onClick={() => onToneChange(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <div
          style={{
            borderRadius: 16,
            overflow: "hidden",
            border: "1px solid rgba(229, 193, 133, 0.25)",
            marginBottom: 14,
            background: "#08080c",
          }}
        >
          {dataUrl ? (
            <img
              src={dataUrl}
              alt="午夜心测局分享海报预览"
              style={{ width: "100%", display: "block" }}
            />
          ) : (
            <div style={{ padding: 48, textAlign: "center", color: "var(--ivory-muted)" }}>
              正在绘制高清画报…
            </div>
          )}
        </div>

        <button type="button" className="btn btn-ivory" onClick={handleDownload}>
          <Download size={16} />
          <span>保存高清 PNG 画报</span>
        </button>
      </div>
    </div>
  );
}
