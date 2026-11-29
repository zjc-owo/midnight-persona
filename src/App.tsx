import { useCallback, useEffect, useMemo, useState } from "react";
import { CalibrationView } from "./components/CalibrationView";
import { CodexModal } from "./components/CodexModal";
import { LandingView } from "./components/LandingView";
import { MatchModal } from "./components/MatchModal";
import { PosterModal } from "./components/PosterModal";
import { QuizView } from "./components/QuizView";
import { ResultView } from "./components/ResultView";
import { CORE_QUESTIONS } from "./data/questions";
import { buildPsychometricReport, selectAdaptiveProbes } from "./engine/scoring";
import { decodeShareCode } from "./engine/share";
import { soundEngine } from "./engine/sound";
import type {
  AdaptiveProbeSummary,
  AnswerPayload,
  AnswerRecord,
  PsychometricReport,
  Question,
  SharePayload,
  ToneMode,
} from "./engine/types";

type Phase = "landing" | "core" | "calibration" | "adaptive" | "result";

const STORAGE_REPORT = "mp_last_report_v1";
const STORAGE_UNLOCKED = "mp_unlocked_hidden_v1";
const STORAGE_NICK = "mp_nickname_v1";

function loadSavedReport(): PsychometricReport | null {
  try {
    const raw = localStorage.getItem(STORAGE_REPORT);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PsychometricReport;
    if (!parsed?.primary?.archetype?.code || !parsed?.scores) return null;
    return parsed;
  } catch {
    return null;
  }
}

