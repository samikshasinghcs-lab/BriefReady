import React, { useCallback, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  GitCompareArrows,
  Play,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { BENCHMARK_PRESETS } from './engine/presets';
import {
  buildDeliverablesChecklist,
  reconcileStateWithProvenance,
  runEpistemicPipeline,
} from './engine/pipeline';
import { formatClientQuestions, formatFullPackage } from './engine/exporters';
import type {
  AuditFinding,
  BriefField,
  BriefFieldKey,
  DeliverableChecklistItem,
  PipelineResult,
  RankedQuestion,
  UnclaimedSegment,
} from './engine/types';
import {
  buildHighlightFromFinding,
  SourceSpanViewer,
  type ActiveSpanHighlight,
} from './components/SourceSpanViewer';
import { AuditFindingsPanel } from './components/AuditFindingsPanel';
import { QuestionsPanel } from './components/QuestionsPanel';
import { EditableBriefPanel } from './components/EditableBriefPanel';
import { RuleTraceSection } from './components/RuleTraceSection';
import { BaselineComparisonPanel } from './components/BaselineComparisonPanel';
import { BriefReadyMark } from './components/BriefReadyMark';
import { LandingHero, type PortalOrigin } from './components/LandingHero';
import { AppDashboardOverview } from './components/AppDashboardOverview';

const INITIAL_PRESET = BENCHMARK_PRESETS[1]; // C2: Chat Noise + Exclusion

type LedgerFocus = 'all' | 'audit' | 'questions' | 'brief';
type ViewMode = 'landing' | 'app';

const DEFAULT_PORTAL_ORIGIN: PortalOrigin = {
  x: 160,
  y: -24,
  scaleX: 0.42,
  scaleY: 0.42,
};

async function copyTextSafely(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below for restricted iframe clipboard permissions
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export default function App() {
  const prefersReducedMotion = useReducedMotion();
  const [viewMode, setViewMode] = useState<ViewMode>('landing');
  const [portalOrigin, setPortalOrigin] = useState<PortalOrigin>(DEFAULT_PORTAL_ORIGIN);

  const [activePresetId, setActivePresetId] = useState<string | null>(INITIAL_PRESET.id);
  const [rawInput, setRawInput] = useState<string>(INITIAL_PRESET.rawMessage);
  const [ledgerFocus, setLedgerFocus] = useState<LedgerFocus>('all');

  // Initial deterministic audit run (C2 by default -> 1/6 Core Pillars, 6 Pending Qs, 0 Conflicts)
  const initialPipeline = useMemo(
    () => runEpistemicPipeline(INITIAL_PRESET.rawMessage, null),
    []
  );

  const [pipeline, setPipeline] = useState<PipelineResult>(initialPipeline);
  const [fields, setFields] = useState<Record<BriefFieldKey, BriefField>>(
    initialPipeline.reconciled.fields
  );
  const [questions, setQuestions] = useState<RankedQuestion[]>(
    initialPipeline.questions
  );
  const [checklist, setChecklist] = useState<DeliverableChecklistItem[]>(
    initialPipeline.reconciled.checklist
  );
  const [lockedNotice, setLockedNotice] = useState<{
    fieldKey: BriefFieldKey;
    fieldLabel: string;
    attemptedReply: string;
  } | null>(null);

  const [selectedFindingId, setSelectedFindingId] = useState<string | null>(
    () => initialPipeline.findings.find((f) => f.span !== null)?.id ?? null
  );
  const [activeHighlight, setActiveHighlight] = useState<ActiveSpanHighlight | null>(
    () => {
      const firstQuoted = initialPipeline.findings.find((f) => f.span !== null);
      return firstQuoted ? buildHighlightFromFinding(firstQuoted) : null;
    }
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showBaselineComparison, setShowBaselineComparison] = useState<boolean>(false);
  const sourceViewerRef = useRef<HTMLDivElement | null>(null);
  const workbenchRef = useRef<HTMLDivElement | null>(null);
  const messageInputRef = useRef<HTMLTextAreaElement | null>(null);

  const triggerCopyFeedback = useCallback((key: string, text: string) => {
    void copyTextSafely(text).then((ok) => {
      if (ok) {
        setCopiedKey(key);
        window.setTimeout(() => {
          setCopiedKey((current) => (current === key ? null : current));
        }, 1800);
      }
    });
  }, []);

  // Re-run audit on current rawInput while STRICTLY preserving USER_EDITED locks
  const executeAudit = useCallback(
    (
      nextRaw: string,
      preserveFields: Record<BriefFieldKey, BriefField> | null
    ) => {
      const result = runEpistemicPipeline(nextRaw, preserveFields);
      setPipeline(result);
      setFields(result.reconciled.fields);
      setQuestions(result.questions);
      setChecklist(result.reconciled.checklist);
      setLockedNotice(null);

      // Auto-select first conflict or first quoted span for immediate visual grounding
      const priorityFinding =
        result.findings.find((f) => f.status === 'CONFLICT') ??
        result.findings.find((f) => f.span !== null) ??
        null;
      setSelectedFindingId(priorityFinding?.id ?? null);
      setActiveHighlight(
        priorityFinding ? buildHighlightFromFinding(priorityFinding) : null
      );
    },
    []
  );

  // Switch to a benchmark preset (starts a clean review session for that message)
  const handleSelectPreset = useCallback(
    (presetId: string) => {
      const preset = BENCHMARK_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      setActivePresetId(preset.id);
      setRawInput(preset.rawMessage);
      executeAudit(preset.rawMessage, null);
    },
    [executeAudit]
  );

  // Enter full-screen BriefReady application from Landing Hero laptop portal
  const handleEnterApp = useCallback(
    (options?: {
      origin?: PortalOrigin | null;
      openBaseline?: boolean;
      focusSection?: 'overview' | 'audit' | 'questions' | 'brief' | 'trace';
      presetId?: string;
    }) => {
      if (options?.origin) {
        setPortalOrigin(options.origin);
      } else {
        setPortalOrigin(DEFAULT_PORTAL_ORIGIN);
      }
      if (options?.presetId) {
        handleSelectPreset(options.presetId);
      }
      if (options?.openBaseline) {
        setShowBaselineComparison(true);
      }
      if (
        options?.focusSection === 'audit' ||
        options?.focusSection === 'questions' ||
        options?.focusSection === 'brief'
      ) {
        setLedgerFocus('all');
      }

      setViewMode('app');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });

      if (options?.openBaseline) {
        window.setTimeout(() => {
          document
            .getElementById('baseline-comparison')
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 460);
      } else if (options?.focusSection && options.focusSection !== 'overview') {
        const targetId =
          options.focusSection === 'trace' ? 'rule-trace' : options.focusSection;
        window.setTimeout(() => {
          document
            .getElementById(targetId)
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 460);
      }
    },
    [handleSelectPreset]
  );

  // Reverse transition: Dashboard -> Landing Hero
  const handleReturnToLanding = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    setViewMode('landing');
  }, []);

  // Live input edit: re-runs audit deterministically while preserving USER_EDITED locks
  const handleRawInputChange = (value: string) => {
    setRawInput(value);
    const matchingPreset = BENCHMARK_PRESETS.find((p) => p.rawMessage === value);
    setActivePresetId(matchingPreset ? matchingPreset.id : null);
    executeAudit(value, fields);
  };

  const handleManualReAudit = () => {
    executeAudit(rawInput, fields);
  };

  const handleClearAll = () => {
    setActivePresetId(null);
    setRawInput('');
    executeAudit('', null);
  };

  const scrollSourceIntoView = () => {
    sourceViewerRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
    });
  };

  const handleSelectPresetAndInspect = (presetId: string) => {
    handleSelectPreset(presetId);
    window.setTimeout(() => {
      workbenchRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleJumpToSection = (section: 'audit' | 'questions' | 'brief') => {
    setLedgerFocus('all');
    window.setTimeout(() => {
      document
        .getElementById(section)
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  };

  const handleSelectFinding = (finding: AuditFinding) => {
    setSelectedFindingId(finding.id);
    const hl = buildHighlightFromFinding(finding);
    setActiveHighlight(hl);
    if (hl) scrollSourceIntoView();
  };

  const handleJumpToQuestionSpan = (question: RankedQuestion) => {
    if (question.conflictSpans && question.conflictSpans.length > 0) {
      setSelectedFindingId(question.sourceFindingId);
      setActiveHighlight({
        label: question.questionText,
        status: 'CONFLICT',
        spans: question.conflictSpans.map((cs) => ({
          start: cs.span[0],
          end: cs.span[1],
          tag: cs.label,
          quote: cs.quote,
        })),
      });
      scrollSourceIntoView();
      return;
    }
    if (!question.sourceSpan) return;
    const [start, end] = question.sourceSpan;
    setSelectedFindingId(question.sourceFindingId);
    setActiveHighlight({
      label: `${question.priorityTier} · ${question.pillarLabel}`,
      status: 'UNCLEAR',
      spans: [
        {
          start,
          end,
          quote: rawInput.slice(start, end),
        },
      ],
    });
    scrollSourceIntoView();
  };

  const handleJumpToFieldSpan = (field: BriefField) => {
    if (!field.sourceSpan || !field.sourceQuote) return;
    const [start, end] = field.sourceSpan;
    setSelectedFindingId(null);
    setActiveHighlight({
      label: `${field.label} (${field.provenance})`,
      status: field.key === 'exclusions' ? 'EXCLUDED' : 'CONFIRMED',
      spans: [
        {
          start,
          end,
          quote: field.sourceQuote,
        },
      ],
    });
    scrollSourceIntoView();
  };

  const handleSelectUnclaimed = (segment: UnclaimedSegment) => {
    setSelectedFindingId(null);
    setActiveHighlight({
      label: 'Unmapped Client Clause',
      status: 'UNCLAIMED',
      spans: [
        {
          start: segment.span[0],
          end: segment.span[1],
          quote: segment.text,
        },
      ],
    });
    scrollSourceIntoView();
  };

  // Promote an unclaimed segment explicitly as USER_EDITED (never silently QUOTE_VERIFIED)
  const handlePromoteUnclaimed = (
    segment: UnclaimedSegment,
    targetField: BriefFieldKey
  ) => {
    const existing = fields[targetField];
    const nextValue =
      existing.value === existing.defaultPlaceholder
        ? segment.text
        : `${existing.value}; ${segment.text}`;
    handleEditField(targetField, nextValue);
  };

  // Apply inline client reply to a prioritized question
  const handleApplyReply = (question: RankedQuestion, replyText: string) => {
    const reconciled = reconcileStateWithProvenance(pipeline.findings, fields, {
      questionId: question.id,
      targetFieldKey: question.targetFieldKey,
      replyText,
    });

    if (reconciled.lockedOverwriteAttempt) {
      setLockedNotice(reconciled.lockedOverwriteAttempt);
      return;
    }

    setLockedNotice(null);
    setFields(reconciled.fields);
    setChecklist(reconciled.checklist);
    setQuestions((prev) =>
      prev.map((q) =>
        q.id === question.id
          ? { ...q, resolved: true, appliedReply: replyText }
          : q
      )
    );
  };

  // Inline manual edit of any brief field -> sets USER_EDITED + locks field
  const handleEditField = (key: BriefFieldKey, newValue: string) => {
    const updatedFields: Record<BriefFieldKey, BriefField> = {
      ...fields,
      [key]: {
        ...fields[key],
        previousValue: fields[key].value,
        value: newValue,
        provenance: 'USER_EDITED',
        locked: true,
        conflictWarning: undefined,
      },
    };
    setFields(updatedFields);
    setChecklist(buildDeliverablesChecklist(updatedFields, pipeline.findings));
    setLockedNotice(null);
  };

  // Explicitly unlock a USER_EDITED field and restore audited value
  const handleUnlockField = (key: BriefFieldKey) => {
    const withoutLock: Record<BriefFieldKey, BriefField> = {
      ...fields,
      [key]: {
        ...fields[key],
        provenance: 'UNRESOLVED',
        locked: false,
      },
    };
    const reconciled = reconcileStateWithProvenance(
      pipeline.findings,
      withoutLock
    );
    setFields(reconciled.fields);
    setChecklist(reconciled.checklist);
    setLockedNotice(null);
  };

  const handleToggleChecklistItem = (id: string) => {
    setChecklist((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item
      )
    );
  };

  const activePreset = BENCHMARK_PRESETS.find((p) => p.id === activePresetId);
  const activeCaseCode = activePreset ? activePreset.code : 'Custom';

  const lockedCount = (Object.values(fields) as BriefField[]).filter(
    (f) => f.locked
  ).length;
  const openQuestionsCount = questions.filter((q) => !q.resolved).length;

  const focusTabs: Array<{ key: LedgerFocus; label: string; count?: number }> = [
    { key: 'all', label: 'Full Ledger' },
    { key: 'audit', label: 'Audit Findings', count: pipeline.findings.length },
    { key: 'questions', label: 'Clarifying Questions', count: openQuestionsCount },
    { key: 'brief', label: 'Project Brief' },
  ];

  const showAudit = ledgerFocus === 'all' || ledgerFocus === 'audit';
  const showQuestions = ledgerFocus === 'all' || ledgerFocus === 'questions';
  const showBrief = ledgerFocus === 'all' || ledgerFocus === 'brief';

  const portalEase = [0.22, 1, 0.36, 1] as const;

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-[#EAE7E0] overflow-x-clip">
      <AnimatePresence mode="wait">
        {viewMode === 'landing' ? (
          <motion.div
            key="landing-view"
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 1.04 }
            }
            animate={{ opacity: 1, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 1.08, filter: 'blur(4px)' }
            }
            transition={{
              duration: prefersReducedMotion ? 0.15 : 0.45,
              ease: portalEase,
            }}
          >
            <LandingHero
              corePillarsSatisfied={pipeline.trace.corePillarsSatisfied}
              totalCorePillars={pipeline.trace.totalCorePillars}
              openQuestionsCount={openQuestionsCount}
              conflictCount={pipeline.trace.conflictCount}
              activeCaseCode={activeCaseCode}
              onEnterApp={handleEnterApp}
            />
          </motion.div>
        ) : (
          <motion.div
            key="app-view"
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : {
                    opacity: 0,
                    x: portalOrigin.x,
                    y: portalOrigin.y,
                    scale: Math.max(0.32, portalOrigin.scaleX),
                    borderRadius: '18px',
                  }
            }
            animate={{
              opacity: 1,
              x: 0,
              y: 0,
              scale: 1,
              borderRadius: '0px',
            }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : {
                    opacity: 0,
                    x: portalOrigin.x,
                    y: portalOrigin.y,
                    scale: Math.max(0.32, portalOrigin.scaleX),
                    borderRadius: '18px',
                  }
            }
            transition={{
              duration: prefersReducedMotion ? 0.15 : 0.58,
              ease: portalEase,
            }}
            className="min-h-screen flex flex-col bg-[#0A0A0B] text-[#EAE7E0] origin-center"
          >
            {/* Application Top Bar with Bidirectional Back & Logo Return to Landing */}
            <header className="sticky top-0 z-30 bg-[#0A0A0B]/95 backdrop-blur-md border-b border-[#1E1E24]">
              <div className="max-w-[1360px] mx-auto px-5 sm:px-8 h-15 flex items-center justify-between gap-6">
                <div className="flex items-center gap-3.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleReturnToLanding}
                    title="Return to BriefReady landing page"
                    className="inline-flex items-center gap-2 text-[#EAE7E0] hover:opacity-85 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <BriefReadyMark className="w-5 h-5 shrink-0" />
                    <span className="text-[16.5px] font-semibold tracking-tight">
                      BriefReady
                    </span>
                  </button>

                  <span className="text-[#2C2C35]" aria-hidden="true">
                    /
                  </span>

                  <button
                    type="button"
                    onClick={handleReturnToLanding}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#A6A39C] bg-[#141418] border border-[#282830] rounded-md hover:border-[#B9B4A9] hover:text-[#EAE7E0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Home</span>
                  </button>
                </div>

                <nav
                  aria-label="Application sections"
                  className="hidden lg:flex items-center gap-7 text-xs font-medium text-[#A6A39C]"
                >
                  <a
                    href="#app-dashboard"
                    className="hover:text-[#EAE7E0] transition-colors whitespace-nowrap shrink-0"
                  >
                    Dashboard
                  </a>
                  <a
                    href="#workbench"
                    className="hover:text-[#EAE7E0] transition-colors whitespace-nowrap shrink-0"
                  >
                    Workbench
                  </a>
                  <a
                    href="#audit"
                    onClick={() => {
                      if (ledgerFocus !== 'all' && ledgerFocus !== 'audit') {
                        setLedgerFocus('all');
                      }
                    }}
                    className="hover:text-[#EAE7E0] transition-colors whitespace-nowrap shrink-0"
                  >
                    Audit
                  </a>
                  <a
                    href="#questions"
                    onClick={() => {
                      if (ledgerFocus !== 'all' && ledgerFocus !== 'questions') {
                        setLedgerFocus('all');
                      }
                    }}
                    className="hover:text-[#EAE7E0] transition-colors whitespace-nowrap shrink-0"
                  >
                    Questions
                  </a>
                  <a
                    href="#brief"
                    onClick={() => {
                      if (ledgerFocus !== 'all' && ledgerFocus !== 'brief') {
                        setLedgerFocus('all');
                      }
                    }}
                    className="hover:text-[#EAE7E0] transition-colors whitespace-nowrap shrink-0"
                  >
                    Brief
                  </a>
                  <a
                    href="#rule-trace"
                    className="hover:text-[#EAE7E0] transition-colors whitespace-nowrap shrink-0"
                  >
                    Trace
                  </a>
                </nav>

                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    aria-expanded={showBaselineComparison}
                    onClick={() => setShowBaselineComparison((prev) => !prev)}
                    className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      showBaselineComparison
                        ? 'bg-[#222228] text-[#EAE7E0] border-[#B9B4A9]'
                        : 'bg-transparent text-[#D6D2C9] border-[#303038] hover:border-[#B9B4A9]'
                    }`}
                  >
                    <GitCompareArrows className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{showBaselineComparison ? 'Hide Baseline' : 'Compare'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      triggerCopyFeedback(
                        'header-full',
                        formatFullPackage(rawInput, fields, checklist, questions)
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#0B0B0D] bg-[#B9B4A9] rounded-md hover:bg-[#CCC7BC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copiedKey === 'header-full' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#14532D]" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <span>Copy Package</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </header>

            {/* Full-Screen Immersive Application Body */}
            <main className="flex-1 max-w-[1360px] w-full mx-auto px-5 sm:px-8 py-8 space-y-8">
              {/* Target Reference 2 Dashboard Overview */}
              <div id="app-dashboard">
                <AppDashboardOverview
                  activePresetId={activePresetId}
                  activeCaseCode={activeCaseCode}
                  corePillarsSatisfied={pipeline.trace.corePillarsSatisfied}
                  totalCorePillars={pipeline.trace.totalCorePillars}
                  openQuestionsCount={openQuestionsCount}
                  conflictCount={pipeline.trace.conflictCount}
                  lockedCount={lockedCount}
                  onSelectPresetAndInspect={handleSelectPresetAndInspect}
                  onJumpToSection={handleJumpToSection}
                />
              </div>

              {/* Conditional Silent-Guess Baseline Comparison Sheet */}
              {showBaselineComparison && (
                <BaselineComparisonPanel
                  activePresetId={activePresetId}
                  fields={fields}
                  pipeline={pipeline}
                  onSelectPreset={handleSelectPreset}
                  onClose={() => setShowBaselineComparison(false)}
                />
              )}

              {/* Live Deterministic Auditing Workbench */}
              <div id="workbench" ref={workbenchRef} className="space-y-6">
                {/* Benchmark Case Selector Strip (C1–C7) */}
                <section
                  aria-label="Benchmark preset cases"
                  className="bg-[#131316] border border-[#26262C] rounded-xl px-5 py-4 space-y-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono text-[11px] uppercase tracking-[0.14em] font-semibold text-[#EAE7E0]">
                        Benchmark Cases (C1–C7)
                      </span>
                      {activePreset && (
                        <>
                          <span className="text-[#3A3A44]" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-[#9A9893]">
                            <span className="font-mono font-semibold text-[#B9B4A9]">
                              {activePreset.code}
                            </span>{' '}
                            {activePreset.expectedHighlight}
                          </span>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      aria-expanded={showBaselineComparison}
                      onClick={() => setShowBaselineComparison((prev) => !prev)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        showBaselineComparison
                          ? 'bg-[#B9B4A9] text-[#0B0B0D] border-[#B9B4A9] font-semibold'
                          : 'bg-[#18181D] text-[#EAE7E0] border-[#34343D] hover:border-[#B9B4A9]'
                      }`}
                    >
                      <GitCompareArrows className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {showBaselineComparison
                          ? 'Hide Baseline Comparison'
                          : 'Compare Silent-Guess Baseline'}
                      </span>
                    </button>
                  </div>

                  <div
                    role="tablist"
                    aria-label="Benchmark preset messages"
                    className="flex flex-wrap items-center gap-2"
                  >
                    {BENCHMARK_PRESETS.map((preset) => {
                      const isActive = activePresetId === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          onClick={() => handleSelectPreset(preset.id)}
                          className={`px-3 py-1.5 text-xs rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            isActive
                              ? 'bg-[#B9B4A9] text-[#0B0B0D] border-[#B9B4A9] font-semibold'
                              : 'bg-[#18181D] text-[#A6A39C] border-[#282830] hover:border-[#4A4A54] hover:text-[#EAE7E0] font-medium'
                          }`}
                        >
                          <span
                            className={`font-mono mr-1.5 ${
                              isActive ? 'text-[#2B2925]' : 'text-[#B9B4A9]'
                            }`}
                          >
                            {preset.code}
                          </span>
                          <span>{preset.shortLabel}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Unified 2-Column Pinned Obsidian Drafting Workbench */}
                <div className="bg-[#131316] border border-[#26262C] rounded-xl grid grid-cols-1 lg:grid-cols-12 items-start overflow-clip console-shadow">
                  {/* LEFT PINNED FOLIO: 01 Client Message + 02 Verbatim Manuscript */}
                  <aside
                    id="source"
                    aria-label="Client message and verbatim manuscript"
                    className="lg:col-span-5 lg:border-r border-b lg:border-b-0 border-[#26262C] bg-[#101013] p-6 lg:p-7 lg:sticky lg:top-16 lg:self-start"
                  >
                    {/* 01. Client Message */}
                    <section
                      aria-label="Raw Client Message Input"
                      className="pb-6 border-b border-[#24242A] space-y-3.5"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div className="flex items-baseline gap-2.5">
                          <span className="font-mono text-[11px] font-medium tracking-wider text-[#B9B4A9] tabular-nums">
                            01
                          </span>
                          <h2 className="font-editorial text-xl font-normal tracking-tight text-[#EAE7E0]">
                            Client Message
                          </h2>
                        </div>
                        <span className="text-[11px] font-mono text-[#7D7A74] tabular-nums">
                          {rawInput.length} chars · 0 network
                        </span>
                      </div>

                      <p className="text-xs text-[#8F8C85] leading-relaxed">
                        Paste informal project notes from chat, direct messages, or email. Audited deterministically in your browser.
                      </p>

                      <textarea
                        ref={messageInputRef}
                        value={rawInput}
                        onChange={(e) => handleRawInputChange(e.target.value)}
                        rows={4}
                        placeholder="Paste informal client message here (e.g., [10:14] Client: Simple 4-page portfolio site, no blog needed, launch asap)..."
                        aria-label="Raw client message"
                        className="w-full font-mono text-[13px] leading-relaxed p-3.5 bg-[#0A0A0D] border border-[#2C2C34] rounded-md text-[#EAE7E0] placeholder:text-[#66645F] focus:border-[#B9B4A9] focus:outline-none resize-y"
                      />

                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={handleManualReAudit}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#0B0B0D] bg-[#B9B4A9] rounded hover:bg-[#CCC7BC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Play className="w-3 h-3" aria-hidden="true" />
                          Re-run Audit
                        </button>

                        <button
                          type="button"
                          onClick={() => executeAudit(rawInput, null)}
                          title="Re-audit and reset all brief fields including locked manual edits"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#EAE7E0] bg-[#16161B] border border-[#32323A] rounded hover:border-[#B9B4A9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" aria-hidden="true" />
                          Reset Locks
                        </button>

                        <button
                          type="button"
                          onClick={handleClearAll}
                          className="ml-auto inline-flex items-center gap-1 py-1.5 text-xs font-medium text-[#8F8C85] hover:text-[#E08585] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Clear
                        </button>
                      </div>
                    </section>

                    {/* 02. Untouched Verbatim Manuscript */}
                    <div ref={sourceViewerRef}>
                      <SourceSpanViewer
                        rawInput={rawInput}
                        offsetMap={pipeline.offsetMap}
                        activeHighlight={activeHighlight}
                        unclaimedSegments={pipeline.unclaimedSegments}
                        onSelectUnclaimed={handleSelectUnclaimed}
                        onPromoteUnclaimed={handlePromoteUnclaimed}
                        onClearHighlight={() => {
                          setActiveHighlight(null);
                          setSelectedFindingId(null);
                        }}
                      />
                    </div>
                  </aside>

                  {/* RIGHT REVIEW LEDGER: Focus Bar + 03 Audit + 04 Questions + 05 Brief */}
                  <div className="lg:col-span-7 p-6 lg:p-8 space-y-10">
                    {/* Editorial View Focus Strip */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#26262C]">
                      <div
                        role="tablist"
                        aria-label="Review ledger view"
                        className="flex flex-wrap items-center gap-x-6 gap-y-2"
                      >
                        {focusTabs.map((tab) => {
                          const isActive = ledgerFocus === tab.key;
                          return (
                            <button
                              key={tab.key}
                              type="button"
                              role="tab"
                              aria-selected={isActive}
                              onClick={() => setLedgerFocus(tab.key)}
                              className={`pb-3 -mb-px text-xs border-b-2 transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
                                isActive
                                  ? 'border-[#B9B4A9] text-[#EAE7E0] font-semibold'
                                  : 'border-transparent text-[#8F8C85] hover:text-[#EAE7E0] font-medium'
                              }`}
                            >
                              {tab.label}
                              {typeof tab.count === 'number' && (
                                <span className="font-mono text-[11px] text-[#75726C] ml-1.5">
                                  {tab.count}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {lockedCount > 0 && (
                        <span className="pb-2 text-[11px] font-mono text-[#B5B9D6] tabular-nums">
                          {lockedCount} locked edit{lockedCount === 1 ? '' : 's'}
                        </span>
                      )}
                    </div>

                    {showAudit && (
                      <AuditFindingsPanel
                        findings={pipeline.findings}
                        selectedFindingId={selectedFindingId}
                        onSelectFinding={handleSelectFinding}
                      />
                    )}

                    {showQuestions && (
                      <QuestionsPanel
                        questions={questions}
                        fields={fields}
                        onApplyReply={handleApplyReply}
                        onJumpToQuestionSpan={handleJumpToQuestionSpan}
                        onCopyQuestions={() =>
                          triggerCopyFeedback('questions', formatClientQuestions(questions))
                        }
                        copiedKey={copiedKey}
                      />
                    )}

                    {showBrief && (
                      <EditableBriefPanel
                        rawInput={rawInput}
                        fields={fields}
                        checklist={checklist}
                        questions={questions}
                        lockedNotice={lockedNotice}
                        onDismissLockedNotice={() => setLockedNotice(null)}
                        onEditField={handleEditField}
                        onUnlockField={handleUnlockField}
                        onToggleChecklistItem={handleToggleChecklistItem}
                        onJumpToFieldSpan={handleJumpToFieldSpan}
                        onCopy={(kind, text) => triggerCopyFeedback(kind, text)}
                        copiedKey={copiedKey}
                      />
                    )}
                  </div>
                </div>

                {/* Deterministic 5-Stage Pipeline Trace */}
                <RuleTraceSection pipeline={pipeline} fields={fields} />
              </div>
            </main>

            {/* Matte Obsidian Footer */}
            <footer className="border-t border-[#1E1E24] bg-[#09090B] text-[#8F8C85] mt-8">
              <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-6 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div className="inline-flex items-center gap-2">
                  <BriefReadyMark className="w-4 h-4 shrink-0" />
                  <span>
                    <strong className="font-semibold text-[#EAE7E0] mr-1">
                      BriefReady
                    </strong>
                    — Epistemic Project Brief Review (CodeCrafters India 2026 Round 2 · Samiksha Singh / Team Quantum Chaos)
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <span>
                    100% browser-local deterministic engine · Zero APIs · Safe text-node rendering
                  </span>
                  <span className="text-[#34343D]" aria-hidden="true">
                    ·
                  </span>
                  <a
                    href="/BriefReady_Round2_Submission.pdf"
                    download="BriefReady_Round2_Submission.pdf"
                    className="font-medium text-[#B9B4A9] hover:text-[#EAE7E0] underline underline-offset-4 decoration-[#45433E] hover:decoration-[#B9B4A9] transition-colors whitespace-nowrap shrink-0"
                  >
                    Download Round 2 Submission PDF
                  </a>
                </div>
              </div>
            </footer>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
