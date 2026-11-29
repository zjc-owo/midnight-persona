import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, Clock, Sparkles, Volume2, VolumeX } from "lucide-react";
import { soundEngine } from "../engine/sound";
import type { AnswerPayload, Question } from "../engine/types";

interface QuizViewProps {
  question: Question;
  index: number;
  total: number;
  existingPayload?: AnswerPayload;
  onSubmit: (payload: AnswerPayload, elapsedMs: number) => void;
  onBack: () => void;
  canGoBack: boolean;
  soundOn: boolean;
  onToggleSound: () => void;
}

export function QuizView({
  question,
  index,
  total,
  existingPayload,
  onSubmit,
  onBack,
  canGoBack,
  soundOn,
  onToggleSound,
}: QuizViewProps) {
  const startTimeRef = useRef<number>(Date.now());
  const [spectrumVal, setSpectrumVal] = useState<number>(50);
  const [pickedBubbles, setPickedBubbles] = useState<string[]>([]);
  const [allocVals, setAllocVals] = useState<[number, number, number]>([34, 33, 33]);
  const [flashRemainingMs, setFlashRemainingMs] = useState<number>(5000);
  const [flashTimedOut, setFlashTimedOut] = useState<boolean>(false);
  const [selectedOptId, setSelectedOptId] = useState<string | null>(null);

  useEffect(() => {
    startTimeRef.current = Date.now();
    setSelectedOptId(null);

    if (question.type === "spectrum") {
      setSpectrumVal(existingPayload?.kind === "spectrum" ? existingPayload.value : 50);
    } else if (question.type === "multi_pick") {
      setPickedBubbles(existingPayload?.kind === "multi_pick" ? existingPayload.bubbleIds : []);
    } else if (question.type === "allocation") {
      setAllocVals(existingPayload?.kind === "allocation" ? existingPayload.values : [34, 33, 33]);
    } else if (question.type === "story_choice") {
      setSelectedOptId(existingPayload?.kind === "story_choice" ? existingPayload.optionId : null);
    } else if (question.type === "flash_instinct") {
      const totalMs = question.seconds * 1000;
      setFlashRemainingMs(totalMs);
      setFlashTimedOut(false);
      setSelectedOptId(existingPayload?.kind === "flash_instinct" ? existingPayload.optionId : null);
    }
  }, [question, existingPayload]);

  useEffect(() => {
    if (question.type !== "flash_instinct") return;
    const totalMs = question.seconds * 1000;
    const started = Date.now();
    const timer = window.setInterval(() => {
      const left = Math.max(0, totalMs - (Date.now() - started));
      setFlashRemainingMs(left);
      if (left <= 0) {
        setFlashTimedOut(true);
        window.clearInterval(timer);
      }
    }, 80);
    return () => window.clearInterval(timer);
  }, [question]);

  const progressPct = Math.round(((index + 1) / total) * 100);

  const handleStorySelect = (optionId: string) => {
    soundEngine.playTap();
    setSelectedOptId(optionId);
    const elapsed = Date.now() - startTimeRef.current;
    window.setTimeout(() => {
      if (question.type === "flash_instinct") {
        onSubmit({ kind: "flash_instinct", optionId, timedOut: flashTimedOut }, elapsed);
      } else {
        onSubmit({ kind: "story_choice", optionId }, elapsed);
      }
    }, 170);
  };

  const toggleBubble = (id: string) => {
    if (question.type !== "multi_pick") return;
    soundEngine.playTap();
    setPickedBubbles((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= question.pickCount) {
        return [prev[0], id];
      }
      return [...prev, id];
    });
  };

  const updateAlloc = (bucketIdx: 0 | 1 | 2, nextRaw: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(nextRaw)));
    setAllocVals((prev) => {
      const others = ([0, 1, 2] as const).filter((i) => i !== bucketIdx);
      const remain = 100 - clamped;
      const otherSum = prev[others[0]] + prev[others[1]];
      let o0: number;
      let o1: number;
      if (otherSum === 0) {
        o0 = Math.floor(remain / 2);
        o1 = remain - o0;
      } else {
        o0 = Math.round((prev[others[0]] / otherSum) * remain);
        o1 = remain - o0;
      }
      const next: [number, number, number] = [0, 0, 0];
      next[bucketIdx] = clamped;
      next[others[0]] = o0;
      next[others[1]] = o1;
      return next;
    });
  };

  return (
    <div key={question.id} className="animate-in">
      {/* Top Bar */}
      <div className="quiz-topbar">
        <button
          type="button"
          className="btn btn-ghost"
          onClick={onBack}
          disabled={!canGoBack}
          style={{ paddingLeft: 2 }}
        >
          <ArrowLeft size={15} />
          <span>上一幕</span>
        </button>

        <span className="pill mono" style={{ fontSize: 11 }}>
          {question.isAdaptive ? (
            <>
              <Sparkles size={12} color="#e5c185" />
              <span style={{ color: "#f5e6c8" }}>
                定锚追问 {index + 1} / {total}
              </span>
            </>
          ) : (
            <span>
              SCENE {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
            </span>
          )}
        </span>

        <button
          type="button"
          className="btn btn-ghost"
          onClick={onToggleSound}
          aria-label={soundOn ? "关闭音效" : "开启音效"}
        >
          {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
        </button>
      </div>

      {/* Film Progress Strip */}
      <div className="film-progress">
        <div className="film-track">
          <div className="film-fill" style={{ width: `${progressPct}%` }} />
        </div>
        <span className="mono" style={{ fontSize: 10.5, color: "var(--ivory-muted)" }}>
          {question.timeStamp}
        </span>
      </div>

      {/* Cinema Scene Stage */}
      <section
        className="scene-stage"
        style={
          question.easterEggGate
            ? {
                borderColor: "rgba(229, 193, 133, 0.55)",
                boxShadow: "0 0 36px -14px rgba(229, 193, 133, 0.45)",
              }
            : undefined
        }
      >
        <div className="scene-header-row">
          <span>{question.actTitle}</span>
          <span className="mono">REC · {question.timeStamp}</span>
        </div>
        <p className="scene-narrative">{question.scene}</p>
        <h2 className="scene-question">{question.prompt}</h2>
        {question.subprompt && <p className="scene-hint">{question.subprompt}</p>}
      </section>

      {/* Flash Timer */}
      {question.type === "flash_instinct" && (
        <div className="flash-banner">
          <div className="flash-head">
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Clock size={14} />
              {flashTimedOut
                ? "超过 5 秒 · 已记下这份微妙犹豫，请凭真实直觉选择"
                : "直觉闪选倒计时 · 别美化第一反应"}
            </span>
            <span className="mono">
              {flashTimedOut ? "0.0s" : `${(flashRemainingMs / 1000).toFixed(1)}s`}
            </span>
          </div>
          <div className="flash-track">
            <div
              className="flash-fill"
              style={{ width: `${(flashRemainingMs / (question.seconds * 1000)) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Story Choice / Flash Instinct */}
      {(question.type === "story_choice" || question.type === "flash_instinct") && (
        <div className="option-stack">
          {question.options.map((opt, i) => {
            const isSel = selectedOptId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                className={`choice-card ${isSel ? "selected" : ""}`}
                onClick={() => handleStorySelect(opt.id)}
              >
                <span className="choice-num">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <div className="choice-title">{opt.label}</div>
                  {opt.sublabel && <div className="choice-sub">{opt.sublabel}</div>}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Analog Spectrum Tuner */}
      {question.type === "spectrum" && (
        <div className="tuner-box">
          <div className="tuner-poles">
            <div className="tuner-pole">
              <div style={{ fontSize: 13.5, fontWeight: 700, color: "var(--ivory)" }}>
                {question.leftLabel}
              </div>
              <div style={{ fontSize: 11.5, color: "var(--ivory-muted)", marginTop: 4 }}>
                {question.leftHint}
              </div>
            </div>
            <div className="tuner-pole right">
              <div style={{ fontSize: 13.5, fontWeight: 700, color: "var(--ivory)" }}>
                {question.rightLabel}
              </div>
              <div style={{ fontSize: 11.5, color: "var(--ivory-muted)", marginTop: 4 }}>
                {question.rightHint}
              </div>
            </div>
          </div>

          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={spectrumVal}
            className="brass-range"
            aria-label={question.prompt}
            onChange={(e) => setSpectrumVal(Number(e.target.value))}
          />

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginTop: 14,
              marginBottom: 20,
              fontSize: 12,
              color: "var(--ivory-muted)",
            }}
          >
            <span className="mono">← {100 - spectrumVal}%</span>
            <span className="pill" style={{ color: "var(--brass)", borderColor: "rgba(229,193,133,0.3)" }}>
              {spectrumVal <= 30
                ? question.leftLabel
                : spectrumVal >= 70
                  ? question.rightLabel
                  : "微妙平衡带"}
            </span>
            <span className="mono">{spectrumVal}% →</span>
          </div>

          <button
            type="button"
            className="btn btn-ivory"
            onClick={() => {
              soundEngine.playTap();
              onSubmit({ kind: "spectrum", value: spectrumVal }, Date.now() - startTimeRef.current);
            }}
          >
            <Check size={16} />
            <span>锁定指针位置</span>
          </button>
        </div>
      )}

      {/* Multi Pick Bubbles */}
      {question.type === "multi_pick" && (
        <div>
          <div className="bubble-grid">
            {question.bubbles.map((b) => {
              const orderIdx = pickedBubbles.indexOf(b.id);
              const isSel = orderIdx !== -1;
              return (
                <button
                  key={b.id}
                  type="button"
                  className={`bubble-tile ${isSel ? "selected" : ""}`}
                  onClick={() => toggleBubble(b.id)}
                >
                  {isSel && <span className="bubble-order">{orderIdx + 1}</span>}
                  <span style={{ fontSize: 20 }}>{b.emoji}</span>
                  <span style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.5 }}>{b.label}</span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className="btn btn-ivory"
            disabled={pickedBubbles.length !== question.pickCount}
            onClick={() => {
              soundEngine.playTap();
              onSubmit(
                { kind: "multi_pick", bubbleIds: pickedBubbles },
                Date.now() - startTimeRef.current,
              );
            }}
          >
            <Check size={16} />
            <span>
              {pickedBubbles.length === question.pickCount
                ? "确认这 2 个直觉信号"
                : `请再点选 ${question.pickCount - pickedBubbles.length} 项`}
            </span>
          </button>
        </div>
      )}

      {/* 100-Point Allocation */}
      {question.type === "allocation" && (
        <div>
          <div className="alloc-bar">
            {question.buckets.map((bucket, idx) => (
              <div
                key={bucket.id}
                style={{
                  width: `${allocVals[idx]}%`,
                  background: bucket.accent,
                  transition: "width 0.16s ease",
                }}
              />
            ))}
          </div>

          {question.buckets.map((bucket, idx) => {
            const i = idx as 0 | 1 | 2;
            return (
              <div key={bucket.id} className="alloc-row">
                <div className="alloc-head">
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span
                      style={{
                        width: 9,
                        height: 9,
                        borderRadius: "50%",
                        background: bucket.accent,
                        display: "inline-block",
                      }}
                    />
                    <span style={{ fontSize: 14, fontWeight: 700 }}>{bucket.label}</span>
                  </div>
                  <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                    <button
                      type="button"
                      className="step-btn"
                      onClick={() => updateAlloc(i, allocVals[i] - 5)}
                      aria-label={`减少 ${bucket.label}`}
                    >
                      -
                    </button>
                    <span
                      className="mono"
                      style={{ minWidth: 38, textAlign: "center", fontWeight: 700, color: bucket.accent }}
                    >
                      {allocVals[i]}%
                    </span>
                    <button
                      type="button"
                      className="step-btn"
                      onClick={() => updateAlloc(i, allocVals[i] + 5)}
                      aria-label={`增加 ${bucket.label}`}
                    >
                      +
                    </button>
                  </div>
                </div>
                <div style={{ fontSize: 11.5, color: "var(--ivory-muted)", marginBottom: 10 }}>
                  {bucket.hint}
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={allocVals[i]}
                  className="brass-range"
                  aria-label={bucket.label}
                  onChange={(e) => updateAlloc(i, Number(e.target.value))}
                />
              </div>
            );
          })}

          <button
            type="button"
            className="btn btn-ivory"
            style={{ marginTop: 8 }}
            onClick={() => {
              soundEngine.playTap();
              onSubmit(
                { kind: "allocation", values: allocVals },
                Date.now() - startTimeRef.current,
              );
            }}
          >
            <Check size={16} />
            <span>锁定 100 点能量分配</span>
          </button>
        </div>
      )}
    </div>
  );
}