function loadUnlockedHidden(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_UNLOCKED);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function App() {
  const [phase, setPhase] = useState<Phase>("landing");
  const [nickname, setNickname] = useState<string>(
    () => localStorage.getItem(STORAGE_NICK) || "",
  );
  const [soundOn, setSoundOn] = useState<boolean>(true);
  const [tone, setTone] = useState<ToneMode>("sharp");

  const [coreIdx, setCoreIdx] = useState<number>(0);
  const [adaptiveIdx, setAdaptiveIdx] = useState<number>(0);
  const [answersMap, setAnswersMap] = useState<Record<string, AnswerRecord>>({});
  const [adaptiveProbes, setAdaptiveProbes] = useState<Question[]>([]);
  const [adaptiveSummary, setAdaptiveSummary] = useState<AdaptiveProbeSummary | null>(null);

  const [report, setReport] = useState<PsychometricReport | null>(() => loadSavedReport());
  const [unlockedHidden, setUnlockedHidden] = useState<string[]>(() => loadUnlockedHidden());
  const [showPoster, setShowPoster] = useState<boolean>(false);
  const [showCodex, setShowCodex] = useState<boolean>(false);
  const [showMatch, setShowMatch] = useState<boolean>(false);
  const [matchPresetCode, setMatchPresetCode] = useState<string | undefined>(undefined);
  const [invitedBy, setInvitedBy] = useState<SharePayload | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const triggerToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    const hash = window.location.hash;
    if (!hash) return;
    const decoded = decodeShareCode(hash);
    if (decoded) {
      setInvitedBy(decoded);
    }
  }, []);

  const currentAct = useMemo(() => {
    if (phase === "core") return CORE_QUESTIONS[coreIdx]?.act ?? 1;
    if (phase === "calibration" || phase === "adaptive") return 5;
    if (phase === "result") return 0;
    return 0;
  }, [phase, coreIdx]);

  const handleToggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    soundEngine.setEnabled(next);
    if (next) {
      soundEngine.playPulse();
      triggerToast("已开启午夜风铃音效");
    } else {
      triggerToast("已切换为静音模式");
    }
  };

  const handleNicknameChange = (val: string) => {
    setNickname(val);
    localStorage.setItem(STORAGE_NICK, val);
  };

  const handleStartQuiz = () => {
    soundEngine.playPulse();
    setAnswersMap({});
    setCoreIdx(0);
    setAdaptiveIdx(0);
    setAdaptiveProbes([]);
    setAdaptiveSummary(null);
    setPhase("core");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const recordAnswer = (
    questionId: string,
    payload: AnswerPayload,
    elapsedMs: number,
  ): Record<string, AnswerRecord> => {
    const prev = answersMap[questionId];
    const changed = prev ? JSON.stringify(prev.payload) !== JSON.stringify(payload) : false;
    const nextRecord: AnswerRecord = {
      questionId,
      payload,
      responseTimeMs: elapsedMs,
      revisionCount: (prev?.revisionCount ?? 0) + (changed ? 1 : 0),
      answeredAt: Date.now(),
    };
    const nextMap = { ...answersMap, [questionId]: nextRecord };
    setAnswersMap(nextMap);
    return nextMap;
  };

  const handleCoreSubmit = (payload: AnswerPayload, elapsedMs: number) => {
    const currentQ = CORE_QUESTIONS[coreIdx];
    const nextMap = recordAnswer(currentQ.id, payload, elapsedMs);

    if (coreIdx + 1 < CORE_QUESTIONS.length) {
      setCoreIdx(coreIdx + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      const coreAnswers = CORE_QUESTIONS.map((q) => nextMap[q.id]).filter(Boolean);
      const { probes, summary } = selectAdaptiveProbes(coreAnswers);
      setAdaptiveProbes(probes);
      setAdaptiveSummary(summary);
      setAdaptiveIdx(0);
      soundEngine.playPulse();
      setPhase("calibration");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleAdaptiveSubmit = (payload: AnswerPayload, elapsedMs: number) => {
    const currentQ = adaptiveProbes[adaptiveIdx];
    const nextMap = recordAnswer(currentQ.id, payload, elapsedMs);

    if (adaptiveIdx + 1 < adaptiveProbes.length) {
      setAdaptiveIdx(adaptiveIdx + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      const allOrdered = [
        ...CORE_QUESTIONS.map((q) => nextMap[q.id]),
        ...adaptiveProbes.map((q) => nextMap[q.id]),
      ].filter(Boolean);

      const finalReport = buildPsychometricReport(
        allOrdered,
        nickname,
        adaptiveSummary ?? undefined,
      );
      setReport(finalReport);
      localStorage.setItem(STORAGE_REPORT, JSON.stringify(finalReport));

      if (finalReport.hiddenEndings.length > 0) {
        const merged = Array.from(
          new Set([...unlockedHidden, ...finalReport.hiddenEndings.map((h) => h.id)]),
        );
        setUnlockedHidden(merged);
        localStorage.setItem(STORAGE_UNLOCKED, JSON.stringify(merged));
      }

      soundEngine.playReveal();
      setPhase("result");
      window.scrollTo({ top: 0, behavior: "smooth" });

      if (invitedBy) {
        triggerToast(`观测完成！点击「双人合盘」即可查看你与 ${invitedBy.n} 的灵魂契合度`);
      }
    }
  };

  const mySharePayload = useMemo<SharePayload | null>(() => {
    if (!report) return null;
    return decodeShareCode(report.shareCode);
  }, [report]);

  return (
    <div className="ambient-stage" data-act={currentAct}>
      <main className={`app-shell ${phase === "result" ? "wide-mode" : ""}`}>
        {toast && <div className="toast-bar">{toast}</div>}

        {phase === "landing" && (
          <LandingView
            nickname={nickname}
            onNicknameChange={handleNicknameChange}
            onStart={handleStartQuiz}
            onOpenCodex={() => setShowCodex(true)}
            onOpenQuickMatch={() => {
              setMatchPresetCode(undefined);
              setShowMatch(true);
            }}
            soundOn={soundOn}
            onToggleSound={handleToggleSound}
            invitedBy={invitedBy}
            hasSavedReport={Boolean(report)}
            onResumeReport={() => {
              setPhase("result");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            unlockedCount={unlockedHidden.length}
          />
        )}

        {phase === "core" && CORE_QUESTIONS[coreIdx] && (
          <QuizView
            question={CORE_QUESTIONS[coreIdx]}
            index={coreIdx}
            total={CORE_QUESTIONS.length}
            existingPayload={answersMap[CORE_QUESTIONS[coreIdx].id]?.payload}
            onSubmit={handleCoreSubmit}
            canGoBack={coreIdx > 0}
            onBack={() => {
              if (coreIdx > 0) setCoreIdx(coreIdx - 1);
            }}
            soundOn={soundOn}
            onToggleSound={handleToggleSound}
          />
        )}

        {phase === "calibration" && adaptiveSummary && (
          <CalibrationView
            summary={adaptiveSummary}
            hasSecretBranch={adaptiveProbes.some((p) => p.id === "P_SECRET_MIDNIGHT")}
            onContinue={() => {
              soundEngine.playTap();
              setPhase("adaptive");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        )}

        {phase === "adaptive" && adaptiveProbes[adaptiveIdx] && (
          <QuizView
            question={adaptiveProbes[adaptiveIdx]}
            index={adaptiveIdx}
            total={adaptiveProbes.length}
            existingPayload={answersMap[adaptiveProbes[adaptiveIdx].id]?.payload}
            onSubmit={handleAdaptiveSubmit}
            canGoBack={true}
            onBack={() => {
              if (adaptiveIdx > 0) {
                setAdaptiveIdx(adaptiveIdx - 1);
              } else {
                setPhase("core");
                setCoreIdx(CORE_QUESTIONS.length - 1);
              }
            }}
            soundOn={soundOn}
            onToggleSound={handleToggleSound}
          />
        )}

        {phase === "result" && report && (
          <ResultView
            report={report}
            tone={tone}
            onToneChange={setTone}
            onOpenPoster={() => setShowPoster(true)}
            onOpenMatch={(presetCode) => {
              setMatchPresetCode(presetCode);
              setShowMatch(true);
            }}
            onOpenCodex={() => setShowCodex(true)}
            onRestart={() => {
              setPhase("landing");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onToast={triggerToast}
          />
        )}

        {showPoster && report && (
          <PosterModal
            report={report}
            tone={tone}
            onToneChange={setTone}
            onClose={() => setShowPoster(false)}
            onToast={triggerToast}
          />
        )}

        {showMatch && (
          <MatchModal
            myPayload={mySharePayload}
            myShareCode={report?.shareCode ?? null}
            initialOther={invitedBy}
            initialPresetCode={matchPresetCode}
            onClose={() => setShowMatch(false)}
            onToast={triggerToast}
          />
        )}

        {showCodex && (
          <CodexModal
            myArchetypeCode={report?.primary.archetype.code}
            unlockedHiddenIds={unlockedHidden}
            onMatchWith={(code) => {
              setShowCodex(false);
              setMatchPresetCode(code);
              setShowMatch(true);
            }}
            onClose={() => setShowCodex(false)}
          />
        )}
      </main>
    </div>
  );
}
