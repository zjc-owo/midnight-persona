export type AxisKey = "E" | "O" | "C" | "A" | "D" | "F";

export const AXIS_KEYS: readonly AxisKey[] = ["E", "O", "C", "A", "D", "F"] as const;

export type ToneMode = "sharp" | "roast" | "heal";

export type ContextTag = "public" | "private" | "neutral";

export type AxisWeights = Partial<Record<AxisKey, number>>;

export interface AxisMeta {
  key: AxisKey;
  name: string;
  shortName: string;
  enName: string;
  lowPole: string;
  highPole: string;
  color: string;
  basis: string;
  lowSummary: string;
  midSummary: string;
  highSummary: string;
}

export interface StoryOption {
  id: string;
  label: string;
  sublabel?: string;
  weights: AxisWeights;
  contextTag?: ContextTag;
  easterEggTag?: string;
  evidencePhrase: string;
}

export interface BubbleOption {
  id: string;
  label: string;
  emoji: string;
  weights: AxisWeights;
  evidencePhrase: string;
}

export interface AllocationBucket {
  id: string;
  label: string;
  hint: string;
  accent: string;
  weightsPer100: AxisWeights;
}

interface BaseQuestion {
  id: string;
  act: 1 | 2 | 3 | 4 | 5;
  actTitle: string;
  timeStamp: string;
  scene: string;
  prompt: string;
  subprompt?: string;
  isAdaptive?: boolean;
  targetAxes?: AxisKey[];
  easterEggGate?: string;
  contextTag?: ContextTag;
}

export interface StoryChoiceQuestion extends BaseQuestion {
  type: "story_choice";
  options: StoryOption[];
}

export interface SpectrumQuestion extends BaseQuestion {
  type: "spectrum";
  leftLabel: string;
  rightLabel: string;
  leftHint: string;
  rightHint: string;
  /** Weight applied at value=100; value=0 applies -maxWeights */
  maxWeights: AxisWeights;
  leftEvidence: string;
  rightEvidence: string;
  midEvidence: string;
}

export interface MultiPickQuestion extends BaseQuestion {
  type: "multi_pick";
  pickCount: number;
  bubbles: BubbleOption[];
}

export interface AllocationQuestion extends BaseQuestion {
  type: "allocation";
  totalPoints: number;
  buckets: [AllocationBucket, AllocationBucket, AllocationBucket];
}

export interface FlashInstinctQuestion extends BaseQuestion {
  type: "flash_instinct";
  seconds: number;
  options: StoryOption[];
}

export type Question =
  | StoryChoiceQuestion
  | SpectrumQuestion
  | MultiPickQuestion
  | AllocationQuestion
  | FlashInstinctQuestion;

export type AnswerPayload =
  | { kind: "story_choice"; optionId: string }
  | { kind: "spectrum"; value: number } // 0..100
  | { kind: "multi_pick"; bubbleIds: string[] }
  | { kind: "allocation"; values: [number, number, number] }
  | { kind: "flash_instinct"; optionId: string; timedOut: boolean };

export interface AnswerRecord {
  questionId: string;
  payload: AnswerPayload;
  responseTimeMs: number;
  revisionCount: number;
  answeredAt: number;
}

export interface AxisStat {
  key: AxisKey;
  score: number; // 0..100
  rawSum: number;
  minPossible: number;
  maxPossible: number;
  sampleCount: number;
  /** Standard deviation of normalized per-question directional signals (0..50) */
  internalSplit: number;
  publicAvg: number | null;
  privateAvg: number | null;
}

export interface ToneCopy {
  sharp: {
    verdict: string;
    portrait: string;
    blindspot: string;
    advice: string;
  };
  roast: {
    verdict: string;
    portrait: string;
    blindspot: string;
    advice: string;
  };
  heal: {
    verdict: string;
    portrait: string;
    blindspot: string;
    advice: string;
  };
}

export interface Archetype {
  code: string;
  name: string;
  enName: string;
  tagline: string;
  rarityPct: number;
  accent: string;
  accentSoft: string;
  symbol: string;
  /** Ideal 6D vector (0..100) */
  vector: Record<AxisKey, number>;
  /** Axis importance weights when matching */
  focusAxes: AxisKey[];
  keywords: [string, string, string];
  loveStyle: string;
  workStyle: string;
  socialRule: string;
  bestMatches: [string, string];
  clashMatch: string;
  tones: ToneCopy;
}

export interface HiddenEnding {
  id: string;
  code: string;
  name: string;
  enName: string;
  badgeText: string;
  accent: string;
  unlockHint: string;
  description: string;
  roastLine: string;
}

export interface TensionInsight {
  id: string;
  title: string;
  subtitle: string;
  intensity: number; // 0..100
  sharpText: string;
  roastText: string;
  healText: string;
}

export interface MentalMeter {
  id: string;
  label: string;
  value: number; // 0..100
  displayValue: string;
  caption: string;
}

export interface BehavioralProfile {
  avgResponseSec: number;
  totalRevisions: number;
  timedOutCount: number;
  decisivenessLabel: string;
  decisivenessNote: string;
  maskGap: number; // 0..100 difference between public & private behavior
  maskSummary: string;
}

export interface AdaptiveProbeSummary {
  probeIds: string[];
  reasonText: string;
  targetedAxes: AxisKey[];
}

export interface ArchetypeMatch {
  archetype: Archetype;
  similarity: number; // 0..100
  blendPct: number; // normalized blend between primary and secondary
}

export interface PsychometricReport {
  nickname: string;
  generatedAt: number;
  scores: Record<AxisKey, number>;
  axisStats: Record<AxisKey, AxisStat>;
  primary: ArchetypeMatch;
  secondary: ArchetypeMatch;
  allMatches: ArchetypeMatch[];
  confidence: number; // 0..100
  confidenceNote: string;
  tensions: TensionInsight[];
  hiddenEndings: HiddenEnding[];
  meters: MentalMeter[];
  behavior: BehavioralProfile;
  evidenceSnippets: string[];
  surfaceVsMidnight: {
    surface: string;
    midnight: string;
    gapDiagnosis: string;
  };
  adaptiveUsed: AdaptiveProbeSummary;
  shareCode: string;
}

export interface SharePayload {
  v: 1;
  n: string; // nickname
  s: [number, number, number, number, number, number]; // E,O,C,A,D,F
  p: string; // primary code
  sec: string; // secondary code
  h?: string; // primary hidden ending id
  t?: string; // primary tension id
}

export interface CompatibilityReport {
  me: SharePayload;
  other: SharePayload;
  overallScore: number;
  chemistryTitle: string;
  chemistrySubtitle: string;
  metrics: {
    resonance: number; // 情绪与脑电波同频
    boundaryFit: number; // 边界安全感
    complement: number; // 能力与节奏互补
    stability: number; // 长期抗摩擦指数
  };
  sparkNote: string;
  conflictWarning: string;
  survivalGuide: [string, string, string];
}
