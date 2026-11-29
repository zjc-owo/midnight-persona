import { AXES } from "../data/axes";
import { AXIS_KEYS, type PsychometricReport, type ToneMode } from "./types";

const FONT_SERIF =
  '"Songti SC", "STSong", "Noto Serif SC", "Source Han Serif SC", Georgia, serif';
const FONT_SANS =
  '"PingFang SC", "Noto Sans SC", "Hiragino Sans GB", "Microsoft YaHei", -apple-system, BlinkMacSystemFont, sans-serif';
const FONT_MONO =
  '"JetBrains Mono", "SF Mono", Menlo, Monaco, Consolas, monospace';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const lines: string[] = [];
  let current = "";
  for (const ch of text) {
    const test = current + ch;
    if (ctx.measureText(test).width > maxWidth && current.length > 0) {
      lines.push(current);
      current = ch;
      if (lines.length >= maxLines) break;
    } else {
      current = test;
    }
  }
  if (lines.length < maxLines && current) {
    lines.push(current);
  } else if (lines.length === maxLines && current) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] = last.slice(0, Math.max(0, last.length - 1)) + "…";
  }
  return lines;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return `rgba(229, 193, 133, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function drawCelestialCrest(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  accent: string,
  symbol: string,
): void {
  // Subtle ambient glow
  const glow = ctx.createRadialGradient(cx, cy, 8, cx, cy, 90);
  glow.addColorStop(0, hexToRgba(accent, 0.34));
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, 90, 0, Math.PI * 2);
  ctx.fill();

  // Outer dashed brass ring
  ctx.save();
  ctx.strokeStyle = "rgba(229, 193, 133, 0.45)";
  ctx.lineWidth = 1.4;
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.arc(cx, cy, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Inner solid ring
  ctx.strokeStyle = hexToRgba(accent, 0.72);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, 46, 0, Math.PI * 2);
  ctx.stroke();

  // Tilted orbital ellipse
  ctx.translate(cx, cy);
  ctx.rotate(-0.42);
  ctx.strokeStyle = "rgba(245, 239, 230, 0.28)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 74, 24, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Core symbol
  ctx.fillStyle = "#f5efe6";
  ctx.font = `400 44px ${FONT_SERIF}`;
  ctx.textAlign = "center";
  ctx.fillText(symbol, cx, cy + 16);
  ctx.textAlign = "left";
}

export function renderPosterDataUrl(report: PsychometricReport, tone: ToneMode): string {
  const W = 750;
  const H = 1334;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context unavailable");
  }

  const arch = report.primary.archetype;
  const sec = report.secondary.archetype;
  const accent = arch.accent;
  const toneData = arch.tones[tone];
  const toneLabel =
    tone === "roast" ? "暴躁嘴替" : tone === "heal" ? "深夜治愈" : "锋利洞察";

  // 1. Matte Velvet Ink Obsidian background
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#0b0a10");
  bg.addColorStop(0.55, "#08080c");
  bg.addColorStop(1, "#0d0c13");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 2. Warm champagne & archetype top atmosphere
  const topHalo = ctx.createRadialGradient(W * 0.5, 190, 20, W * 0.5, 190, 420);
  topHalo.addColorStop(0, hexToRgba(accent, 0.22));
  topHalo.addColorStop(0.55, "rgba(229, 193, 133, 0.08)");
  topHalo.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = topHalo;
  ctx.fillRect(0, 0, W, 650);

  // 3. Fine deterministic celestial dust
  let seed = report.scores.E * 131 + report.scores.O * 17 + report.scores.F * 53 + 11;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < 55; i += 1) {
    const sx = nextRand() * W;
    const sy = nextRand() * H;
    const sr = nextRand() * 1.4 + 0.4;
    const sa = nextRand() * 0.45 + 0.1;
    ctx.fillStyle = `rgba(245, 239, 230, ${sa.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Double Brass Editorial Gallery Frame
  ctx.strokeStyle = "rgba(229, 193, 133, 0.34)";
  ctx.lineWidth = 1.6;
  drawRoundedRect(ctx, 26, 26, W - 52, H - 52, 28);
  ctx.stroke();

  ctx.strokeStyle = "rgba(245, 239, 230, 0.08)";
  ctx.lineWidth = 1;
  drawRoundedRect(ctx, 38, 38, W - 76, H - 76, 20);
  ctx.stroke();

  // 5. Masthead
  ctx.fillStyle = "rgba(229, 193, 133, 0.88)";
  ctx.font = `600 16px ${FONT_MONO}`;
  ctx.fillText("NO. 0214 // MIDNIGHT PERSONA LAB", 60, 80);

  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(245, 239, 230, 0.72)";
  ctx.font = `600 16px ${FONT_MONO}`;
  ctx.fillText(`RARITY ${arch.rarityPct}% · CONF ${report.confidence}%`, W - 60, 80);
  ctx.textAlign = "left";

  ctx.strokeStyle = "rgba(245, 239, 230, 0.1)";
  ctx.beginPath();
  ctx.moveTo(60, 98);
  ctx.lineTo(W - 60, 98);
  ctx.stroke();

  // 6. Subject + Tone badge
  ctx.fillStyle = "rgba(245, 239, 230, 0.82)";
  ctx.font = `500 20px ${FONT_SANS}`;
  ctx.fillText(`观测档案：${report.nickname}`, 60, 138);

  ctx.font = `600 16px ${FONT_SANS}`;
  const pillText = `${toneLabel}滤镜`;
  const pillW = ctx.measureText(pillText).width + 28;
  drawRoundedRect(ctx, W - 60 - pillW, 114, pillW, 32, 16);
  ctx.fillStyle = "rgba(229, 193, 133, 0.14)";
  ctx.fill();
  ctx.strokeStyle = "rgba(229, 193, 133, 0.45)";
  ctx.stroke();
  ctx.fillStyle = "#f5efe6";
  ctx.textAlign = "center";
  ctx.fillText(pillText, W - 60 - pillW / 2, 136);
  ctx.textAlign = "left";

  // 7. Hero Archetype + Celestial Crest
  drawCelestialCrest(ctx, W - 152, 236, accent, arch.symbol);

  ctx.fillStyle = accent;
  ctx.font = `700 24px ${FONT_MONO}`;
  ctx.fillText(`${arch.symbol}  ${arch.code}`, 60, 198);

  ctx.fillStyle = "#f5efe6";
  ctx.font = `700 62px ${FONT_SERIF}`;
  ctx.fillText(arch.name, 60, 272);

  ctx.fillStyle = "rgba(229, 193, 133, 0.8)";
  ctx.font = `500 18px ${FONT_MONO}`;
  ctx.fillText(arch.enName.toUpperCase(), 60, 308);

  // Blend pill
  const blendText = `${report.primary.blendPct}% ${arch.name}  ×  ${report.secondary.blendPct}% ${sec.name}`;
  ctx.font = `600 19px ${FONT_SANS}`;
  const blendW = Math.min(W - 120, ctx.measureText(blendText).width + 32);
  drawRoundedRect(ctx, 60, 328, blendW, 38, 11);
  ctx.fillStyle = "rgba(245, 239, 230, 0.05)";
  ctx.fill();
  ctx.strokeStyle = "rgba(245, 239, 230, 0.14)";
  ctx.stroke();
  ctx.fillStyle = "#f5efe6";
  ctx.fillText(blendText, 76, 353);

  let nextY = 386;
  if (report.hiddenEndings.length > 0) {
    const h = report.hiddenEndings[0];
    const hText = `★ 解锁隐藏彩蛋：${h.name} (${h.code})`;
    ctx.font = `600 18px ${FONT_SANS}`;
    const hw = Math.min(W - 120, ctx.measureText(hText).width + 30);
    drawRoundedRect(ctx, 60, nextY, hw, 34, 17);
    ctx.fillStyle = hexToRgba(h.accent, 0.2);
    ctx.fill();
    ctx.strokeStyle = hexToRgba(h.accent, 0.65);
    ctx.stroke();
    ctx.fillStyle = "#f5efe6";
    ctx.fillText(hText, 75, nextY + 23);
    nextY += 50;
  } else {
    nextY += 10;
  }

  // 8. Editorial Serif Verdict Quote Card
  const quoteH = 140;
  drawRoundedRect(ctx, 60, nextY, W - 120, quoteH, 18);
  ctx.fillStyle = "rgba(20, 19, 27, 0.86)";
  ctx.fill();
  ctx.strokeStyle = "rgba(229, 193, 133, 0.25)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  drawRoundedRect(ctx, 60, nextY + 22, 5, quoteH - 44, 3);
  ctx.fillStyle = accent;
  ctx.fill();

  ctx.fillStyle = "#f5efe6";
  ctx.font = `700 25px ${FONT_SERIF}`;
  const verdictLines = wrapText(ctx, `“${toneData.verdict}”`, W - 178, 2);
  verdictLines.forEach((line, idx) => {
    ctx.fillText(line, 86, nextY + 50 + idx * 36);
  });

  ctx.fillStyle = "rgba(245, 239, 230, 0.68)";
  ctx.font = `400 18px ${FONT_SERIF}`;
  const tagLines = wrapText(ctx, arch.tagline, W - 178, 1);
  ctx.fillText(tagLines[0] ?? "", 86, nextY + 120);

  nextY += quoteH + 20;

  // 9. 6-Axis Radar + Score Spectrum Panel
  const panelH = 294;
  drawRoundedRect(ctx, 60, nextY, W - 120, panelH, 20);
  ctx.fillStyle = "rgba(18, 18, 25, 0.72)";
  ctx.fill();
  ctx.strokeStyle = "rgba(245, 239, 230, 0.1)";
  ctx.lineWidth = 1;
  ctx.stroke();

  const cx = 232;
  const cy = nextY + 150;
  const maxR = 98;

  [0.33, 0.66, 1].forEach((ratio) => {
    ctx.beginPath();
    AXIS_KEYS.forEach((_, idx) => {
      const a = (Math.PI * 2 * idx) / 6 - Math.PI / 2;
      const x = cx + Math.cos(a) * maxR * ratio;
      const y = cy + Math.sin(a) * maxR * ratio;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.strokeStyle = "rgba(245, 239, 230, 0.12)";
    ctx.stroke();
  });

  AXIS_KEYS.forEach((key, idx) => {
    const a = (Math.PI * 2 * idx) / 6 - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * maxR, cy + Math.sin(a) * maxR);
    ctx.strokeStyle = "rgba(245, 239, 230, 0.09)";
    ctx.stroke();

    const lx = cx + Math.cos(a) * (maxR + 25);
    const ly = cy + Math.sin(a) * (maxR + 23);
    ctx.fillStyle = "rgba(245, 239, 230, 0.88)";
    ctx.font = `600 16px ${FONT_SANS}`;
    ctx.textAlign = "center";
    ctx.fillText(AXES[key].shortName, lx, ly + 5);
  });
  ctx.textAlign = "left";

  ctx.beginPath();
  AXIS_KEYS.forEach((key, idx) => {
    const a = (Math.PI * 2 * idx) / 6 - Math.PI / 2;
    const r = maxR * (Math.max(12, report.scores[key]) / 100);
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.fillStyle = hexToRgba(accent, 0.28);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  AXIS_KEYS.forEach((key, idx) => {
    const a = (Math.PI * 2 * idx) / 6 - Math.PI / 2;
    const r = maxR * (Math.max(12, report.scores[key]) / 100);
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 4, 0, Math.PI * 2);
    ctx.fillStyle = "#f5efe6";
    ctx.fill();
  });

  // Right column bars
  const colX = 412;
  const barW = 242;
  AXIS_KEYS.forEach((key, idx) => {
    const rowY = nextY + 30 + idx * 42;
    const meta = AXES[key];
    const score = report.scores[key];
    ctx.fillStyle = "rgba(245, 239, 230, 0.9)";
    ctx.font = `500 17px ${FONT_SANS}`;
    ctx.fillText(meta.name, colX, rowY + 8);

    ctx.textAlign = "right";
    ctx.fillStyle = meta.color;
    ctx.font = `700 17px ${FONT_MONO}`;
    ctx.fillText(`${score}`, colX + barW, rowY + 8);
    ctx.textAlign = "left";

    drawRoundedRect(ctx, colX, rowY + 17, barW, 6, 3);
    ctx.fillStyle = "rgba(245, 239, 230, 0.08)";
    ctx.fill();

    drawRoundedRect(ctx, colX, rowY + 17, Math.max(10, (barW * score) / 100), 6, 3);
    ctx.fillStyle = meta.color;
    ctx.fill();
  });

  nextY += panelH + 22;

  // 10. Signature Cream 24h Convenience Store Thermal Receipt Block!
  const receiptH = Math.max(210, H - nextY - 98);
  drawRoundedRect(ctx, 60, nextY, W - 120, receiptH, 10);
  ctx.fillStyle = "#f3ede2";
  ctx.fill();

  // Receipt header
  ctx.fillStyle = "#1a1917";
  ctx.font = `700 15px ${FONT_MONO}`;
  ctx.fillText("MIDNIGHT MART 24H · 精神状态诊断小票", 84, nextY + 34);

  const topTension = report.tensions[0];
  ctx.textAlign = "right";
  ctx.fillStyle = "#655f55";
  ctx.font = `600 14px ${FONT_MONO}`;
  ctx.fillText(`GAP ${report.behavior.maskGap}%`, W - 84, nextY + 34);
  ctx.textAlign = "left";

  // Dashed line
  ctx.save();
  ctx.setLineDash([5, 5]);
  ctx.strokeStyle = "rgba(26, 25, 23, 0.28)";
  ctx.beginPath();
  ctx.moveTo(84, nextY + 48);
  ctx.lineTo(W - 84, nextY + 48);
  ctx.stroke();
  ctx.restore();

  // 4 itemized receipt rows
  let ry = nextY + 78;
  report.meters.slice(0, 4).forEach((m) => {
    if (ry > nextY + receiptH - 58) return;
    ctx.fillStyle = "#1a1917";
    ctx.font = `600 18px ${FONT_SANS}`;
    ctx.fillText(m.label, 84, ry);

    ctx.textAlign = "right";
    ctx.font = `800 19px ${FONT_MONO}`;
    ctx.fillText(m.displayValue, W - 84, ry);
    ctx.textAlign = "left";
    ry += 34;
  });

  if (topTension && ry <= nextY + receiptH - 18) {
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "rgba(26, 25, 23, 0.25)";
    ctx.beginPath();
    ctx.moveTo(84, ry - 12);
    ctx.lineTo(W - 84, ry - 12);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = "#4b453c";
    ctx.font = `600 16px ${FONT_SANS}`;
    const tLabel = `矛盾张力：${topTension.title} (${topTension.intensity}%)`;
    ctx.fillText(wrapText(ctx, tLabel, W - 168, 1)[0] ?? "", 84, ry + 14);
  }

  // 11. Footer
  const footerY = H - 58;
  ctx.fillStyle = "rgba(245, 239, 230, 0.78)";
  ctx.font = `500 16px ${FONT_SERIF}`;
  ctx.fillText("午夜心测局 · 凌晨两点比白天的简历更诚实", 60, footerY);

  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(229, 193, 133, 0.85)";
  ctx.font = `600 14px ${FONT_MONO}`;
  const shortKey =
    report.shareCode.length > 18
      ? `${report.shareCode.slice(0, 16)}…`
      : report.shareCode;
  ctx.fillText(`SOUL KEY · ${shortKey}`, W - 60, footerY);
  ctx.textAlign = "left";

  return canvas.toDataURL("image/png");
}
