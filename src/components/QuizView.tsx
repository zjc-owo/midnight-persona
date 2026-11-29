import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, Clock, RotateCcw, Sparkles, Volume2, VolumeX } from "lucide-react";
import {
  INITIAL_ALLOCATION,
  allocationRemaining,
  fillRemainingIntoBucket,
  updateAllocationBudget,
  type BucketIndex,
  type Triple,
} from "../engine/allocation";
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
  const [allocVals, setAllocVals] = useState<Triple>(INITIAL_ALLOCATION);
  const [allocTouchOrder, setAllocTouchOrder] = useState<BucketIndex[]>([]);
  const [flashRemainingMs, setFlashRemainingMs] = useState<number>(15000);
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
      setAllocVals(
        existingPayload?.kind === "allocation" ? existingPayload.values : INITIAL_ALLOCATION,
      );
      setAllocTouchOrder([]);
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

  const handleAllocChange = (bucketIdx: BucketIndex, nextRaw: number, playSound = false) => {
    const result = updateAllocationBudget(allocVals, bucketIdx, nextRaw, allocTouchOrder, 100);
    setAllocVals(result.values);
    setAllocTouchOrder(result.touchOrder);
    if (playSound) soundEngine.playTick();
  };

  const handleFillRemaining = (bucketIdx: BucketIndex) => {
    soundEngine.playTap();
    const result = fillRemainingIntoBucket(allocVals, bucketIdx, allocTouchOrder, 100);
    setAllocVals(result.values);
    setAllocTouchOrder(result.touchOrder);
  };

  const allocRemaining = allocationRemaining(allocVals, 100);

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
                ? `超过 ${question.seconds} 秒 · 已温柔记下这份斟酌，请凭真实直觉选择`
                : `直觉闪选倒计时（${question.seconds} 秒）· 读完凭第一反应出手`}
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
            <span
              className="pill"
              style={{ color: "var(--brass)", borderColor: "rgba(229,193,133,0.3)" }}
            >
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

      {/* 100-Point Budget Allocation (Explicit Pool + LRU Smart Borrow) */}
      {question.type === "allocation" && (
        <div>
          {/* Budget status + quick actions */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
              marginBottom: 8,
            }}
          >
            <span
              className="pill mono"
              style={
                allocRemaining === 0
                  ? {
                      color: "#6ee7b7",
                      borderColor: "rgba(52, 211, 153, 0.45)",
                      background: "rgba(52, 211, 153, 0.12)",
                    }
                  : {
                      color: "#f5e6c8",
                      borderColor: "rgba(229, 193, 133, 0.45)",
                      background: "rgba(229, 193, 133, 0.12)",
                    }
              }
            >
              {allocRemaining === 0
                ? "✓ 100 点已分配完毕"
                : `待分配电量：${allocRemaining}%`}
            </span>

            <div style={{ display: "inline-flex", gap: 6 }}>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ fontSize: 11.5, padding: "4px 9px" }}
                onClick={() => {
                  soundEngine.playTap();
                  setAllocVals([34, 33, 33]);
                  setAllocTouchOrder([]);
                }}
              >
                均分
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ fontSize: 11.5, padding: "4px 9px" }}
                onClick={() => {
                  soundEngine.playTap();
                  setAllocVals([0, 0, 0]);
                  setAllocTouchOrder([]);
                }}
              >
                <RotateCcw size={12} />
                <span>清零</span>
              </button>
            </div>
          </div>

          {/* Stacked visual budget bar (colored buckets + dashed remaining pool) */}
          <div className="alloc-bar">
            {question.buckets.map((bucket, idx) => (
              <div
                key={bucket.id}
                style={{
                  width: `${allocVals[idx]}%`,
                  background: bucket.accent,
                  transition: "width 0.14s ease",
                }}
              />
            ))}
            {allocRemaining > 0 && (
              <div
                style={{
                  width: `${allocRemaining}%`,
                  background:
                    "repeating-linear-gradient(45deg, rgba(245,239,230,0.12) 0 4px, rgba(245,239,230,0.03) 4px 8px)",
                  transition: "width 0.14s ease",
                }}
              />
            )}
          </div>

          {question.buckets.map((bucket, idx) => {
            const i = idx as BucketIndex;
            const val = allocVals[i];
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
                  <div style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
                    {allocRemaining > 0 && (
                      <button
                        type="button"
                        className="btn btn-outline"
                        style={{
                          padding: "3px 8px",
                          fontSize: 11,
                          borderRadius: 8,
                          color: bucket.accent,
                          borderColor: `${bucket.accent}55`,
                        }}
                        onClick={() => handleFillRemaining(i)}
                      >
                        +{allocRemaining}% 填满
                      </button>
                    )}
                    <button
                      type="button"
                      className="step-btn"
                      onClick={() => handleAllocChange(i, val - 5, true)}
                      aria-label={`减少 ${bucket.label}`}
                    >
                      -
                    </button>
                    <span
                      className="mono"
                      style={{
                        minWidth: 38,
                        textAlign: "center",
                        fontWeight: 700,
                        color: bucket.accent,
                      }}
                    >
                      {val}%
                    </span>
                    <button
                      type="button"
                      className="step-btn"
                      onClick={() => handleAllocChange(i, val + 5, true)}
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
                  value={val}
                  className="brass-range"
                  aria-label={bucket.label}
                  style={{
                    background: `linear-gradient(90deg, ${bucket.accent} 0%, ${bucket.accent} ${val}%, rgba(245, 239, 230, 0.11) ${val}%, rgba(245, 239, 230, 0.11) 100%)`,
                  }}
                  onChange={(e) => handleAllocChange(i, Number(e.target.value))}
                />
              </div>
            );
          })}

          <div
            style={{
              fontSize: 11.5,
              color: "var(--ivory-muted)",
              margin: "2px 2px 12px",
            }}
          >
            提示：调低会释放到顶部「待分配电量」，绝不乱改另两项；满 100% 时继续上拉会优先从最久未调的那一项借调。
          </div>

          <button
            type="button"
            className="btn btn-ivory"
            disabled={allocRemaining > 0}
            onClick={() => {
              soundEngine.playTap();
              onSubmit(
                { kind: "allocation", values: allocVals },
                Date.now() - startTimeRef.current,
              );
            }}
          >
            <Check size={16} />
            <span>
              {allocRemaining === 0
                ? "锁定 100 点能量分配"
                : `还有 ${allocRemaining}% 未分配，请拖满或点「填满」`}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
