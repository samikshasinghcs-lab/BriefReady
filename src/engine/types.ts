export type Pillar =
  | 'DELIVERABLE'
  | 'PAGES_SCOPE'
  | 'FUNCTIONALITY'
  | 'CONTENT_ASSETS'
  | 'TIMELINE'
  | 'DEFINITION_OF_DONE'
  | 'EXCLUSIONS'
  | 'STYLE_QUALITY';

export type FindingStatus = 'CONFIRMED' | 'UNCLEAR' | 'CONFLICT' | 'MISSING';

export type Polarity = 'positive' | 'excluded' | 'hedged' | 'unresolved';

export type Provenance =
  | 'QUOTE_VERIFIED'
  | 'CLIENT_REPLY'
  | 'USER_EDITED'
  | 'UNRESOLVED';

export type PriorityTier = 'P1' | 'P2' | 'P3' | 'P4' | 'P5';

export type BriefFieldKey =
  | 'deliverableType'
  | 'pagesOrScope'
  | 'coreFeatures'
  | 'contentOwnership'
  | 'timeline'
  | 'definitionOfDone'
  | 'exclusions'
  | 'styleDirection';

export interface StrippedSpan {
  start: number;
  end: number;
  text: string;
  reason: string;
}

export interface OffsetMapResult {
  raw: string;
  cleaned: string;
  cleanedToRaw: number[];
  strippedSpans: StrippedSpan[];
}

export interface SlotCandidate {
  id: string;
  pillar: Pillar;
  slotKey: string;
  claim: string;
  cleanedStart: number;
  cleanedEnd: number;
  rawStart: number;
  rawEnd: number;
  quote: string;
  polarity: Polarity;
  triggerWord?: string;
  proposedStatus: FindingStatus;
  blockerWeight: 1 | 2 | 3 | 4 | 5;
  blastRadiusBonus: 0 | 4 | 8;
  ambiguityNote?: string;
  candidateMeanings?: string[];
  meta?: Record<string, string | number | boolean>;
}

export interface ConflictSpanRef {
  label: string;
  quote: string;
  span: [number, number];
}

export interface AuditFinding {
  id: string;
  pillar: Pillar;
  pillarLabel: string;
  slotKey: string;
  status: FindingStatus;
  polarity: Polarity;
  claim: string;
  quote: string | null;
  span: [number, number] | null;
  gate1Verified: boolean;
  gate2Note: string;
  blockerWeight: 1 | 2 | 3 | 4 | 5;
  blastRadiusBonus: 0 | 4 | 8;
  ambiguityNote?: string;
  candidateMeanings?: string[];
  conflictSpans?: ConflictSpanRef[];
  meta?: Record<string, string | number | boolean>;
}

export interface RankedQuestion {
  id: string;
  rank: number;
  priorityTier: PriorityTier;
  score: number;
  blockerWeight: 1 | 2 | 3 | 4 | 5;
  blastRadiusBonus: 0 | 4 | 8;
  redundancyPenalty: 0 | 5;
  pillar: Pillar;
  pillarLabel: string;
  targetFieldKey: BriefFieldKey;
  questionText: string;
  rationale: string;
  sourceFindingId: string;
  sourceSpan: [number, number] | null;
  conflictSpans?: ConflictSpanRef[];
  resolved: boolean;
  appliedReply?: string;
  blockedByLock?: boolean;
}

export interface BriefField {
  key: BriefFieldKey;
  label: string;
  pillar: Pillar;
  isCorePillar: boolean;
  value: string;
  defaultPlaceholder: string;
  provenance: Provenance;
  locked: boolean;
  previousValue?: string;
  sourceQuote?: string | null;
  sourceSpan?: [number, number] | null;
  conflictWarning?: string;
}

export interface DeliverableChecklistItem {
  id: string;
  label: string;
  pillarLabel: string;
  checked: boolean;
  provenance: Provenance;
  status: 'READY' | 'NEEDS_CLARIFICATION' | 'CONFLICT' | 'EXCLUDED';
  quote?: string | null;
  span?: [number, number] | null;
}

export interface UnclaimedSegment {
  id: string;
  text: string;
  span: [number, number];
}

export interface ReplyUpdate {
  questionId: string;
  targetFieldKey: BriefFieldKey;
  replyText: string;
}

export interface ReconciledState {
  fields: Record<BriefFieldKey, BriefField>;
  checklist: DeliverableChecklistItem[];
  lockedOverwriteAttempt?: {
    fieldKey: BriefFieldKey;
    fieldLabel: string;
    attemptedReply: string;
  } | null;
}

export interface PipelineTrace {
  rawLength: number;
  cleanedLength: number;
  strippedCount: number;
  candidatesExtracted: number;
  gate1Checked: number;
  gate1Passed: number;
  confirmedCount: number;
  conflictCount: number;
  unclearCount: number;
  missingCount: number;
  exclusionsCount: number;
  questionsGenerated: number;
  corePillarsSatisfied: number;
  totalCorePillars: number;
}

export interface PipelineResult {
  offsetMap: OffsetMapResult;
  candidates: SlotCandidate[];
  findings: AuditFinding[];
  questions: RankedQuestion[];
  unclaimedSegments: UnclaimedSegment[];
  reconciled: ReconciledState;
  trace: PipelineTrace;
}

export interface BenchmarkPreset {
  id: string;
  code: string;
  shortLabel: string;
  description: string;
  rawMessage: string;
  expectedHighlight: string;
  sampleReplyHint?: {
    targetFieldKey: BriefFieldKey;
    replyText: string;
    label: string;
  };
}
